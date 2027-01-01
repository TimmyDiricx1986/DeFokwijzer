#!/usr/bin/env python3
"""Haalt de wachtrij met paardaanvragen en een lijst van de paarden op van de website,
voor de geplande Claude-taak die de aanvragen verwerkt. Schrijft naar de map die als argument gegeven wordt:
  aanvragen.json  - aanvragen met status "wachtrij" (zonder wie ze aanvroeg)
  niet_gevonden.json - aanvragen met status "niet_gevonden", voor de taak die ze via HorseTelex opzoekt
  stamboomtests.json - stamboomtests (Beheer) met status "wachtrij"; afbeelding in bijlagen/st-<id>.<ext>
  paarden.json    - id, naam, naamvarianten, geboortejaar, geslacht en ouders van elk paard
  bewijs (per aanvraag) - wat de beheerder toevoegde bij "opnieuw laten zoeken": toelichting, links,
                    gegevens en bestanden (printscreens of PDF), elk met "bijlage" en eventueel "download"
                    zoals hieronder.
  bijlagen/<id>.jpg|png|webp|pdf - afbeelding of printscreen die de aanvrager meestuurde, ENKEL als de
                    repository privé is (BIJLAGEN_DELEN=true). Is ze openbaar, dan blijven de afbeeldingen
                    op de website en krijgt elke aanvraag of test met afbeelding "bijlage": "link" en
                    "download": een beveiligde downloadlink (ondertekend, 30 minuten geldig, 1 keer bruikbaar).
                    Lukt dat niet (bv. oude serverversie), dan staat er "bijlage": "niet_gedeeld".
Gebruik: FOKWIJZER_TOKEN=... [BIJLAGEN_DELEN=true] python3 ophalen.py https://fokwijzer.onrender.com uitmap
"""
import base64, json, os, re, sys, time, urllib.request, urllib.error

IMG_RE = re.compile(r"^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$")
EXT = {"png": "png", "jpeg": "jpg", "webp": "webp"}

# Velden die de verwerking nodig heeft. Wie de aanvraag deed (aanvrager_id) gaat niet naar GitHub.
VELDEN = ["naam", "link", "status", "aangevraagd_op", "gekozen_kandidaat", "opnieuw", "reden",
          "oorspronkelijke_naam", "vorige_poging", "kandidaten", "pakket_grootte"]
# Bewijs dat de beheerder toevoegde bij "opnieuw laten zoeken": gegevens, links, toelichting en bestanden
# (printscreens of PDF). De bestanden volgen dezelfde regels als de afbeelding van de aanvrager.
BEWIJS_VELDEN = ["op", "toelichting", "links", "gegevens"]

def get(url, token):
    for poging in range(4):
        try:
            r = urllib.request.Request(url, headers={"Authorization": "Bearer " + token, "Accept": "application/json"})
            with urllib.request.urlopen(r, timeout=120) as resp:
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): sys.exit(f"Geweigerd ({e.code}): controleer FOKWIJZER_TOKEN.")
            if e.code == 404 or poging == 3: raise
        except urllib.error.URLError:
            if poging == 3: raise
        time.sleep(15)  # Render-site kan nog aan het opstarten zijn

def post(url, token, body):
    r = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST",
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json", "Accept": "application/json"})
    with urllib.request.urlopen(r, timeout=120) as resp:
        return json.loads(resp.read())

def dek_info(d):
    """Dekinfo van een hengst, kort: wie ze invulde (handmatig of automatisch) en wanneer."""
    if not isinstance(d, dict) or not d: return None
    return {"herkomst": "automatisch" if d.get("herkomst") == "automatisch" else "handmatig", "bijgewerkt": d.get("bijgewerkt") or ""}

def downloadlinks(site, token, items, prefix=""):
    """Openbare repository: zet bij elk item met een afbeelding een beveiligde downloadlink in plaats van het bestand."""
    ids = [prefix + x["id"] for x in items if x.get("bijlage") == "niet_gedeeld"]
    if not ids: return 0
    links = {}
    try:
        for i in range(0, len(ids), 200):
            r = post(site + "/api/downloadlinks", token, {"ids": ids[i:i + 200]}) or {}
            links.update(r.get("links") or {})
    except Exception as e:  # oude serverversie zonder downloadlinks: afbeeldingen blijven niet gedeeld
        print(f"Downloadlinks niet aangemaakt: {e}"); return 0
    n = 0
    for x in items:
        l = links.get(prefix + x["id"])
        if x.get("bijlage") == "niet_gedeeld" and l:
            x["bijlage"] = "link"; x["download"] = site + l; n += 1
    return n

def main():
    site, uit = sys.argv[1].rstrip("/"), sys.argv[2]
    token = os.environ["FOKWIJZER_TOKEN"]
    os.makedirs(uit, exist_ok=True)
    delen = os.environ.get("BIJLAGEN_DELEN", "").lower() == "true"
    aanvragen = []
    niet_gevonden = []
    for d in get(site + "/api/c/aanvragen", token):
        a = d.get("data") or {}
        if a.get("status") == "niet_gevonden":
            x = {k: a[k] for k in ("naam", "link", "aangevraagd_op", "kandidaten") if k in a}
            x["id"] = d["id"]
            x["sleutel"] = d["id"] + "|" + str(a.get("vorige_poging") or a.get("aangevraagd_op") or "")
            niet_gevonden.append(x)
        if a.get("status") != "wachtrij": continue
        x = {k: a[k] for k in VELDEN if k in a}
        x["id"] = d["id"]
        bw = a.get("bewijs")
        if isinstance(bw, dict):
            x["bewijs"] = {k: bw[k] for k in BEWIJS_VELDEN if k in bw}
            x["bewijs"]["bestanden"] = [{"id": str(i), "bijlage": "niet_gedeeld"} for i in (bw.get("bestanden") or [])[:6]
                                        if isinstance(i, str) and re.match(r"^bw-[A-Za-z0-9_-]{1,80}-\d$", i)]
            if delen:
                for f in x["bewijs"]["bestanden"]:
                    try:
                        b = (get(site + "/api/c/bijlagen/" + f["id"], token) or {}).get("data") or {}
                        f["naam"] = str(b.get("naam") or "")[:120]
                        m = IMG_RE.match(b.get("afbeelding") or "")
                        if m:
                            inhoud, ext = base64.b64decode(m.group(2)), EXT[m.group(1)]
                        elif (b.get("afbeelding") or "").startswith("data:application/pdf;base64,"):
                            inhoud, ext = base64.b64decode(b["afbeelding"].split(",", 1)[1]), "pdf"
                        elif b.get("type") == "application/pdf":
                            delen_b64 = [(get(site + f"/api/c/bijlagen/{f['id']}-d{k}", token) or {}).get("data", {}).get("data", "") for k in range(int(b.get("delen") or 0))]
                            inhoud, ext = base64.b64decode("".join(delen_b64)), "pdf"
                        else:
                            continue
                        os.makedirs(os.path.join(uit, "bijlagen"), exist_ok=True)
                        with open(os.path.join(uit, "bijlagen", f["id"] + "." + ext), "wb") as fh:
                            fh.write(inhoud)
                        f["bijlage"] = "bijlagen/" + f["id"] + "." + ext
                    except Exception as e:
                        print(f"Bewijs {f['id']} niet opgehaald: {e}")
        x["sleutel"] = d["id"] + "|" + str(a.get("vorige_poging") or a.get("aangevraagd_op") or "")
        if a.get("bijlage"):
            x["bijlage"] = "niet_gedeeld"
            if delen:
                try:
                    b = (get(site + "/api/c/bijlagen/" + d["id"], token) or {}).get("data") or {}
                    m = IMG_RE.match(b.get("afbeelding") or "")
                    if m:
                        os.makedirs(os.path.join(uit, "bijlagen"), exist_ok=True)
                        naam = d["id"] + "." + EXT[m.group(1)]
                        with open(os.path.join(uit, "bijlagen", naam), "wb") as f:
                            f.write(base64.b64decode(m.group(2)))
                        x["bijlage"] = "bijlagen/" + naam
                except Exception as e:  # een ontbrekende afbeelding mag de wachtrij niet tegenhouden
                    print(f"Afbeelding bij {d['id']} niet opgehaald: {e}")
        aanvragen.append(x)
    aanvragen.sort(key=lambda x: x.get("aangevraagd_op") or "")
    # Stamboomtests (Beheer): afbeeldingen waarvan enkel de stamboom gelezen moet worden.
    tests = []
    try:
        lijst = get(site + "/api/c/stamboomtests", token) or []
    except Exception as e:  # oude serverversie zonder deze collectie
        print(f"Stamboomtests niet opgehaald: {e}"); lijst = []
    for d in lijst:
        t = d.get("data") or {}
        if t.get("status") != "wachtrij": continue
        x = {k: t[k] for k in ("bestand", "aangemaakt_op", "opnieuw_op", "feedback", "vorig_resultaat") if k in t}
        x["id"] = d["id"]
        x["sleutel"] = d["id"] + "|" + str(t.get("opnieuw_op") or t.get("aangemaakt_op") or "")
        x["bijlage"] = "niet_gedeeld"
        if delen:
            try:
                b = (get(site + "/api/c/bijlagen/st-" + d["id"], token) or {}).get("data") or {}
                m = IMG_RE.match(b.get("afbeelding") or "")
                if m:
                    os.makedirs(os.path.join(uit, "bijlagen"), exist_ok=True)
                    naam = "st-" + d["id"] + "." + EXT[m.group(1)]
                    with open(os.path.join(uit, "bijlagen", naam), "wb") as f:
                        f.write(base64.b64decode(m.group(2)))
                    x["bijlage"] = "bijlagen/" + naam
            except Exception as e:
                print(f"Afbeelding bij stamboomtest {d['id']} niet opgehaald: {e}")
        tests.append(x)
    tests.sort(key=lambda x: x.get("opnieuw_op") or x.get("aangemaakt_op") or "")
    # Expertenraad: aanvragen voor een advies over een fokcombinatie (zonder wie ze aanvroeg).
    raad = []
    try:
        lijst = get(site + "/api/c/councilvragen", token) or []
    except Exception as e:  # oude serverversie zonder deze collectie
        print(f"Expertenraad niet opgehaald: {e}"); lijst = []
    for d in lijst:
        c = d.get("data") or {}
        if c.get("status") != "wachtrij": continue
        x = {k: c[k] for k in ("hengst_id", "merrie_id", "hengst", "merrie", "aangevraagd_op", "gegevens") if k in c}
        x["id"] = d["id"]
        x["sleutel"] = d["id"] + "|" + str(c.get("aangevraagd_op") or "")
        raad.append(x)
    raad.sort(key=lambda x: x.get("aangevraagd_op") or "")
    with open(os.path.join(uit, "councilvragen.json"), "w", encoding="utf-8") as f:
        json.dump(raad, f, ensure_ascii=False, indent=1)
    bewijs = [f for a in aanvragen for f in (a.get("bewijs") or {}).get("bestanden", [])]
    links = 0 if delen else downloadlinks(site, token, aanvragen) + downloadlinks(site, token, tests, "st-") + downloadlinks(site, token, bewijs)
    paarden = []
    for d in get(site + "/api/c/paarden", token):
        p = d.get("data") or {}
        sb = p.get("stamboom") or {}
        paarden.append({k: v for k, v in {"id": d["id"], "naam": p.get("naam"), "naam_varianten": p.get("naam_varianten"),
            "geboortejaar": p.get("geboortejaar"), "geslacht": p.get("geslacht"), "v": sb.get("v"), "m": sb.get("m"), "mv": sb.get("mv"),
            "ruin": p.get("ruin"), "dek": dek_info(p.get("dek"))}.items() if v})
    paarden.sort(key=lambda x: x["id"])
    with open(os.path.join(uit, "aanvragen.json"), "w", encoding="utf-8") as f:
        json.dump(aanvragen, f, ensure_ascii=False, indent=1)
    niet_gevonden.sort(key=lambda x: x.get("aangevraagd_op") or "")
    with open(os.path.join(uit, "niet_gevonden.json"), "w", encoding="utf-8") as f:
        json.dump(niet_gevonden, f, ensure_ascii=False, indent=1)
    with open(os.path.join(uit, "stamboomtests.json"), "w", encoding="utf-8") as f:
        json.dump(tests, f, ensure_ascii=False, indent=1)
    with open(os.path.join(uit, "paarden.json"), "w", encoding="utf-8") as f:
        json.dump(paarden, f, ensure_ascii=False, separators=(",", ":"))
    met = sum(1 for a in aanvragen if a.get("bijlage", "").startswith("bijlagen/") or a.get("bijlage") == "link")
    print(f"Wachtrij: {len(aanvragen)} aanvragen ({met} met afbeelding). Niet gevonden: {len(niet_gevonden)}. Paarden op de site: {len(paarden)}."
          + f" Stamboomtests in de wachtrij: {len(tests)}. Expertenraad: {len(raad)}."
          + ("" if delen else f" Repository openbaar: {links} beveiligde downloadlinks in plaats van afbeeldingen."))

if __name__ == "__main__":
    main()
