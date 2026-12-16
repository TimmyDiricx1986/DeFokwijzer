#!/usr/bin/env python3
"""Maakt NIEUWE paarden voor De Fokwijzer uit open en publieke bronnen.

Wikidata (groen): springpaarden en sportpaardrassen, plus al hun voorouders (tot 8 generaties), en de voorouders
                  van paarden die al in De Fokwijzer staan. Renpaarden zonder band met de sport worden niet opgenomen.
WBFSH (oranje):   alle beschikbare jaren van 'Jumping Sires Top 100 with Progeny': de hengsten, hun nakomelingen
                  (met FEI-ID), de moeders en de moedersvaders.

Paarden die al in De Fokwijzer staan (zelfde naam, en zelfde geboortejaar als dat gekend is) worden overgeslagen.
Schrijft <uit>/<datum>-nieuwe-paarden.json (fokwijzer-export, nieuwe paarden) en <uit>/<datum>-nieuwe-paarden-rapport.md.
Gebruik: python3 nieuwe_paarden.py paarden.json uitmap
"""
import collections, datetime, json, os, re, subprocess, sys, tempfile, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verzamel import Verzameling, ROBOTS, haal, norm, slug, wbfsh_lees_pdf, VANDAAG

SPORTRAS = re.compile(r"warmblood|warmbloed|holstein|hanover|hannover|selle fran|zangersheide|oldenburg|westphal|westfal|"
                      r"trakehn|anglo.?arab|irish sport|sport horse|sportpaard|kwpn|belgian|bavarian|rhineland|mecklenburg|"
                      r"brandenburg|hessian|w[uü]rttemberg|baden|swiss|danish|swedish|polish|czech|slovak|cheval de selle", re.I)
SPORT = re.compile(r"show jumping|jumping|springen|saut d|eventing|equestrian", re.I)
MAX_GEN = 8


class Nieuw:
    """Verzamelt nieuwe paarden, één record per paard, samengevoegd over de bronnen."""
    def __init__(self, vz):
        self.vz, self.rec, self.sleutel = vz, {}, {}
        self.gebruikte_ids = set(vz.paarden)

    def bestaat(self, naam, jaar):
        return self.vz.zoek(naam, jaar) is not None or (not jaar and norm(naam) in self.vz.per_naam)

    def sleutel_van(self, naam, jaar):
        return (norm(naam), jaar) if jaar else (norm(naam), None)

    def zoek_nieuw(self, naam, jaar):
        k = self.sleutel_van(naam, jaar)
        if k in self.sleutel: return self.sleutel[k]
        if jaar and (norm(naam), None) in self.sleutel: return self.sleutel[(norm(naam), None)]
        if not jaar:
            kand = [v for (n, j), v in self.sleutel.items() if n == norm(naam)]
            if len(kand) == 1: return kand[0]
        return None

    def voeg(self, naam, jaar=None, geslacht=None, stamboom=None, velden=None, bron=None, herkomst=""):
        naam = (naam or "").strip()
        if not naam or re.fullmatch(r"Q\d+", naam) or len(norm(naam)) < 2: return None
        if self.bestaat(naam, jaar): return None
        rid = self.zoek_nieuw(naam, jaar)
        ueln = (velden or {}).get("ueln")
        if not rid and ueln and ueln.lower() not in self.gebruikte_ids:
            rid = ueln.lower(); self.gebruikte_ids.add(rid)
            self.rec[rid] = {"naam": naam, "stamboom": {}, "bronnen": [], "record_status": "te_controleren",
                             "herkomst": herkomst, "bijgewerkt": VANDAAG}
        if not rid:
            basis = slug(naam)[:140] + (f"-{jaar}" if jaar else "")
            rid, i = basis, 2
            while rid in self.gebruikte_ids: rid, i = f"{basis}-{i}", i + 1
            self.gebruikte_ids.add(rid)
            self.rec[rid] = {"naam": naam, "stamboom": {}, "bronnen": [], "record_status": "te_controleren",
                             "herkomst": herkomst, "bijgewerkt": VANDAAG}
        r = self.rec[rid]
        self.sleutel[self.sleutel_van(naam, jaar or r.get("geboortejaar"))] = rid
        if jaar and not r.get("geboortejaar"):
            r["geboortejaar"] = jaar; self.sleutel[self.sleutel_van(naam, jaar)] = rid
        if geslacht and not r.get("geslacht"): r["geslacht"] = geslacht
        for k, v in (stamboom or {}).items():
            if v and not r["stamboom"].get(k): r["stamboom"][k] = v
        for k, v in (velden or {}).items():
            if v not in (None, "") and not r.get(k): r[k] = v
        if bron and bron["url"] not in {b["url"] for b in r["bronnen"]}: r["bronnen"].append(bron)
        if herkomst and herkomst not in r["herkomst"]: r["herkomst"] = (r["herkomst"] + ", " + herkomst).strip(", ")
        return rid


# ---------- Wikidata ----------

Q_PAARDEN = """
SELECT ?h ?hLabel ?v ?vLabel ?m ?mLabel ?geb ?sex WHERE {
  ?h wdt:P31 wd:Q726 .
  OPTIONAL { ?h wdt:P22 ?v . } OPTIONAL { ?h wdt:P25 ?m . }
  OPTIONAL { ?h wdt:P569 ?geb . } OPTIONAL { ?h wdt:P21 ?sex . }
  FILTER(BOUND(?v) || BOUND(?m))
  SERVICE wikibase:label { bd:serviceParam wikibase:language "nl,en,de,fr". }
}"""
Q_RAS_SPORT = """
SELECT ?h ?rasLabel ?sportLabel WHERE {
  ?h wdt:P31 wd:Q726 .
  { ?h wdt:P4743 ?ras . } UNION { ?h wdt:P641 ?sport . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}"""

def sparql(q):
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": q, "format": "json"})
    code, body = haal(url, accept="application/sparql-results+json", timeout=180)
    if code != 200: raise RuntimeError(f"Wikidata HTTP {code}")
    return json.loads(body)["results"]["bindings"]

def qid(x): return x["value"].rsplit("/", 1)[-1] if x else None

def wikidata(nw, rapport):
    items = {}   # QID -> {naam, v, m, jaar, sex}
    def item(q, naam=None):
        d = items.setdefault(q, {"naam": None})
        if naam and not re.fullmatch(r"Q\d+", naam) and not d["naam"]: d["naam"] = naam
        return d
    for r in sparql(Q_PAARDEN):
        h = item(qid(r["h"]), r.get("hLabel", {}).get("value"))
        if "v" in r:
            q = qid(r["v"]); h.setdefault("v", q); item(q, r.get("vLabel", {}).get("value")).setdefault("ouder_van_als", "hengst")
        if "m" in r:
            q = qid(r["m"]); h.setdefault("m", q); item(q, r.get("mLabel", {}).get("value")).setdefault("ouder_van_als", "merrie")
        if "geb" in r and "jaar" not in h:
            j = re.match(r"(\d{4})", r["geb"]["value"]); h["jaar"] = int(j.group(1)) if j else None
        if "sex" in r and "sex" not in h:
            h["sex"] = {"Q44148": "hengst", "Q43445": "merrie"}.get(qid(r["sex"]))
    sport = set()
    for r in sparql(Q_RAS_SPORT):
        t = r.get("rasLabel", {}).get("value", "") + " " + r.get("sportLabel", {}).get("value", "")
        if SPORTRAS.search(t) or SPORT.search(t): sport.add(qid(r["h"]))
    # Zaden: sportpaarden + paarden die al in De Fokwijzer staan.
    in_fw = {q for q, d in items.items() if d["naam"] and nw.vz.zoek(d["naam"], d.get("jaar"))}
    zaden = (sport & set(items)) | in_fw
    gen, rand = {q: 0 for q in zaden}, list(zaden)
    while rand:
        q = rand.pop()
        if gen[q] >= MAX_GEN: continue
        for k in ("v", "m"):
            p = items.get(q, {}).get(k)
            if p and p not in gen: gen[p] = gen[q] + 1; rand.append(p)
    naam = lambda q: items.get(q, {}).get("naam") if q else None
    ouder = lambda q, k: items.get(q, {}).get(k) if q else None
    toegevoegd = oud = 0
    # Ouders eerst, zodat het geslacht van voorouders zeker is.
    for q in sorted(gen, key=lambda x: -gen[x]):
        if q in in_fw: continue
        d = items[q]
        if not d["naam"] or re.search(r"\b(dam|mare|sister|filly|colt|foal)\b\s*(\(|$)|^(unnamed|unknown)\b", d["naam"], re.I): continue
        if d.get("jaar") and d["jaar"] < 1900: oud += 1; continue
        geslacht = d.get("sex") or d.get("ouder_van_als")
        v, m = ouder(q, "v"), ouder(q, "m")
        sb = {"v": naam(v), "m": naam(m), "vv": naam(ouder(v, "v")), "vm": naam(ouder(v, "m")),
              "mv": naam(ouder(m, "v")), "mm": naam(ouder(m, "m"))}
        bron = {"naam": f"Wikidata, {d['naam']}", "url": f"https://www.wikidata.org/wiki/{q}", "datum": VANDAAG}
        if nw.voeg(d["naam"], d.get("jaar"), geslacht, {k: x for k, x in sb.items() if x}, None, bron,
                   "bronnen (Wikidata)"): toegevoegd += 1
    rapport.append(f"- Wikidata: {len(items)} paarden bekeken; {len(sport & set(items))} sportpaarden en {len(in_fw)} paarden uit "
                   f"De Fokwijzer als vertrekpunt; met voorouders (tot {MAX_GEN} generaties) {len(gen)} paarden, "
                   f"waarvan {toegevoegd} nieuw voor De Fokwijzer ({oud} geboren voor 1900 niet opgenomen).")


# ---------- WBFSH ----------

def wbfsh(nw, rapport):
    jaren, totaal = [], collections.Counter()
    for jaar in range(datetime.date.today().year, 2009, -1):
        url = f"https://wbfsh.com/downloads/rankings/sires/Jumping_Sires_{jaar}_Top100.pdf"
        if not ROBOTS.mag(url): rapport.append("- WBFSH: niet toegestaan door robots.txt."); return
        ROBOTS.wacht(url)
        code, body = haal(url, accept="application/pdf", poging=2)
        if code != 200 or body[:4] != b"%PDF": continue
        hengsten = wbfsh_lees_pdf(body)
        if not hengsten: continue
        jaren.append(jaar)
        bron = {"naam": f"WBFSH Sire Ranking Jumping {jaar}", "url": url, "datum": VANDAAG}
        for h in hengsten:
            if nw.voeg(naam_schoon(h["naam"]), None, "hengst", None, None, bron, "bronnen (WBFSH)"): totaal["hengsten"] += 1
            for n in h["nakomelingen"]:
                n = {k: (naam_schoon(v) if k in ("naam", "m", "mv") and v else v) for k, v in n.items()}
                if not n.get("naam"): continue
                if n.get("mv") and nw.voeg(n["mv"], None, "hengst", None, None, bron, "bronnen (WBFSH)"): totaal["moedersvaders"] += 1
                if n.get("m") and nw.voeg(n["m"], None, "merrie", {"v": n.get("mv")}, None, bron, "bronnen (WBFSH)"): totaal["moeders"] += 1
                if nw.voeg(n["naam"], n.get("jaar"), None, {"v": naam_schoon(h["naam"]), "m": n.get("m"), "mv": n.get("mv")},
                           {"fei_id": n["fei_id"], "stamboek": n.get("stamboek")}, bron, "bronnen (WBFSH)"):
                    totaal["nakomelingen"] += 1
    rapport.append(f"- WBFSH: jaren {', '.join(map(str, sorted(jaren))) or 'geen'} gelezen; nieuw: {totaal['hengsten']} top-hengsten, "
                   f"{totaal['nakomelingen']} nakomelingen (geslacht niet in de bron), {totaal['moeders']} moeders, "
                   f"{totaal['moedersvaders']} moedersvaders.")


KLEIN = {"de", "van", "het", "du", "des", "la", "le", "vd", "vh", "v", "ter", "ten", "den", "der", "vom", "von", "of", "the", "et", "d"}

def alias_uit(n):
    """'Elvaro (ex Excalibur des Terdrix)' -> ('Elvaro', ['Excalibur des Terdrix'])."""
    if not n: return n, []
    var = [x.strip(" =") for x in re.findall(r"\((?:ex\s+|=\s*)?([^()]*)\)?", n, re.I) if x.strip(" =")]
    kaal = re.sub(r"\s*\(.*$", "", n).strip()
    var = [re.sub(r"^(ex\s+|=\s*)", "", v, flags=re.I) for v in var]
    return (kaal or n), [v for v in var if len(v) > 2 and not re.fullmatch(r"[\d.\s]+", v)]

def naam_schoon(n):
    """'DIAMANT DE SEMILLY 91446545F' -> 'Diamant de Semilly'; registratienummers achteraan en 'A - ' vooraan weg."""
    if not n: return n
    n = alias_uit(n)[0]
    n = re.sub(r"^\s*[A-Z]\s+-\s+", "", n.strip())
    n = re.sub(r"^\s*by\s+", "", n, flags=re.I)
    while True:
        m = re.search(r"\s+(\S+)$", n)
        if not m: break
        t = m.group(1)
        if re.fullmatch(r"Z\d{4,}", t): n = n[:m.start()] + " Z"; break         # Zangersheide-nummer -> 'Z'
        if (sum(ch.isdigit() for ch in t) >= 4) or re.fullmatch(r"\d{2}\.\d{3,5}", t) or re.fullmatch(r"[A-Z]\d{4,}", t):
            n = n[:m.start()]
        else: break
    if n.isupper() or n.istitle() or re.search(r"\b[A-Z][a-z]+'[A-Z]\b", n):
        woorden = n.lower().split()
        n = " ".join(w if (i and w in KLEIN) else (w[:1].upper() + w[1:]) for i, w in enumerate(woorden))
        n = re.sub(r"'([A-Z])\b", lambda m: "'" + m.group(1).lower(), n)          # Don'T -> Don't, V'T -> v't
        n = re.sub(r"\b(D|L)'([a-z])", lambda m: m.group(1).lower() + "'" + m.group(2).upper(), n)  # D'emma -> d'Emma
        n = re.sub(r"\b(Vdl|Jw|Jm|Vr|Ask|Z|Bs|Vg|Dk|St)\b", lambda m: m.group(1).upper() if len(m.group(1)) <= 3 else m.group(1), n)
        n = re.sub(r"\bV't\b", "v't", n)
        n = re.sub(r"\bV/(d|de|h|het)\b", lambda m: "v/" + m.group(1), n)
        n = n[:1].upper() + n[1:]
    n = re.sub(r"\b(\w+) Z Z$", r"\1 Z", n)
    return n.strip()

# ---------- BWP: goedgekeurde hengsten ----------

from html.parser import HTMLParser

class Tabel(HTMLParser):
    """Leest alle tabelrijen (tekst per cel) en de link naar de volgende pagina."""
    def __init__(self):
        super().__init__(); self.rijen, self.rij, self.cel, self.in_cel, self.volgende, self.links = [], None, "", False, None, []
    def handle_starttag(self, tag, a):
        a = dict(a)
        if tag == "tr": self.rij = []; self.links = []
        elif tag in ("td", "th"): self.in_cel, self.cel = True, ""
        elif tag == "a":
            if self.in_cel and a.get("href"): self.links.append(a["href"])
            if a.get("rel") == "next" or "next" in (a.get("title", "") + a.get("class", "")).lower(): self.volgende = a.get("href")
    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.rij is not None:
            self.rij.append(re.sub(r"\s+", " ", self.cel).strip()); self.in_cel = False
        elif tag == "tr" and self.rij:
            self.rijen.append((self.rij, list(self.links))); self.rij = None
    def handle_data(self, d):
        if self.in_cel: self.cel += d

def bwp(nw, rapport):
    basis = "https://www.belgian-warmblood.com/nl/hengsten"
    if not ROBOTS.mag(basis): rapport.append("- BWP: niet toegestaan door robots.txt."); return
    rijen, url, kop, gezien = [], basis, None, set()
    for _ in range(30):                                   # paginering volgen, met de wachttijd tussen pagina's
        if url in gezien: break
        gezien.add(url); ROBOTS.wacht(url)
        code, body = haal(url, accept="text/html")
        if code != 200: rapport.append(f"- BWP: HTTP {code} op {url}."); break
        t = Tabel(); t.feed(body.decode("utf-8", "ignore"))
        nieuw = 0
        for cellen, links in t.rijen:
            if any(c.lower() == "naam" for c in cellen): kop = [c.lower() for c in cellen]; continue
            if kop and len(cellen) == len(kop):
                d = dict(zip(kop, cellen)); d["_link"] = next((l for l in links if "/hengst/" in l or "/node/" in l), None)
                if d.get("naam") and d["naam"] not in {r["naam"] for r in rijen}: rijen.append(d); nieuw += 1
        if not t.volgende or not nieuw: break
        url = urllib.parse.urljoin(url, t.volgende)
    if not rijen:
        rapport.append("- BWP: geen hengsten gelezen (tabelopbouw herkend? " + str(kop) + ")."); return
    vz, toegevoegd, aangevuld = nw.vz, 0, 0
    for d in rijen:
        j = re.search(r"(\d{4})", d.get("geboortedatum", "")); jaar = int(j.group(1)) if j else None
        sb = {"v": d.get("vader"), "m": d.get("moeder"), "mv": d.get("vader van de moeder")}
        sb = {k: naam_schoon(v) for k, v in sb.items() if v}
        naam = naam_schoon(d["naam"])
        link = urllib.parse.urljoin(basis, d["_link"]) if d.get("_link") else basis
        bron = {"naam": f"BWP, goedgekeurde hengsten: {naam}", "url": link, "datum": VANDAAG}
        pred = (d.get("type") or "").strip()
        pid = vz.zoek(naam, jaar)
        if pid:
            if vz.voeg_toe(pid, bron, sb, {"geboortejaar": jaar, "stamboek": "BWP"}): aangevuld += 1
            continue
        if nw.voeg(naam, jaar, "hengst", sb, {"stamboek": "BWP", "predicaat": ("BWP " + pred.title()) if pred else None},
                   bron, "bronnen (BWP hengstenlijst)"): toegevoegd += 1
        for k, g in (("v", "hengst"), ("mv", "hengst"), ("m", "merrie")):
            if sb.get(k) and nw.voeg(sb[k], None, g, {"v": sb.get("mv")} if k == "m" else None, None, bron, "bronnen (BWP hengstenlijst)"):
                toegevoegd += 1
    rapport.append(f"- BWP goedgekeurde hengsten: {len(rijen)} hengsten gelezen ({len(gezien)} pagina's); {aangevuld} bestaande paarden aangevuld, "
                   f"{toegevoegd} nieuwe paarden (hengsten en hun ouders).")


# ---------- BWP: keuringscatalogi (enkel paardengegevens) ----------

UELN_RE = re.compile(r"^\d{3}[0-9A-Z]{3}[0-9A-Z]{9}$")
STB = {"BWP", "SBS", "Z", "ZANG", "KWPN", "HOL", "HANN", "OS", "OLD", "WSF", "WESTF", "SF", "SWB", "DWB", "RHL", "ISH",
       "AES", "BRP", "CDE", "AWO", "TRAK", "XX", "PSA", "DWS", "SBH", "MEC", "BAD", "SWE", "WPN", "RPS", "SI", "VB"}
GESLACHT_CAT = {"merrie": "merrie", "hengst": "hengst", "merrieveulen": "merrie", "hengstveulen": "hengst"}

def cat_naam(tokens):
    """Naam = woorden tot het eerste nummer, UELN of stamboek; '(R.O.)' en labels vallen weg."""
    uit = []
    for t in tokens:
        if sum(ch.isdigit() for ch in t) >= 4 or t.upper() in STB or t.startswith("("): break
        uit.append(t)
    return naam_schoon(" ".join(uit)) if uit else None

def cat_lees(tekst):
    """Paardblokken uit een BWP-catalogus. Fokker, eigenaar, adres, telefoon en chipnummer worden niet gelezen."""
    regels = [r.strip() for r in tekst.splitlines() if r.strip()]
    paarden, i = [], 0
    kop = re.compile(r"^(\d{1,4})\s+(.+?)\s+(\d{2}-\d{2}-\d{4})\s+(Merrie|Hengst|Ruin|Merrieveulen|Hengstveulen)\b", re.I)
    while i < len(regels):
        m = kop.match(regels[i])
        if not m: i += 1; continue
        tokens = m.group(2).split()
        p = {"naam": cat_naam(tokens), "jaar": int(m.group(3)[-4:]), "geslacht": GESLACHT_CAT.get(m.group(4).lower()),
             "ueln": next((t for t in tokens if UELN_RE.match(t)), None),
             "stamboek": next((t.upper() for t in tokens if t.upper() in STB), None)}
        lijnen, j = [], i + 1
        while j < len(regels) and len(lijnen) < 6 and not kop.match(regels[j]) and j - i < 25:
            mm = re.match(r"^([VM])\s*:\s*(.+)$", regels[j])
            if mm: lijnen.append((mm.group(1), mm.group(2).split()))
            j += 1
        if [x[0] for x in lijnen] == ["V", "V", "M", "M", "V", "M"]:
            namen = [cat_naam(t) for _, t in lijnen]
            p["stamboom"] = dict(zip(["v", "vv", "vm", "m", "mv", "mm"], namen))
            p["ouder_ueln"] = {k: next((t for t in tk if UELN_RE.match(t)), None) for k, (_, tk) in zip(["v", "vv", "vm", "m", "mv", "mm"], lijnen)}
        if p["naam"] and p["geslacht"]: paarden.append(p)
        i = j
    return paarden

def bwp_catalogi(nw, rapport, max_paginas=80, max_pdf=60):
    import subprocess, tempfile
    basis = "https://www.belgian-warmblood.com"
    locs = []
    for n in range(1, 13):
        url = f"{basis}/sitemap.xml?page={n}"
        if not ROBOTS.mag(url): break
        ROBOTS.wacht(url)
        code, body = haal(url, accept="application/xml", poging=1)
        if code != 200: break
        nieuw = re.findall(r"<loc>([^<]+)</loc>", body.decode("utf-8", "ignore"))
        if not nieuw: break
        locs += nieuw
    pdfs = {l for l in locs if re.search(r"atalog.*\.pdf$", l, re.I)}
    paginas = [l for l in locs if re.search(r"catalog|cataloog|fokkerijdag|keuring|prijskamp|kampioenschap|veulen|merrie|evenement|activiteit", l, re.I)
               and not l.lower().endswith(".pdf")]
    bekeken = 0
    for url in paginas[:max_paginas]:
        if not ROBOTS.mag(url): continue
        ROBOTS.wacht(url); bekeken += 1
        code, body = haal(url, accept="text/html", poging=1)
        if code == 200:
            for h in re.findall(r'href="([^"]+?\.pdf)"', body.decode("utf-8", "ignore"), re.I):
                if re.search(r"atalog", h, re.I): pdfs.add(urllib.parse.urljoin(url, h))
    pdfs = sorted(pdfs, reverse=True)[:max_pdf]     # nieuwste mappen (jaar-maand) eerst
    totaal = collections.Counter(); voorbeeld = ""
    for url in pdfs:
        ROBOTS.wacht(url)
        code, body = haal(url, accept="application/pdf", poging=1)
        if code != 200 or body[:4] != b"%PDF": continue
        with tempfile.NamedTemporaryFile(suffix=".pdf") as f:
            f.write(body); f.flush()
            tekst = subprocess.run(["pdftotext", f.name, "-"], capture_output=True, text=True).stdout
        paarden = cat_lees(tekst); totaal["pdf"] += 1; totaal["gelezen"] += len(paarden)
        if not paarden and not voorbeeld: voorbeeld = url + "\n" + re.sub(r"(?im)^.*(fokker|eig|eigenaar|tel|gsm|@|straat|chip).*$", "[weggelaten]", tekst[:1200])
        naam_cat = urllib.parse.unquote(url.rsplit("/", 1)[-1]).rsplit(".", 1)[0]
        bron = {"naam": f"BWP, catalogus {naam_cat}", "url": url, "datum": VANDAAG}
        for p in paarden:
            sb = {k: v for k, v in (p.get("stamboom") or {}).items() if v}
            ou = p.get("ouder_ueln") or {}
            bestaand = nw.vz.zoek(p["naam"], p["jaar"])
            if bestaand:
                if nw.vz.voeg_toe(bestaand, bron, {k: sb.get(k) for k in ("v", "m", "mv")}, {"ueln": p.get("ueln"), "stamboek": p.get("stamboek")}): totaal["aangevuld"] += 1
            elif nw.voeg(p["naam"], p["jaar"], p["geslacht"], sb, {"ueln": p.get("ueln"), "stamboek": p.get("stamboek")}, bron, "bronnen (BWP catalogus)"):
                totaal["nieuw"] += 1
            for k, g, sbo in (("v", "hengst", {"v": sb.get("vv"), "m": sb.get("vm")}), ("m", "merrie", {"v": sb.get("mv"), "m": sb.get("mm")}),
                              ("vv", "hengst", {}), ("vm", "merrie", {}), ("mv", "hengst", {}), ("mm", "merrie", {})):
                if sb.get(k) and nw.voeg(sb[k], None, g, sbo, {"ueln": ou.get(k)}, bron, "bronnen (BWP catalogus)"): totaal["ouders"] += 1
    rapport.append(f"- BWP-catalogi: {len(locs)} adressen in de sitemap, {bekeken} pagina's bekeken, {totaal['pdf']} catalogi gelezen, "
                   f"{totaal['gelezen']} paarden herkend; {totaal['nieuw']} nieuwe paarden, {totaal['ouders']} nieuwe ouders/grootouders, "
                   f"{totaal['aangevuld']} bestaande aangevuld. Fokkers, eigenaars, adressen, telefoon- en chipnummers worden niet gelezen.")
    if voorbeeld: rapport.append("  Catalogus zonder herkende paarden (begin, persoonsgegevens weggelaten):\n\n```\n" + voorbeeld + "\n```")


def main():
    pad, uit = sys.argv[1], sys.argv[2]
    vz = Verzameling(json.load(open(pad, encoding="utf-8")))
    nw = Nieuw(vz)
    rapport = [f"# Nieuwe paarden uit open en publieke bronnen, {VANDAAG}", "", f"{len(vz.paarden)} paarden stonden al in De Fokwijzer.", ""]
    for naam, stap in (("BWP", bwp), ("BWP-catalogi", bwp_catalogi), ("Wikidata", wikidata), ("WBFSH", wbfsh)):
        try: stap(nw, rapport)
        except Exception as e: rapport.append(f"- {naam}: fout {type(e).__name__}: {e}")
    for r in nw.rec.values():
        if not r["stamboom"]: del r["stamboom"]
        if not r.get("geslacht"): r["opmerking"] = "Geslacht niet vermeld in de bron."
    os.makedirs(uit, exist_ok=True)
    if vz.aanvul:
        json.dump({"formaat": "fokwijzer-export", "modus": "aanvullen", "datum": VANDAAG, "collecties": {"paarden": vz.aanvul}},
                  open(f"{uit}/{VANDAAG}-bwp-aanvullen.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        rapport.append(f"- BWP-aanvullingen voor bestaande paarden: {len(vz.aanvul)} (apart bestand). Afwijkingen niet overgenomen: {len(vz.conflicten)}.")
        rapport += [f"  - {n}: {k} = {h} (De Fokwijzer) / {v} (BWP)" for n, k, h, v, b in vz.conflicten[:40]]
    exp = {"formaat": "fokwijzer-export", "datum": VANDAAG, "collecties": {"paarden": nw.rec}}
    json.dump(exp, open(f"{uit}/{VANDAAG}-nieuwe-paarden.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    c = collections.Counter(r.get("geslacht", "onbekend") for r in nw.rec.values())
    rapport += ["", f"**Totaal nieuw: {len(nw.rec)} paarden** ({c['hengst']} hengsten, {c['merrie']} merries, {c['onbekend']} geslacht onbekend). "
                f"{sum(1 for r in nw.rec.values() if r.get('stamboom'))} met (een deel van) de stamboom, "
                f"{sum(1 for r in nw.rec.values() if r.get('fei_id'))} met FEI-ID. Alle records: record_status te_controleren.", "",
                "## Steekproef", ""]
    for rid, r in list(nw.rec.items())[:: max(1, len(nw.rec) // 25)][:25]:
        rapport.append(f"- {r['naam']} ({r.get('geboortejaar', '?')}, {r.get('geslacht', '?')}): {json.dumps(r.get('stamboom', {}), ensure_ascii=False)} [{r['bronnen'][0]['naam']}]")
    open(f"{uit}/{VANDAAG}-nieuwe-paarden-rapport.md", "w", encoding="utf-8").write("\n".join(rapport) + "\n")
    print("\n".join(rapport))

if __name__ == "__main__":
    main()
