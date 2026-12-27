#!/usr/bin/env python3
"""Uitslagen Jumping Mechelen: koppelt de overgenomen uitslagen aan De Fokwijzer en maakt drie bestanden.

Gebruik: python3 -I jm-uitslagen.py <map> <JJJJ-MM-DD>
In <map>:
  paarden.json   uit origin/wachtrij (wachtrij/paarden.json)
  imports/       kopie van de *.json uit imports/ op origin/imports (paarden die pas zijn toegevoegd)
  proeven.json   {"proeven":[{"code","naam","hoogte","uur","arena","stand","tweede":""|"barrage"|"fase2"|"ronde2",
                  "jeugd":true|false,"pagina":"<naam van de startlijstpagina /jm/<pagina>, of leeg>","aantal":<starts op de pagina>}],
                  "pony":[{"naam","url"}],"geen":["proef zonder uitslag"],"hand":{"<paard in uitslag>":"<id op de site>"}}
  <CODE>.txt     een regel per start, 16 velden met puntkomma:
                 plaats(of EL/RT/WD);hnr;paard;ruiter;land;straf;tijd;straf2;tijd2;leeftijd;S|M|G|leeg;stamboek;vader;moedervader;fei;prijs
  Ploegenproef: tweede "ronde2", plaats = plaats van de ploeg (dus 4 keer dezelfde), "ploeg uitgesloten" als de ploeg
  geen eindplaats heeft, en in de naam van de proef "(plaats van de ploeg)".
Uit: uitslagen-jumping-mechelen-<datum>.md en .csv (voor Timmy) en jm-uitslagen.json (voor imports/, openbaar op /jm/uitslagen).
"""
import csv, glob, json, os, re, sys, unicodedata
M, D = sys.argv[1], sys.argv[2]
U = "https://results.hippodata.de/2026/2729/html/en/longinestiming/"
SITE = "https://fokwijzer.onrender.com/?"
RUIN = "✂️ ruin, geen link"
GES = {"S": "hengst", "M": "merrie", "G": "ruin", "": ""}
VELD = "pl hnr paard ruiter land s1 t1 s2 t2 leeftijd sex sb v mv fei prijs".split()

def n(s):
    s = unicodedata.normalize("NFD", str(s or "").replace("ß", "ss")).encode("ascii", "ignore").decode().lower().replace("'", "")
    s = re.sub(r"\bv[/ .]?d\b", "van de", s); s = re.sub(r"\bv[/ .]?h\b", "van het", s); s = re.sub(r"\bv ?t\b|\bvan ?t\b", "van het", s)
    return re.sub(r"[^a-z0-9]", "", s)

H = {h["id"]: h for h in json.load(open(f"{M}/paarden.json"))}
for f in sorted(glob.glob(f"{M}/imports/*.json")):
    j = json.load(open(f))
    p = (j.get("collecties") or {}).get("paarden") if isinstance(j, dict) and not j.get("modus") else None
    for k, x in (p or {}).items():
        st = x.get("stamboom") or {}
        H.setdefault(k, {"id": k, "naam": x.get("naam", ""), "naam_varianten": x.get("naam_varianten", []), "geboortejaar": x.get("geboortejaar"), "geslacht": x.get("geslacht"), "v": st.get("v"), "mv": st.get("mv")})
idx = {}
for h in H.values():
    for a in {n(h.get("naam"))} | {n(a) for a in h.get("naam_varianten") or []}:
        if a: idx.setdefault(a, []).append(h)

# Geslacht volgens Equipe gaat voor op de letter van Longines Timing (die is bij nationale proeven vaak fout).
# Bestand: taken/geslacht-equipe.json naast dit script (of in <map>). Zoeken op FEI-nummer, anders naam plus geboortejaar.
GF, GN = {}, {}
for f in (os.path.join(os.path.dirname(os.path.abspath(__file__)), "geslacht-equipe.json"), f"{M}/geslacht-equipe.json"):
    if os.path.exists(f):
        for x in json.load(open(f, encoding="utf-8"))["paarden"]:
            if x.get("fei"): GF[x["fei"]] = x["geslacht"]
            if x.get("jaar"): GN[(n(x["naam"]), x["jaar"])] = x["geslacht"]
if not GF: print("LET OP: taken/geslacht-equipe.json niet gevonden, geslacht komt enkel van Longines. Zet het bestand naast dit script.")
J = json.load(open(f"{M}/proeven.json")); P = J["proeven"]; hand = J.get("hand", {})
rows, ruinop, sexv, leeg, afst = {}, [], [], [], []
for p in P:
    c = p["code"]; rows[c] = []
    for l in open(f"{M}/{c}.txt", encoding="utf-8"):
        if not l.strip(): continue
        w = l.rstrip("\n").split(";"); assert len(w) == 16, (c, l)
        r = dict(zip(VELD, (x.strip() for x in w))); yr = int(D[:4]) - int(r["leeftijd"]) if r["leeftijd"] else None
        g = GES[r["sex"]]
        eq = GF.get(r["fei"]) or GN.get((n(r["paard"]), yr))
        if eq and eq != g: print(f"Geslacht volgens Equipe: {c} {r['paard']}: {g or 'leeg'} -> {eq}"); g = eq
        def vader(h):
            a, b = n(h.get("v")), n(r["v"]); return bool(a and b and (a in b or b in a))
        kand = [H[hand[r["paard"]]]] if r["paard"] in hand else idx.get(n(r["paard"]), [])
        ok = [h for h in kand if (yr and h.get("geboortejaar") == yr) or (vader(h) and (not yr or not h.get("geboortejaar")))]
        if len(ok) > 1: print("TWIJFEL, geen link:", c, r["paard"], [h["id"] for h in ok]); ok = []
        h = ok[0] if ok else None; r.update(ges=g, jaar=str(yr or ""), id="", sg="")
        if g == "ruin":
            r["dfw"] = RUIN
            for x in ok or kand: ruinop.append((r["paard"], c, x, bool(ok)))
        elif not g:
            r["dfw"] = "geslacht onbekend, geen link"
            if h: sexv.append((r["paard"], c, "geen geslacht", h))
        elif h:
            sg = h.get("geslacht") if h.get("geslacht") in ("merrie", "hengst") else g
            if sg != g: sexv.append((r["paard"], c, g, h))
            if not h.get("geslacht"): leeg.append((r["paard"], c, g, h["id"]))
            if r["v"] and h.get("v") and not vader(h): afst.append((r["paard"], c, r["v"], h["v"], h["id"]))
            r.update(dfw=f"{SITE}{sg}={h['id']}", id=h["id"], sg=sg)
        else: r["dfw"] = "nog niet in De Fokwijzer"
        rows[c].append(r)
    q = rows[c]; pl = [int(r["pl"]) for r in q if r["pl"].isdigit()]
    assert len(q) == p["aantal"], f"{c}: {len(q)} rijen, pagina heeft {p['aantal']}"
    assert pl == sorted(pl) and pl[0] == 1, f"{c}: plaatsen kloppen niet"
    assert len({r["hnr"] for r in q}) == len(q), f"{c}: dubbel startnummer"

link = lambda t: f"[bekijk in De Fokwijzer]({t})" if t.startswith("http") else t
url = lambda c: f"{U}resultlist_{c}.html"
def best(c, s):
    for x in rows[c]:
        if x["ges"] == s and x["pl"].isdigit(): return f"{x['pl']}e: {x['paard']} ({x['ruiter']}), {link(x['dfw'])}"
    return f"geen {s} in de uitslag"
o = [f"# Uitslagen Jumping Mechelen, {D}", "", "**Ruinen hebben geen link naar De Fokwijzer: je kan er niet mee fokken. Ze staan enkel in de uitslag omdat de plaatsen anders niet kloppen.**", "",
     f"{len(P)} springproeven voor paarden, {sum(map(len, rows.values()))} starts. Bron: Longines Timing (results.hippodata.de). Ook op https://fokwijzer.onrender.com/jm/uitslagen", "",
     "## Kort overzicht", "", "| Uur | Arena | Proef | Winnaar | Beste merrie | Beste hengst |", "|---|---|---|---|---|---|"]
for p in sorted(P, key=lambda p: p["uur"]):
    c = p["code"]; w = rows[c][0]
    o.append(f"| {p['uur']} | {p['arena']} | {c}: {p['naam']}, hoogte {p['hoogte'] or 'niet vermeld'} | {w['paard']} ({w['ruiter']}), {w['ges'] or 'geslacht onbekend'} | {best(c, 'merrie')} | {best(c, 'hengst')} |")
o += ["", "EL = uitgesloten, RT = opgegeven, zoals het op de pagina staat. Een leeg vak betekent dat de pagina het niet vermeldt.", ""]
for p in P:
    c, tw, R = p["code"], p.get("tweede"), rows[p["code"]]
    o += [f"## {c}: {p['naam']}", "", f"{p['uur']} uur, {p['arena']}, hoogte {p['hoogte'] or 'niet vermeld'}. {len(R)} starts. [Uitslag op Longines Timing]({url(c)}) (stand van {p['stand']} uur).", ""]
    if tw == "fase2": o += ["De pagina geeft één tijd per combinatie, zonder aparte tijd voor fase 1.", ""]
    K = [("pl", "Plaats"), ("hnr", "Nr."), ("paard", "Paard"), ("ruiter", "Ruiter"), ("land", "Land")]
    K += {"barrage": [("s1", "Straf"), ("t1", "Tijd"), ("s2", "Straf barrage"), ("t2", "Tijd barrage")], "fase2": [("s1", "Straf fase 1"), ("s2", "Straf fase 2"), ("t2", "Tijd")], "ronde2": [("s1", "Straf ronde 1"), ("t1", "Tijd ronde 1"), ("s2", "Straf ronde 2"), ("t2", "Tijd ronde 2")]}.get(tw, [("s1", "Straf"), ("t1", "Tijd")])
    K += [("ges", "Geslacht"), ("jaar", "Geb."), ("sb", "Stamboek"), ("v", "Vader"), ("mv", "Moedervader")] + [k for k in (("fei", "FEI-nr."), ("prijs", "Prijs (EUR)")) if any(x[k[0]] for x in R)] + [("dfw", "De Fokwijzer")]
    o += ["| " + " | ".join(k[1] for k in K) + " |", "|" + "---|" * len(K)]
    o += ["| " + " | ".join(link(x[k]) if k == "dfw" else x[k].replace("|", "/") for k, _ in K) + " |" for x in R] + [""]
if J.get("geen"): o += ["## Nog geen uitslag", ""] + [f"- {x}" for x in J["geen"]] + [""]
if J.get("pony"): o += ["## Ponyproeven", ""] + [f"- {x['naam']}: [uitslag]({x['url']})" for x in J["pony"]] + [""]
o += ["## Na te kijken door Timmy", ""]
def blok(t, r):
    if r: o.extend([f"**{t}**", ""] + ["- " + x for x in r] + [""])
blok("Ruinen die wel op De Fokwijzer staan (geen link gezet)", [f"{a} ({c}): op de site {h.get('geslacht') or 'geslacht leeg'}{'' if ok else ', enkel de naam klopt'} (id {h['id']})" for a, c, h, ok in ruinop])
blok("Geslacht verschilt tussen de uitslag en De Fokwijzer (de link volgt de site)", [f"{a} ({c}): uitslag {s}, site {h.get('geslacht') or 'leeg'} (id {h['id']})" for a, c, s, h in sexv])
blok("Vader anders dan op De Fokwijzer (naam en geboortejaar kloppen, dus wel gelinkt)", [f"{a} ({c}): uitslag {x}, site {y} (id {i})" for a, c, x, y, i in afst])
blok("Geslacht nog leeg op De Fokwijzer (de link opent pas als het ingevuld is)", [f"{a} ({c}): uitslag {s} (id {i})" for a, c, s, i in leeg])
md = "\n".join(o) + "\n"; basis = f"{M}/uitslagen-jumping-mechelen-{D}"
assert "—" not in md and not [l for l in md.splitlines() if l.startswith("| ") and "✂️" in l and "bekijk in" in l and "resultlist" not in l and l.count("|") > 8]
open(basis + ".md", "w", encoding="utf-8").write(md)
with open(basis + ".csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f, delimiter=";")
    w.writerow("Datum;Proef;Naam proef;Hoogte;Uur;Arena;Plaats;Startnummer;Paard;Ruiter;Land;Strafpunten;Tijd;Strafpunten barrage of fase 2;Tijd barrage of fase 2;Geslacht;Geboortejaar;Stamboek;Vader;Moedervader;FEI-nummer;Prijzengeld EUR;De Fokwijzer;Bron".split(";"))
    for p in P:
        for x in rows[p["code"]]:
            w.writerow([D, p["code"], p["naam"], p["hoogte"], p["uur"], p["arena"]] + [x[k] for k in "pl hnr paard ruiter land s1 t1 s2 t2 ges jaar sb v mv fei prijs dfw".split()] + [url(p["code"])])

# Openbaar document per dag. Jeugdproeven: zonder namen van de ruiters. Lege velden vallen weg.
def openbaar(p):
    kort = lambda s: re.sub(r"\s*\(.*\)", "", s)
    rij = lambda x: {k: v for k, v in dict(pl=x["pl"], n=x["paard"], r="" if p.get("jeugd") else x["ruiter"], s1=kort(x["s1"]), t1=x["t1"], s2=kort(x["s2"]), t2=x["t2"], g=x["ges"], j=x["jaar"], v=x["v"], mv=x["mv"], id=x["id"], sg=x["sg"]).items() if v}
    return dict(code=p["code"], naam=p["naam"], hoogte=p["hoogte"], uur=p["uur"], arena=p["arena"], tweede=p.get("tweede", ""), pagina=p.get("pagina", ""), url=url(p["code"]), rijen=[rij(x) for x in rows[p["code"]]])
delen, maat = [[]], 0
for p in sorted(P, key=lambda p: p["uur"]):
    x = openbaar(p); g = len(json.dumps(x, ensure_ascii=False).encode()); assert g < 85e3, f"{p['code']} te groot"
    if delen[-1] and maat + g > 85e3: delen.append([]); maat = 0
    delen[-1].append(x); maat += g
docs = {f"jm-uitslag-{D}" + (f"-{i + 1}" if i else ""): dict(datum=D, delen=len(delen), proeven=d, **({} if i else dict(pony=J.get("pony", []), geen=J.get("geen", [])))) for i, d in enumerate(delen)}
assert not [x for d in docs.values() for p in d["proeven"] for x in p["rijen"] if x.get("id") and x.get("g") not in ("merrie", "hengst")]
json.dump({"formaat": "fokwijzer-export", "datum": D, "collecties": {"systeem": docs}}, open(f"{M}/jm-uitslagen.json", "w", encoding="utf-8"), ensure_ascii=False)
alle = [x for q in rows.values() for x in q]
print(f"{len(P)} proeven, {len(alle)} starts, {sum(bool(x['id']) for x in alle)} links, {sum(x['ges'] == 'ruin' for x in alle)} ruinen, {sum(x['dfw'].startswith('nog niet') for x in alle)} nog niet op de site, {len(docs)} document(en)")
for p in P: print(p["code"], p["aantal"], [(x["paard"], x["ruiter"]) for x in rows[p["code"]][:3]])
