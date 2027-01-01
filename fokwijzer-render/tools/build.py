#!/usr/bin/env python3
"""Zet de Fokwijzer-app (één HTML-bestand) om naar de website in public/.

Gebruik:  python3 tools/build.py <pad/naar/fokwijzer-app.html>

- splitst HTML, CSS en JavaScript (nodig voor een strikte Content-Security-Policy);
- vervangt Google Fonts door lokale lettertypen (geen gegevens naar derden);
- past teksten aan die naar Claude verwezen;
- voegt de koppeling met de server toe (fokwijzer-api.js);
- voegt de taalkeuze Nederlands / English toe (i18n.js met de vertalingen in i18n-en.js).
Draai dit opnieuw telkens je een nieuwe versie van de app hebt.
"""
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
SRC = ROOT / "src"


def fail(msg):
    sys.exit("Build mislukt: " + msg)


def rep(s, old, new, count=1, required=True):
    n = s.count(old)
    if required and n != count:
        fail(f"verwacht {count}x maar vond {n}x: {old[:70]!r}")
    return s.replace(old, new)


def transform(html, links=('/over.html', '/privacy.html')):
    """Splitst de app in (css, body, js) en past alles aan voor gebruik buiten Claude."""

    m_css = re.search(r"<style>(.*?)</style>", html, re.S)
    m_js = re.search(r"<script>(.*?)</script>", html, re.S)
    if not m_css or not m_js:
        fail("geen <style> of <script> gevonden")
    css, js = m_css.group(1), m_js.group(1)
    body = html[m_css.end():m_js.start()].strip()
    after = html[m_js.end():].strip()
    if "<script" in body or "<script" in after:
        fail("onverwacht extra <script>")
    if re.search(r"\son[a-z]+\s*=", body):
        fail("inline event-handlers in de HTML zijn niet toegestaan door de CSP")

    # ---------------------------------------------------------------- HTML-aanpassingen
    # Geplande taken (Claude-taken) bestaan niet op de website
    body = rep(body, '<div class="card" id="bkTasks" style="margin-top:12px">', '<div class="card" id="bkTasks" style="margin-top:12px" hidden>')
    body = rep(body, '<p class="small muted" style="margin:0 0 12px">Back-up, verhuizen en instellingen van De Fokwijzer. Alleen voor beheerders.</p>', '<p class="small muted" style="margin:0 0 12px">Back-up, verhuizen en gebruikers van De Fokwijzer. Alleen voor beheerders.</p>')
    body = rep(body, "<span>Powered by DiLie BV</span></footer>",
               '<span>Powered by DiLie BV</span><span class="fw-links"><a href="%s" target="_top">Over</a><a href="%s" target="_top">Privacy</a></span></footer>' % links)

    # ---------------------------------------------------------------- JavaScript-aanpassingen
    texts = [
        ("De expertenraad werkt alleen in de Claude-app, aangemeld, met toestemming om Claude te gebruiken.",
         "Log in om advies van de expertenraad aan te vragen."),
        ("Dit gebruikt je eigen Claude-verbruik (5 vragen).", "Dit telt mee voor je limiet van AI-vragen (5 vragen)."),
        ("Je gaf geen toestemming om Claude te gebruiken voor deze pagina.", "Log in met een Fokwijzer-profiel om de council te gebruiken."),
        ("Claude is niet beschikbaar voor dit account.", "AI-advies is niet beschikbaar op deze server."),
        ("Aanvragen kan alleen als de pagina in Claude geopend is terwijl je aangemeld bent.", "Log in om een paard aan te vragen."),
        ("In deze weergave kan niets bewaard worden. Open de pagina in Claude terwijl je aangemeld bent.", "Log in om bij te dragen."),
        ('Starten kan alleen in de Claude-app met de connector Claude Code Remote. Je kunt ook in de chat vragen: \\"verwerk de aanvragen\\".',
         "Automatisch verwerken is niet ingesteld op deze server, of je bent niet ingelogd met een Fokwijzer-profiel."),
        ('"Starten lukte niet ("+(c||"onbekend")+").";', '(err&&err.message)||"Starten lukte niet.";'),
        ('"Starten lukte niet ("+(err&&err.code||"onbekend")+"). Je kunt ook in de chat vragen: \\"laat de veilingmeester controleren\\"."',
         '(err&&err.message)||"Starten lukte niet."'),
        ('"De connector Claude Code Remote moet opnieuw verbonden worden (claude.ai, Instellingen, Connectors)."', '"Log opnieuw in."'),
        ('"De connector Claude Code Remote is niet beschikbaar voor deze weergave. Voeg hem toe in claude.ai, Instellingen, Connectors, of vraag in de chat: \\"verwerk de aanvragen\\"."',
         '"Automatisch verwerken is niet ingesteld op deze server."'),
        ("Je hebt geen rechten om paarden toe te voegen of te wijzigen. Vraag de eigenaar om de rechten van een Fokwijzer-profiel te geven.",
         "Je hebt geen rechten om paarden toe te voegen of te wijzigen. Log in met een Fokwijzer-profiel, of vraag die rol aan bij Account maken."),
    ]
    for old, new in texts:
        js = rep(js, old, new)
    # Taken heten op de website gewoon "verwerking" en "veilingmeester".
    js = re.sub(r'const VM_TRIGGER="[^"]*";', 'const VM_TRIGGER="veilingmeester";', js)
    js = re.sub(r'const RUN_TRIGGER="[^"]*";', 'const RUN_TRIGGER="verwerking";', js)
    js = rep(js, "(state.inst&&state.inst.vm_trigger)||VM_TRIGGER", "VM_TRIGGER")
    js = rep(js, "(state.inst&&state.inst.run_trigger)||RUN_TRIGGER", "RUN_TRIGGER")
    # Gebruikers (ingelogd, zonder Fokwijzer-profielenrechten) mogen paarden aanvragen.
    js = rep(js, "state.canWrite=can!==false;", "state.canWrite=can===true;state.canAsk=!!(user&&user.level>=1);")
    js = rep(js, 'const can=!!db&&state.canWrite&&state.dbState==="ready";$("aBtn").disabled=!can;',
             'const can=!!db&&state.canAsk&&state.dbState==="ready";$("aBtn").disabled=!can;')
    js = rep(js, 'if(!db||!state.canWrite){st.className="status err";st.textContent="Aanvragen is hier niet mogelijk.";return}',
             'if(!db||!state.canAsk){st.className="status err";st.textContent="Log in om een paard aan te vragen.";return}')
    js = rep(js, 'finally{$("aBtn").disabled=!state.canWrite}', 'finally{$("aBtn").disabled=!state.canAsk}')
    # Teksten van "Mijn account" in de Claude-versie (op de website niet gebruikt).
    for old, new in [("je Claude-account", "je account"), ("je <b>Claude-account</b>", "je <b>account</b>"), ("in Claude zelf", "in je account"), ("heel Claude", "je hele account")]:
        js = js.replace(old, new)
    # Wiki-geschiedenis per paard.
    js = rep(js, '<button class="btn danger" type="button" data-act="del" data-own=',
             '<button class="btn ghost" type="button" data-act="hist" data-id="${esc(h.id)}">Geschiedenis</button><button class="btn danger" type="button" data-act="del" data-own=')
    # Geen voorbeeldmodus (gele balk en demopaarden) tonen zolang de paarden nog laden;
    # alleen als de database echt leeg is of niet bereikbaar.
    js = rep(js, 'const state={horses:DEMO,demo:true,', 'const state={horses:[],demo:false,loaded:false,')
    js = rep(js, 'state.dbState="none";', 'state.dbState="none";if(!state.loaded){state.horses=DEMO;state.demo=true}', count=4)
    js = rep(js, 'state.horses=real.length?real:DEMO;state.demo=!real.length;', 'state.horses=real.length?real:DEMO;state.demo=!real.length;state.loaded=true;')
    js = rep(js, '$("count").innerHTML=`', 'if(!state.loaded&&state.dbState!=="none"){$("count").innerHTML="";$("banner").innerHTML="";return}$("count").innerHTML=`')
    js = rep(js, '  $("results").innerHTML=list.length?',
             '  if(!list.length&&!state.loaded&&state.dbState!=="none"){$("results").innerHTML=geenPaardHtml();$("detail").innerHTML="";return}\n  $("results").innerHTML=list.length?')
    js = rep(js, 'const geenPaardHtml=()=>`',
             'const geenPaardHtml=()=>!state.loaded&&state.dbState!=="none"?\'<div class="empty">Paarden worden geladen...</div>\':`')
    # Stamboomkaart (afbeelding en PDF) in de gekozen taal.
    js = rep(js, 'c=cv.getContext("2d");c.scale(S,S)}', 'c=cv.getContext("2d");c.scale(S,S)}if(window.fwI18n)c=window.fwI18n.wrapCtx(c);')
    if re.search(r"Claude|in de chat|claude\.ai", js.replace("Claude Code Remote", "")):
        left = sorted(set(re.findall(r"[^\"'`]{0,40}(?:Claude|in de chat|claude\.ai)[^\"'`]{0,40}", js.replace("Claude Code Remote", ""))))
        fail("nog verwijzingen naar Claude: " + "; ".join(left))
    if "eval(" in js or "new Function" in js:
        fail("eval/new Function niet toegestaan")

    return css, body, js


def main():
    if len(sys.argv) != 2:
        fail("geef het pad naar de app mee")
    css, body, js = transform(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"))

    # ---------------------------------------------------------------- CSS
    site_css = (SRC / "site.css").read_text(encoding="utf-8")

    # ---------------------------------------------------------------- schrijven
    if PUB.exists():
        shutil.rmtree(PUB)
    (PUB / "fonts").mkdir(parents=True)
    (PUB / "app.js").write_text(js.strip() + "\n", encoding="utf-8")
    (PUB / "app.css").write_text(css.strip() + "\n\n/* Website */\n" + site_css, encoding="utf-8")
    shutil.copy(SRC / "fokwijzer-api.js", PUB / "fokwijzer-api.js")
    for f in ["i18n.js", "i18n-en.js"]:
        shutil.copy(SRC / f, PUB / f)
    for f in ["robots.txt", "favicon.png", "manifest.webmanifest", "offline.js", "storing.js", "pwa.js"]:
        shutil.copy(SRC / f, PUB / f)
    shutil.copytree(SRC / "icons", PUB / "icons")
    shutil.copytree(SRC / "jm", PUB / "jm")
    shutil.copytree(SRC / "voorstel", PUB / "voorstel")  # versleutelde pagina, zie tools/versleutel.js
    shutil.copytree(SRC / "mail", PUB / "mail")  # beelden van de handtekening onder de mails
    for f in ["privacy.html", "over.html", "404.html", "offline.html", "storing.html", "jm.html", "veiling.html"]:
        page = (SRC / f).read_text(encoding="utf-8")
        page = rep(page, "</head>", PWA_HEAD + I18N + "</head>")
        if f not in ("offline.html", "storing.html"):
            page = rep(page, "</body>", '<script src="/pwa.js"></script>\n</body>')
        (PUB / f).write_text(page, encoding="utf-8")
    for p in sorted((SRC / "jm-proeven").glob("*.html")):
        page = rep(p.read_text(encoding="utf-8"), "</head>", PWA_HEAD + I18N + "</head>")
        page = rep(page, "</body>", '<script src="/pwa.js"></script>\n</body>')
        (PUB / "jm" / p.name).write_text(page, encoding="utf-8")
    (PUB / ".well-known").mkdir()
    shutil.copy(SRC / "security.txt", PUB / ".well-known" / "security.txt")
    build_fonts()

    page = f"""<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>De Fokwijzer</title>
<meta name="description" content="De Fokwijzer: een wikigids voor en door paardenfokkers. Zoek springpaarden, vergelijk combinaties, bekijk stamlijnen en veilingprijzen.">
{PWA_HEAD}{FONT_VOORAF}<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/app.css">
<link rel="alternate" hreflang="nl" href="/?lang=nl">
<link rel="alternate" hreflang="en" href="/?lang=en">
{I18N}</head>
<body>
{body}
<script src="/fokwijzer-api.js"></script>
<script src="/app.js"></script>
<script src="/pwa.js"></script>
</body>
</html>
"""
    page = versioned(page)
    (PUB / "index.html").write_text(page, encoding="utf-8")
    for f in ["privacy.html", "over.html", "404.html", "offline.html", "storing.html", "jm.html", "veiling.html"]:
        (PUB / f).write_text(versioned((PUB / f).read_text(encoding="utf-8")), encoding="utf-8")
    for p in sorted((PUB / "jm").glob("*.html")):
        p.write_text(versioned(p.read_text(encoding="utf-8")), encoding="utf-8")
    build_sw()
    print("Klaar: public/ opgebouwd.")


def build_sw():
    """Service worker: versie = hash van alle bestanden, en de lijst van bestanden die vooraf in de cache gaan."""
    import hashlib, json
    vooraf = ["/offline.html", "/storing.html", "/icons/icon-maskable-512.png", "/manifest.webmanifest", "/favicon.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png"]
    for f in ["index.html", "offline.html", "storing.html"]:
        for m in re.finditer(r'(?:src|href)="(/[^"]+\.(?:css|js)(?:\?v=[0-9a-f]+)?)"', (PUB / f).read_text(encoding="utf-8")):
            if m.group(1) not in vooraf:
                vooraf.append(m.group(1))
    vooraf += ["/fonts/" + p.name for p in sorted((PUB / "fonts").glob("*-latin-*.woff2"))]
    h = hashlib.sha256()
    for p in sorted(PUB.rglob("*")):
        if p.is_file():
            h.update(str(p.relative_to(PUB)).encode()); h.update(p.read_bytes())
    sw = (SRC / "sw.js").read_text(encoding="utf-8")
    sw = rep(sw, "__VERSIE__", h.hexdigest()[:12])
    sw = rep(sw, "__VOORAF__", json.dumps(vooraf))
    sw = rep(sw, "__PROEVEN__", json.dumps(["/jm/" + p.stem for p in sorted((PUB / "jm").glob("*.html"))]))
    (PUB / "sw.js").write_text(sw, encoding="utf-8")


def versioned(html):
    """Zet een versienummer (hash van de inhoud) achter scripts en stijlen: na een update laadt de browser meteen de nieuwe versie."""
    import hashlib
    def sub(m):
        f = PUB / m.group(2).lstrip("/")
        if not f.exists():
            return m.group(0)
        v = hashlib.sha256(f.read_bytes()).hexdigest()[:10]
        return f'{m.group(1)}{m.group(2)}?v={v}"'
    return re.sub(r'((?:src|href)=")(/(?:app\.js|app\.css|fokwijzer-api\.js|i18n\.js|i18n-en\.js|fonts/fonts\.css|pwa\.js|offline\.js|storing\.js|jm/jm\.css|jm/proef\.js|jm/uitslagen\.js|jm/dagen\.js))"', sub, html)


# Taalkeuze: vóór de pagina geladen, zodat Engelse bezoekers geen Nederlandse tekst zien flitsen.
I18N = '<script src="/i18n-en.js"></script>\n<script src="/i18n.js"></script>\n'
# App (PWA): manifest, iconen en de instellingen voor iPhone; op elke pagina.
PWA_HEAD = """<meta name="theme-color" content="#1E4639">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.png" type="image/png">
<link rel="icon" href="/icons/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" sizes="180x180">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Fokwijzer">
<meta name="application-name" content="Fokwijzer">
"""

# Lettertypes die meteen in beeld staan: vooraf laden, zodat de startpagina niet verspringt als ze binnenkomen.
FONT_VOORAF = "".join(f'<link rel="preload" href="/fonts/{f}" as="font" type="font/{f.rsplit(".", 1)[1]}" crossorigin>\n'
                      for f in ("spectral-sc-latin-700-normal.woff", "source-sans-3-latin-400-normal.woff2", "bitter-latin-500-normal.woff2"))
FONTS = [("spectral-sc", "Spectral SC", [500, 600, 700]), ("bitter", "Bitter", [500, 600, 700]), ("source-sans-3", "Source Sans 3", [400, 600, 700])]
RANGES = {
    "latin": "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
    "latin-ext": "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
}


def build_fonts():
    # De lettertypen staan in src/fonts (woff2 of woff), zodat bouwen geen internet nodig heeft.
    src = SRC / "fonts"
    out = []
    for pkg, family, weights in FONTS:
        for w in weights:
            for sub in ["latin-ext", "latin"]:
                base = f"{pkg}-{sub}-{w}-normal"
                for ext, fmt in (("woff2", "woff2"), ("woff", "woff")):
                    if (src / f"{base}.{ext}").exists():
                        break
                else:
                    fail(f"lettertype ontbreekt in src/fonts: {base}")
                name = f"{base}.{ext}"
                shutil.copy(src / name, PUB / "fonts" / name)
                out.append(f"@font-face{{font-family:'{family}';font-style:normal;font-display:swap;font-weight:{w};"
                           f"src:url(./{name}) format('{fmt}');unicode-range:{RANGES[sub]}}}")
    (PUB / "fonts" / "fonts.css").write_text("\n".join(out) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
