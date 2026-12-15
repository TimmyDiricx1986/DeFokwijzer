#!/usr/bin/env python3
"""Verzamelt aanvullingen voor De Fokwijzer uit bronnen die hun gegevens publiek aanbieden.

Groen:  Wikidata (CC0, officiële query-dienst)
Oranje: FEI (publieke paardenpagina's op fei.org, één per paard, 10 s tussen verzoeken zoals robots.txt vraagt)
        WBFSH (jaarlijkse top 100 springhengsten, publieke download)

Er wordt NIETS naar de website gestuurd. Het script schrijft:
  <uit>/<datum>-bronnen-aanvullen.json  fokwijzer-export, modus "aanvullen" (vult enkel lege velden aan)
  <uit>/<datum>-wbfsh-hengsten.json      WBFSH-rangschikking van hengsten die in De Fokwijzer staan
  <uit>/<datum>-bronnen-rapport.md       wat gevonden is, wat afwijkt en wat overgeslagen werd

Gebruik: python3 verzamel.py paarden.json uitmap [--fei 40] [--geen-wikidata] [--geen-wbfsh]
paarden.json = lijst van de website (branch "wachtrij", map wachtrij/).
"""
import argparse, collections, datetime, html, io, json, os, re, sys, time, unicodedata
import urllib.error, urllib.parse, urllib.request, urllib.robotparser

SITE = "https://fokwijzer.onrender.com"
UA = "DeFokwijzerBot/0.1 (+" + SITE + "; " + (os.environ.get("BOT_CONTACT") or "informatieve paardengids") + ")"
VANDAAG = datetime.date.today().isoformat()


# ---------- hulpfuncties ----------

def norm(naam):
    """Naam vergelijkbaar maken: zonder accenten, hoofdletters, leestekens en 'xx'."""
    if not naam: return ""
    s = unicodedata.normalize("NFKD", str(naam)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"\bxx\b", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def slug(naam):
    return norm(naam).replace(" ", "-")

def haal(url, accept="*/*", timeout=60, poging=3):
    for i in range(poging):
        try:
            r = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as e:
            if e.code in (404, 410): return e.code, b""
            if e.code in (403, 451): return e.code, b""   # geweigerd: niet aandringen
            if i == poging - 1: return e.code, b""
        except (urllib.error.URLError, TimeoutError):
            if i == poging - 1: return 0, b""
        time.sleep(20 * (i + 1))
    return 0, b""

class Robots:
    """Respecteert robots.txt per site, inclusief crawl-delay."""
    def __init__(self):
        self.cache, self.laatste = {}, {}
    def mag(self, url):
        host = urllib.parse.urlsplit(url).netloc
        if host not in self.cache:
            rp = urllib.robotparser.RobotFileParser()
            code, body = haal(f"https://{host}/robots.txt", poging=1)
            rp.parse(body.decode("utf-8", "ignore").splitlines() if code == 200 else [])
            self.cache[host] = rp
        return self.cache[host].can_fetch(UA, url)
    def wacht(self, url):
        host = urllib.parse.urlsplit(url).netloc
        rp = self.cache.get(host)
        delay = max((rp.crawl_delay(UA) or 0) if rp else 0, 10)
        verstreken = time.time() - self.laatste.get(host, 0)
        if verstreken < delay: time.sleep(delay - verstreken)
        self.laatste[host] = time.time()

ROBOTS = Robots()


class Verzameling:
    """Houdt per paard de aanvullingen bij en weigert alles wat botst met wat er al staat."""
    def __init__(self, paarden):
        self.paarden = {p["id"]: p for p in paarden if isinstance(p, dict) and p.get("id")}
        self.per_naam = collections.defaultdict(list)
        for p in self.paarden.values():
            for n in [p.get("naam")] + list(p.get("naam_varianten") or []):
                k = norm(n)
                if k and p["id"] not in self.per_naam[k]: self.per_naam[k].append(p["id"])
        self.aanvul, self.conflicten, self.log = {}, [], collections.Counter()

    def zoek(self, naam, jaar=None):
        """Het ene paard in De Fokwijzer met deze naam (en geboortejaar als dat er is), of None."""
        ids = self.per_naam.get(norm(naam), [])
        if jaar:
            met = [i for i in ids if self.paarden[i].get("geboortejaar") == jaar]
            zonder = [i for i in ids if not self.paarden[i].get("geboortejaar")]
            ids = met or (zonder if len(zonder) == 1 else [])
        return ids[0] if len(ids) == 1 else None

    def voeg_toe(self, pid, bron, stamboom=None, velden=None, notitie=""):
        p = self.paarden[pid]
        sb_nieuw, v_nieuw = {}, {}
        for k, v in (stamboom or {}).items():
            if not v: continue
            huidig = p.get(k)   # paarden.json heeft v, m, mv op het hoogste niveau
            if huidig:
                if norm(huidig) != norm(v):
                    self.conflicten.append((p.get("naam"), k, huidig, v, bron["naam"]))
                continue
            sb_nieuw[k] = v
        for k, v in (velden or {}).items():
            if v in (None, ""): continue
            huidig = p.get(k)
            if huidig not in (None, ""):
                if str(huidig).lower() != str(v).lower():
                    self.conflicten.append((p.get("naam"), k, huidig, v, bron["naam"]))
                continue
            v_nieuw[k] = v
        if not (sb_nieuw or v_nieuw): return False
        a = self.aanvul.setdefault(pid, {"stamboom": {}, "bronnen": [], "verrijken_weg": False})
        a["stamboom"].update(sb_nieuw)
        for k, v in v_nieuw.items(): a[k] = v
        if bron["url"] not in {b["url"] for b in a["bronnen"]}: a["bronnen"].append(bron)
        tekst = f"Aangevuld op {VANDAAG} via {bron['naam'].split(',')[0]}" + (f": {notitie}" if notitie else ".")
        a["opmerking_toevoeging"] = (a.get("opmerking_toevoeging", "") + " " + tekst).strip()
        for k in sb_nieuw: p[k] = sb_nieuw[k]       # volgende bron ziet dit vak als gevuld
        for k in v_nieuw: p[k] = v_nieuw[k]
        return True


# ---------- groen: Wikidata ----------

WIKIDATA_QUERY = """
SELECT ?h ?hLabel ?vLabel ?mLabel ?mvLabel ?geb WHERE {
  ?h wdt:P31 wd:Q726 .
  OPTIONAL { ?h wdt:P22 ?v . }
  OPTIONAL { ?h wdt:P25 ?m . OPTIONAL { ?m wdt:P22 ?mv . } }
  OPTIONAL { ?h wdt:P569 ?geb . }
  FILTER(BOUND(?v) || BOUND(?m))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "nl,en,de,fr". }
}"""

def wikidata(vz, rapport):
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": WIKIDATA_QUERY, "format": "json"})
    code, body = haal(url, accept="application/sparql-results+json", timeout=120)
    if code != 200:
        rapport.append(f"- Wikidata: query mislukt (HTTP {code})."); return
    rijen = json.loads(body)["results"]["bindings"]
    per_item = {}
    for r in rijen:
        q = r["h"]["value"]
        d = per_item.setdefault(q, {"naam": r.get("hLabel", {}).get("value", "")})
        for k, veld in (("v", "vLabel"), ("m", "mLabel"), ("mv", "mvLabel")):
            w = r.get(veld, {}).get("value")
            if w and not re.fullmatch(r"Q\d+", w): d.setdefault(k, w)   # 'Q123' = geen label
        if "geb" in r and "jaar" not in d:
            m = re.match(r"(\d{4})", r["geb"]["value"]); d["jaar"] = int(m.group(1)) if m else None
    gevonden = aangevuld = 0
    for q, d in per_item.items():
        if re.fullmatch(r"Q\d+", d["naam"]): continue
        pid = vz.zoek(d["naam"], d.get("jaar"))
        if not pid: continue
        gevonden += 1
        p = vz.paarden[pid]
        # Zekerheid: geboortejaar of een ouder moet al overeenkomen, anders kan het een naamgenoot zijn.
        zeker = (d.get("jaar") and d.get("jaar") == p.get("geboortejaar")) or \
                any(p.get(k) and d.get(k) and norm(p[k]) == norm(d[k]) for k in ("v", "m"))
        if not zeker:
            vz.log["wikidata_onzeker"] += 1; continue
        bron = {"naam": f"Wikidata, {d['naam']}", "url": q.replace("http://", "https://"), "datum": VANDAAG}
        if vz.voeg_toe(pid, bron, {k: d.get(k) for k in ("v", "m", "mv")}, {"geboortejaar": d.get("jaar")}):
            aangevuld += 1
    rapport.append(f"- Wikidata: {len(per_item)} paarden met ouders in Wikidata, {gevonden} op naam gevonden in De Fokwijzer, "
                   f"{aangevuld} aangevuld, {vz.log['wikidata_onzeker']} overgeslagen (naamgenoot niet uit te sluiten).")


# ---------- oranje: FEI ----------

def fei_lees(tekst):
    """Haalt de velden uit een FEI-paardenpagina (HTML of platte tekst)."""
    t = html.unescape(re.sub(r"<[^>]+>", "\n", tekst))
    t = re.sub(r"[ \t\r\f\v]+", " ", t)
    t = re.sub(r"\n\s*\n+", "\n", t)
    uit = {}
    m = re.search(r"([^\n|]+?)\s*\((\d{3}[A-Z]{2}\d{2})\)", t)
    if m: uit["naam"], uit["fei_id"] = m.group(1).strip(), m.group(2)
    for label, sleutel in (("Date of Birth", "geboren"), ("Sex", "geslacht"), ("Studbook", "stamboek"),
                           ("Sire of Dam", "mv"), ("Sire", "v"), ("Dam", "m"),
                           ("Number of starts", "starts"), ("Number of wins", "wins")):
        m = re.search(r"(?:^|\n)\s*" + label + r"\s*:?\s*\n?\s*([^\n]+)", t)
        if m and sleutel not in uit:
            w = m.group(1).strip(" :|")
            if w and not w.endswith(":"): uit[sleutel] = w
    if "geboren" in uit:
        j = re.search(r"(\d{4})", uit["geboren"]); uit["jaar"] = int(j.group(1)) if j else None
    return uit

GESLACHT = {"stallion": "hengst", "mare": "merrie", "gelding": "ruin"}

def fei(vz, rapport, maximum):
    # Kandidaten: springpaarden van na 1995 zonder FEI-ID, met een vader zodat we kunnen controleren.
    kand = [p for p in vz.paarden.values()
            if not p.get("fei_id") and (p.get("geboortejaar") or 0) >= 1995 and p.get("v")]
    kand.sort(key=lambda p: -(p.get("geboortejaar") or 0))
    bezocht = geweigerd = gevonden = aangevuld = 0
    for p in kand[:maximum]:
        url = "https://www.fei.org/horse/" + slug(p["naam"])
        if not ROBOTS.mag(url):
            geweigerd += 1; continue
        ROBOTS.wacht(url)
        code, body = haal(url, accept="text/html", poging=1)
        bezocht += 1
        if code in (403, 429, 451):
            rapport.append(f"- FEI: HTTP {code} na {bezocht} pagina's; gestopt om de site te ontzien."); break
        if code != 200: continue
        d = fei_lees(body.decode("utf-8", "ignore"))
        if not d.get("fei_id"): continue
        # Zelfde paard? Vader moet overeenkomen, en geboortejaar als we het allebei kennen.
        if norm(d.get("v")) != norm(p.get("v")) or (p.get("geboortejaar") and d.get("jaar") and d["jaar"] != p["geboortejaar"]):
            vz.log["fei_ander_paard"] += 1; continue
        gevonden += 1
        bron = {"naam": f"FEI, {d.get('naam', p['naam'])} ({d['fei_id']})", "url": url, "datum": VANDAAG}
        sport = f"{d['starts']} internationale starts, {d.get('wins', '?')} overwinningen (FEI, {VANDAAG})." if d.get("starts") else ""
        if vz.voeg_toe(pid := p["id"], bron, {k: d.get(k) for k in ("m", "mv")},
                       {"fei_id": d["fei_id"], "geboortejaar": d.get("jaar"),
                        "geslacht": GESLACHT.get(str(d.get("geslacht", "")).lower())}, sport):
            aangevuld += 1
    rapport.append(f"- FEI: {bezocht} pagina's bekeken (max {maximum} per run, 10 s ertussen), {gevonden} zeker hetzelfde paard, "
                   f"{aangevuld} aangevuld, {vz.log['fei_ander_paard']} naamgenoten overgeslagen, {geweigerd} niet toegestaan door robots.txt. "
                   f"Nog {max(0, len(kand) - maximum)} kandidaten voor volgende runs.")


# ---------- oranje: WBFSH ----------

def wbfsh_lees(tekst):
    """Regels als '1 CORNET OBOLENSKY 30,705' of '41st (25th)* LORD LEATHERDALE 3,254'."""
    uit = []
    for regel in tekst.splitlines():
        m = re.match(r"\s*(\d{1,3})(?:st|nd|rd|th)?\.?\s*(?:\(\s*\d{1,3}(?:st|nd|rd|th)?\s*\)\*?)?\s+([A-Z0-9][A-Z0-9 '’.\-&]+?[A-Z0-9])\s+(\d{1,3}(?:[.,]\d{3})+|\d{3,6})\s*$", regel)
        if m and 1 <= int(m.group(1)) <= 100:
            uit.append({"rang": int(m.group(1)), "naam": m.group(2).strip().title(),
                        "punten": int(re.sub(r"[.,]", "", m.group(3)))})
    return uit

def wbfsh(vz, rapport, jaar_uit):
    from pypdf import PdfReader
    for jaar in (datetime.date.today().year, datetime.date.today().year - 1):
        url = f"https://wbfsh.com/downloads/rankings/sires/Jumping_Sires_{jaar}_Top100.pdf"
        if not ROBOTS.mag(url): rapport.append("- WBFSH: niet toegestaan door robots.txt."); return
        code, body = haal(url, accept="application/pdf")
        if code == 200 and body[:4] == b"%PDF": break
    else:
        rapport.append("- WBFSH: top 100 niet gevonden."); return
    tekst = "\n".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(body)).pages)
    rang = {}
    for r in wbfsh_lees(tekst):
        rang.setdefault(r["rang"], r)
    hengsten = {}
    for r in rang.values():
        pid = vz.zoek(r["naam"])
        if pid: hengsten[pid] = {**r, "jaar": jaar, "bron": url}
    jaar_uit["wbfsh"] = {"jaar": jaar, "bron": url, "top100": sorted(rang.values(), key=lambda r: r["rang"]),
                         "in_fokwijzer": hengsten}
    rapport.append(f"- WBFSH {jaar}: {len(rang)} van de 100 hengsten gelezen uit de pdf, {len(hengsten)} staan in De Fokwijzer.")
    if len(rang) < 90:
        rapport.append("  Let op: niet alle 100 regels herkend. Begin van de pdf-tekst:\n\n```\n" + tekst[:1500] + "\n```")


# ---------- hoofdprogramma ----------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("paarden"); ap.add_argument("uit")
    ap.add_argument("--fei", type=int, default=40)
    ap.add_argument("--geen-wikidata", action="store_true"); ap.add_argument("--geen-wbfsh", action="store_true")
    a = ap.parse_args()
    vz = Verzameling(json.load(open(a.paarden, encoding="utf-8")))
    rapport, extra = [f"# Bronnen verzamelen, {VANDAAG}", "", f"{len(vz.paarden)} paarden in De Fokwijzer.", ""], {}
    for naam, stap in (("Wikidata", None if a.geen_wikidata else lambda: wikidata(vz, rapport)),
                       ("WBFSH", None if a.geen_wbfsh else lambda: wbfsh(vz, rapport, extra)),
                       ("FEI", (lambda: fei(vz, rapport, a.fei)) if a.fei > 0 else None)):
        if not stap: continue
        try: stap()
        except Exception as e: rapport.append(f"- {naam}: fout {type(e).__name__}: {e}")
    os.makedirs(a.uit, exist_ok=True)
    exp = {"formaat": "fokwijzer-export", "modus": "aanvullen", "datum": VANDAAG, "collecties": {"paarden": vz.aanvul}}
    json.dump(exp, open(f"{a.uit}/{VANDAAG}-bronnen-aanvullen.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if extra.get("wbfsh"):
        json.dump(extra["wbfsh"], open(f"{a.uit}/{VANDAAG}-wbfsh-hengsten.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    vakken = sum(len(x["stamboom"]) for x in vz.aanvul.values())
    rapport += ["", f"**Totaal: {len(vz.aanvul)} paarden aangevuld, {vakken} stamboomvakken.** Niets is naar de site gestuurd.", ""]
    if vz.conflicten:
        rapport += [f"## Afwijkingen ({len(vz.conflicten)}), niet overgenomen", "", "| Paard | Veld | In De Fokwijzer | Volgens bron | Bron |", "|---|---|---|---|---|"]
        rapport += [f"| {n} | {k} | {h} | {v} | {b} |" for n, k, h, v, b in vz.conflicten[:200]]
    voorbeeld = list(vz.aanvul.items())[:15]
    if voorbeeld:
        rapport += ["", "## Voorbeelden", ""] + [f"- {vz.paarden[i]['naam']}: {json.dumps({k: v for k, v in x.items() if k in ('stamboom', 'fei_id', 'geboortejaar', 'geslacht')}, ensure_ascii=False)} ({x['bronnen'][0]['naam']})" for i, x in voorbeeld]
    open(f"{a.uit}/{VANDAAG}-bronnen-rapport.md", "w", encoding="utf-8").write("\n".join(rapport) + "\n")
    print("\n".join(rapport))

if __name__ == "__main__":
    main()
