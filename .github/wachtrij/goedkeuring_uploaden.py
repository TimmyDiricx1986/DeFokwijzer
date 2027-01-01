#!/usr/bin/env python3
"""Zet de goedkeuring van hengsten bij stamboeken op de website ("Goedgekeurd bij").
Het bestand (formaat fokwijzer-export, modus "goedkeuring") bevat per paard-id
{"goedkeuring": {"lijst": [{"stamboek", "status": "goedgekeurd"|"voorlopig", "sinds", "bron": {"naam", "url"}}]}}.
Regels: enkel bestaande hengsten (geen ruinen); een goedkeuring die een beheerder zelf invulde (zonder herkomst
"automatisch") wordt NOOIT overschreven; automatische gegevens enkel door nieuwere. Er wordt enkel het veld
"goedkeuring" samengevoegd (PATCH), de rest van het paard blijft onaangeroerd. Bestaande stamboeken in de lijst
blijven staan als het nieuwe bestand er niets over zegt (de agent controleert niet altijd alle stamboeken tegelijk).
Gebruik: FOKWIJZER_TOKEN=... python3 goedkeuring_uploaden.py https://fokwijzer.onrender.com bestand.json
"""
import json, os, re, sys, time, urllib.request, urllib.error

ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.\-]{0,159}$")
URL_RE = re.compile(r"^https?://[^\s/]+\.[^\s]+$", re.I)
SPERMA = {"vers", "diepvries", "natuurlijk"}
BESCHIK = {"beschikbaar", "beperkt", "niet"}
TEKST = {"dekgeld": 160, "seizoen": 20, "toelichting": 300, "station": 120}

def neutralize(v):
    if isinstance(v, str): return v.replace("<", "\u2039").replace(">", "\u203a")
    if isinstance(v, list): return [neutralize(x) for x in v]
    if isinstance(v, dict): return {k: neutralize(x) for k, x in v.items()}
    return v

def req(method, url, token, body=None):
    data = json.dumps(body).encode() if body is not None else None
    for poging in range(4):
        try:
            r = urllib.request.Request(url, data=data, method=method,
                headers={"Content-Type": "application/json", "Authorization": "Bearer " + token})
            with urllib.request.urlopen(r, timeout=120) as resp:
                return json.loads(resp.read())
        except urllib.error.HTTPError as e:
            if e.code in (401, 403): sys.exit(f"Geweigerd ({e.code}): controleer FOKWIJZER_TOKEN.")
            if e.code in (400, 404): return {"fout": e.read().decode(errors="replace")[:300]}
            if poging == 3: raise
        except urllib.error.URLError:
            if poging == 3: raise
        time.sleep(15)

STATUS = {"goedgekeurd", "voorlopig"}

def schoon_item(x):
    if not isinstance(x, dict): return None
    stb = str(x.get("stamboek") or "").strip()[:60]
    if not stb or x.get("status") not in STATUS: return None
    out = {"stamboek": stb, "status": x["status"]}
    s = str(x.get("sinds") or "").strip()[:10]
    if re.match(r"^\d{4}(-\d{2}(-\d{2})?)?$", s): out["sinds"] = s
    b = x.get("bron")
    if isinstance(b, dict) and isinstance(b.get("url"), str) and URL_RE.match(b["url"].strip()):
        out["bron"] = {"naam": str(b.get("naam") or stb)[:120], "url": b["url"].strip()[:500]}
    if "bron" not in out: return None  # elke goedkeuring moet een bron hebben
    return neutralize(out)

def samen(oud, nieuw):
    """Nieuwe items vervangen die van hetzelfde stamboek; andere stamboeken blijven staan."""
    sleutel = lambda x: x["stamboek"].strip().lower()
    m = {sleutel(x): x for x in (oud or []) if isinstance(x, dict) and x.get("stamboek")}
    for x in nieuw: m[sleutel(x)] = x
    return sorted(m.values(), key=lambda x: x["stamboek"].lower())[:30]

def main():
    site, path = sys.argv[1].rstrip("/"), sys.argv[2]
    token = os.environ["FOKWIJZER_TOKEN"]
    exp = json.load(open(path, encoding="utf-8"))
    if exp.get("formaat") != "fokwijzer-export" or exp.get("modus") != "goedkeuring": sys.exit("Geen goedkeuringsbestand.")
    datum = str(exp.get("datum") or "")[:10]
    ok = overgeslagen = fout = 0
    for id_, item in (exp.get("collecties", {}).get("paarden") or {}).items():
        if not ID_RE.match(id_) or not isinstance(item, dict): fout += 1; print(f"  {id_}: ongeldig"); continue
        g = item.get("goedkeuring") or {}
        lijst = [y for y in (schoon_item(x) for x in (g.get("lijst") or [])) if y]
        if not lijst: overgeslagen += 1; continue
        cur = (req("GET", f"{site}/api/c/paarden/{id_}", token) or {}).get("data")
        if not isinstance(cur, dict): print(f"  {id_}: paard bestaat niet (meer)"); overgeslagen += 1; continue
        if cur.get("geslacht") != "hengst" or cur.get("ruin"): print(f"  {id_}: geen hengst, overgeslagen"); overgeslagen += 1; continue
        oud = cur.get("goedkeuring")
        if isinstance(oud, dict) and oud.get("lijst"):
            if oud.get("herkomst") != "automatisch":
                print(f"  {id_}: goedkeuring werd zelf ingevuld, niet overschreven"); overgeslagen += 1; continue
            if str(oud.get("bijgewerkt") or "") > datum:
                print(f"  {id_}: nieuwere goedkeuring op de site, niet overschreven"); overgeslagen += 1; continue
        nieuw = {"lijst": samen((oud or {}).get("lijst") if isinstance(oud, dict) else None, lijst), "herkomst": "automatisch", "bijgewerkt": datum}
        res = req("PATCH", f"{site}/api/c/paarden/{id_}", token, {"data": {"goedkeuring": nieuw}})
        if res and res.get("ok"): ok += 1; print(f"  {id_}: {cur.get('naam')} -> goedgekeurd bij " + ", ".join(x["stamboek"] for x in nieuw["lijst"]))
        else: fout += 1; print(f"  {id_}: fout {res}")
    print(f"Klaar: {ok} bijgewerkt, {overgeslagen} overgeslagen, {fout} fouten.")
    if fout and not ok: sys.exit(1)

if __name__ == "__main__":
    main()
