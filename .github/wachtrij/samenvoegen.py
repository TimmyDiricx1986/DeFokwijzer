#!/usr/bin/env python3
"""Voegt dubbele paarden op de website samen.

Bestand (imports/<datum>-samenvoegen-<naam>.json):
{"formaat": "fokwijzer-samenvoegen", "datum": "YYYY-MM-DD",
 "zetten": {"<id>": {"stamboom": {"mv": "..."}, "bronnen": [...], "opmerking_toevoeging": "..."}},   (optioneel, overschrijft;
   ook "naam", "geslacht", "ruin", "geboortejaar", "naam_varianten", "opmerking_weg"; een stamboomvak op null wordt leeggemaakt)
 "samenvoegen": [{"houden": "<id>", "weg": "<id>", "naam_varianten_erbij": ["..."], "reden": "..."}],
 "verwijderen": [{"id": "<id>", "reden": "..."}]}   (optioneel, enkel na akkoord van de beheerder)

Per paar:
- het record "houden" blijft; lege velden en lege stamboomvakken worden aangevuld uit "weg";
  de naam van "weg" en zijn varianten komen bij naam_varianten; bronnen worden samengevoegd;
- in de stamboom van alle andere paarden wordt de naam van "weg" (en zijn varianten) vervangen door de naam van "houden";
- daarna wordt "weg" verwijderd.
Draait het opnieuw nadat "weg" al weg is, dan wordt enkel de stamboom nog nagekeken.

Gebruik: FOKWIJZER_TOKEN=... python3 samenvoegen.py https://fokwijzer.onrender.com bestand.json
"""
import json, os, sys, urllib.request

def req(url, token, body=None, method=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method or ("POST" if data else "GET"),
        headers={"Content-Type": "application/json", "Authorization": "Bearer " + token})
    with urllib.request.urlopen(r, timeout=180) as resp:
        return json.loads(resp.read())

def neutralize(v):
    if isinstance(v, str): return v.replace("<", "‹").replace(">", "›")
    if isinstance(v, list): return [neutralize(x) for x in v]
    if isinstance(v, dict): return {k: neutralize(x) for k, x in v.items()}
    return v

def leeg(v):
    return v is None or v == "" or v == [] or v == {}

def main():
    site, path = sys.argv[1].rstrip("/"), sys.argv[2]
    token = os.environ["FOKWIJZER_TOKEN"]
    spec = json.load(open(path, encoding="utf-8"))
    if spec.get("formaat") != "fokwijzer-samenvoegen": sys.exit("Geen samenvoeg-bestand.")
    datum = spec.get("datum")
    paarden = {d["id"]: d["data"] for d in req(site + "/api/c/paarden", token) if isinstance(d.get("data"), dict)}
    print(f"Op de site: {len(paarden)} paarden.")
    gewijzigd = {}
    te_verwijderen = []
    for p in spec["samenvoegen"]:
        hid, wid = p["houden"], p["weg"]
        if hid not in paarden:
            print(f"OVERGESLAGEN: {hid} bestaat niet."); continue
        h = json.loads(json.dumps(gewijzigd.get(hid) or paarden[hid]))
        hnaam = h.get("naam") or ""
        oude_namen = {n.strip().lower() for n in p.get("oude_namen", []) if n}
        w = paarden.get(wid)
        if w is not None:
            # stamboom aanvullen
            sb = h.get("stamboom") if isinstance(h.get("stamboom"), dict) else {}
            for k, v in (w.get("stamboom") or {}).items():
                if v and not sb.get(k): sb[k] = v
            if sb: h["stamboom"] = sb
            # andere lege velden aanvullen
            for k, v in w.items():
                if k in ("naam", "naam_varianten", "stamboom", "bronnen", "opmerking", "bijgewerkt", "eigenaar_id"): continue
                if leeg(h.get(k)) and not leeg(v): h[k] = v
            urls = {b.get("url") for b in h.get("bronnen") or [] if isinstance(b, dict)}
            h["bronnen"] = list(h.get("bronnen") or []) + [b for b in (w.get("bronnen") or []) if isinstance(b, dict) and b.get("url") not in urls]
            oude_namen |= {n.strip().lower() for n in [w.get("naam")] + list(w.get("naam_varianten") or []) if n}
            te_verwijderen.append(wid)
            extra = f"Samengevoegd met dubbel record '{w.get('naam')}' ({datum})."
            if extra not in str(h.get("opmerking", "")):
                h["opmerking"] = (str(h.get("opmerking") or "") + " " + extra).strip()
        else:
            print(f"{wid} bestaat niet (meer); enkel stamboom nakijken.")
        varianten = list(h.get("naam_varianten") or [])
        # "namen_niet_bewaren": true -> de (bv. verminkte) namen van "weg" niet als variant bewaren
        wnamen = [] if p.get("namen_niet_bewaren") else [paarden.get(wid, {}).get("naam")] + list(paarden.get(wid, {}).get("naam_varianten") or [])
        for n in wnamen + p.get("naam_varianten_erbij", []):
            if n and n.lower() != hnaam.lower() and n.lower() not in {x.lower() for x in varianten}:
                varianten.append(n)
        h["naam_varianten"] = varianten
        if datum: h["bijgewerkt"] = datum
        gewijzigd[hid] = h
        oude_namen.discard(hnaam.lower())
        # verwijzingen in andere stambomen omzetten
        n_vak = 0
        for id_, d in paarden.items():
            # "stamboom_niet_omzetten": true -> verwijzingen in andere stambomen ongemoeid laten (bv. bij een bekende naamgenoot)
            if p.get("stamboom_niet_omzetten"): break
            if id_ in (hid, wid): continue
            cur = gewijzigd.get(id_) or d
            sb = cur.get("stamboom")
            if not isinstance(sb, dict): continue
            nieuw = {k: (hnaam if isinstance(v, str) and v.strip().lower() in oude_namen else v) for k, v in sb.items()}
            if nieuw != sb:
                c = json.loads(json.dumps(cur)); c["stamboom"] = nieuw
                gewijzigd[id_] = c
                n_vak += sum(1 for k in sb if sb[k] != nieuw[k])
        print(f"{wid} -> {hid} ('{hnaam}'): {n_vak} stamboomvakken omgezet.")
    # "zetten": verbeteringen die bestaande waarden WEL overschrijven (enkel na akkoord van de beheerder)
    for id_, z in (spec.get("zetten") or {}).items():
        if id_ not in paarden:
            print(f"OVERGESLAGEN: {id_} bestaat niet."); continue
        d = json.loads(json.dumps(gewijzigd.get(id_) or paarden[id_]))
        sb = d.get("stamboom") if isinstance(d.get("stamboom"), dict) else {}
        for k, v in (z.get("stamboom") or {}).items():
            if sb.get(k) != v: print(f"{id_} {k}: {sb.get(k)!r} -> {v!r}")
            if v is None: sb.pop(k, None)   # null = vak leegmaken
            else: sb[k] = v
        d["stamboom"] = sb
        for k in ("naam", "geslacht", "ruin", "geboortejaar"):
            if k in z and d.get(k) != z[k]:
                print(f"{id_} {k}: {d.get(k)!r} -> {z[k]!r}"); d[k] = z[k]
        if "naam_varianten" in z:
            d["naam_varianten"] = [n for n in z["naam_varianten"] if n.lower() != str(d.get("naam", "")).lower()]
        for t in z.get("opmerking_weg", []):
            d["opmerking"] = " ".join(str(d.get("opmerking") or "").replace(t, "").split())
        urls = {b.get("url") for b in d.get("bronnen") or [] if isinstance(b, dict)}
        d["bronnen"] = list(d.get("bronnen") or []) + [b for b in z.get("bronnen", []) if b.get("url") not in urls]
        t = z.get("opmerking_toevoeging")
        if t and t not in str(d.get("opmerking", "")): d["opmerking"] = (str(d.get("opmerking") or "") + " " + t).strip()
        if datum: d["bijgewerkt"] = datum
        gewijzigd[id_] = d
    # "verwijderen": paarden die niet op de site horen (bv. een pony), enkel na akkoord van de beheerder
    for x in spec.get("verwijderen") or []:
        if x["id"] in paarden:
            te_verwijderen.append(x["id"]); gewijzigd.pop(x["id"], None)
        else: print(f"OVERGESLAGEN: {x['id']} bestaat niet.")
    docs = [{"coll": "paarden", "id": i, "data": neutralize(d)} for i, d in gewijzigd.items()]
    fout = 0
    for i in range(0, len(docs), 150):
        for r in req(site + "/api/bulk", token, {"docs": docs[i:i+150]})["resultaat"]:
            if not (isinstance(r, dict) and r.get("ok")): fout += 1; print("FOUT", r)
    print(f"Bijgewerkt: {len(docs) - fout} paarden, {fout} fouten.")
    if fout: sys.exit(1)
    for wid in te_verwijderen:
        r = req(site + "/api/c/paarden/" + wid, token, method="DELETE")
        print(f"Verwijderd {wid}: {r.get('ok')}")
    print(f"Nu {len(req(site + '/api/c/paarden', token))} paarden op de site.")

main()
