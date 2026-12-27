"use strict";
// Beheer-dashboard op /beheer: bezoekers, database, gebruikers en ontwikkeling (GitHub) op één pagina.
// Alleen voor beheerders: de pagina, haar script en haar gegevens worden pas gegeven na controle van de sessie.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const store = require("./store");
const auth = require("./auth");
const stats = require("./stats");
const mailoverzicht = require("./mailoverzicht");

const { db } = store;
const DIR = path.join(__dirname, "beheer");
const GITHUB_REPO = process.env.GITHUB_REPO || "TimmyDiricx1986/DeFokwijzer";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const METRICOOL_URL = process.env.METRICOOL_URL || "https://app.metricool.com/";

// ---------------------------------------------------------------- bestanden (één keer inlezen, met versie tegen oude caches)
const bestand = (n) => fs.readFileSync(path.join(DIR, n), "utf8");
const versie = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 10);
const JS = bestand("beheer.js"), CSS = bestand("beheer.css"), MAILS_JS = bestand("mails.js");
const HTML = bestand("beheer.html").replace("{{js}}", versie(JS)).replace("{{css}}", versie(CSS)).replace("{{metricool}}", METRICOOL_URL.replace(/[^\w:/.?=&-]/g, ""));

const melding = (titel, tekst) => `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titel} · De Fokwijzer</title><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/app.css"></head><body><main style="max-width:560px;margin:15vh auto;padding:0 20px"><h1>${titel}</h1><p>${tekst}</p><p><a href="/">Naar De Fokwijzer</a></p></main></body></html>`;

function priveHeaders(res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
}

// ---------------------------------------------------------------- cijfers uit de database
const dag = (n) => new Date(Date.now() - n * 864e5).toISOString();
function maandag(iso) {
  const x = new Date(iso.slice(0, 10) + "T00:00:00Z");
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}
function weken(n) {
  const deze = maandag(new Date().toISOString());
  const uit = [];
  for (let i = n - 1; i >= 0; i--) { const x = new Date(deze + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() - 7 * i); uit.push(x.toISOString().slice(0, 10)); }
  return uit;
}
function perWeek(datums, n) {
  const w = weken(n), tel = Object.fromEntries(w.map((k) => [k, 0]));
  for (const d of datums) { const k = maandag(d); if (k in tel) tel[k] += 1; }
  return w.map((k) => ({ week: k, n: tel[k] }));
}

const q = {
  paarden: db.prepare(`SELECT COUNT(*) AS totaal,
      SUM(json_extract(data, '$.geslacht') = 'hengst') AS hengsten,
      SUM(json_extract(data, '$.geslacht') = 'merrie') AS merries
    FROM docs WHERE coll = 'paarden'`),
  paardStatus: db.prepare(`SELECT COALESCE(json_extract(data, '$.record_status'), 'onbekend') AS status, COUNT(*) AS n
    FROM docs WHERE coll = 'paarden' GROUP BY 1 ORDER BY n DESC`),
  aangemaakt: db.prepare("SELECT ts FROM audit WHERE coll = ? AND action = 'aangemaakt' AND ts >= ?"),
  bijgewerkt: db.prepare("SELECT COUNT(*) AS n FROM audit WHERE coll = 'paarden' AND action = 'bijgewerkt' AND ts >= ?"),
  aanvraagStatus: db.prepare(`SELECT COALESCE(json_extract(data, '$.status'), 'onbekend') AS status, COUNT(*) AS n
    FROM docs WHERE coll = 'aanvragen' GROUP BY 1 ORDER BY n DESC`),
  telColl: db.prepare("SELECT COUNT(*) AS n FROM docs WHERE coll = ?"),
  rollen: db.prepare("SELECT role, COUNT(*) AS n FROM users GROUP BY role"),
  gebruikers: db.prepare(`SELECT COUNT(*) AS totaal,
      SUM(created_at >= @sinds) AS nieuw,
      SUM(last_login >= @sinds) AS actief,
      SUM(partner = 1) AS partners
    FROM users`),
  gebruikerDatums: db.prepare("SELECT created_at FROM users WHERE created_at >= ?"),
};

function database() {
  const p = q.paarden.get();
  const sinds = dag(7 * 12);
  const nieuw = q.aangemaakt.all("paarden", sinds).map((r) => r.ts);
  const tussen = (van, tot) => nieuw.filter((t) => t > dag(van) && t <= dag(tot)).length;
  return {
    paarden: p.totaal || 0,
    hengsten: p.hengsten || 0,
    merries: p.merries || 0,
    perStatus: q.paardStatus.all(),
    nieuw_7d: tussen(7, 0),
    nieuw_vorige_7d: tussen(14, 7),
    bijgewerkt_30d: q.bijgewerkt.get(dag(30)).n,
    nieuwPerWeek: perWeek(nieuw, 12),
    aanvragen: q.aanvraagStatus.all(),
    partners: q.telColl.get("partners").n,
    fokkers: q.telColl.get("fokkers").n,
  };
}

function gebruikers() {
  const sinds = dag(30);
  const g = q.gebruikers.get({ sinds });
  return {
    totaal: g.totaal || 0,
    nieuw_30d: g.nieuw || 0,
    actief_30d: g.actief || 0,
    partners: g.partners || 0,
    perRol: q.rollen.all(),
    nieuwPerWeek: perWeek(q.gebruikerDatums.all(dag(7 * 12)).map((r) => r.created_at), 12),
  };
}

// ---------------------------------------------------------------- GitHub (openbare repository, 10 minuten bewaard)
let ghCache = { at: 0, data: null };
async function gh(pad) {
  const headers = { accept: "application/vnd.github+json", "user-agent": "de-fokwijzer-beheer" };
  if (GITHUB_TOKEN) headers.authorization = `Bearer ${GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${pad}`, { headers, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`GitHub antwoordde ${r.status}${r.status === 403 ? " (te veel verzoeken; zet eventueel GITHUB_TOKEN)" : ""}`);
  return r.json();
}
async function github() {
  if (ghCache.data && Date.now() - ghCache.at < 10 * 60e3) return ghCache.data;
  try {
    const [prs, commits] = await Promise.all([
      gh("/pulls?state=all&sort=created&direction=desc&per_page=100"),
      gh(`/commits?per_page=100&since=${encodeURIComponent(dag(14))}`),
    ]);
    const samengevoegd = prs.filter((p) => p.merged_at).map((p) => p.merged_at);
    const tussen = (lijst, van, tot) => lijst.filter((t) => t > dag(van) && t <= dag(tot)).length;
    const cDatums = commits.map((c) => c.commit && c.commit.author && c.commit.author.date).filter(Boolean);
    const data = {
      repo: GITHUB_REPO,
      live_7d: tussen(samengevoegd, 7, 0),
      live_vorige_7d: tussen(samengevoegd, 14, 7),
      commits_7d: tussen(cDatums, 7, 0),
      open_prs: prs.filter((p) => p.state === "open").length,
      laatsteCommit: cDatums[0] || null,
      livePerWeek: perWeek(samengevoegd, 8),
      laatste: prs.slice(0, 8).map((p) => ({ nummer: p.number, titel: p.title, status: p.merged_at ? "live" : p.state === "open" ? "open" : "gesloten", gemaakt: p.created_at, url: p.html_url })),
    };
    ghCache = { at: Date.now(), data };
    return data;
  } catch (e) {
    return ghCache.data ? Object.assign({}, ghCache.data, { waarschuwing: "Oudere cijfers: " + e.message }) : { repo: GITHUB_REPO, fout: e.message };
  }
}

async function overzicht() {
  const naam = (id) => { const d = store.getDoc("paarden", id); return d && d.data && d.data.naam; };
  return {
    bijgewerkt: new Date().toISOString(),
    bezoekers: stats.report(30, naam),
    database: database(),
    gebruikers: gebruikers(),
    github: await github(),
    metricool: METRICOOL_URL,
  };
}

// ---------------------------------------------------------------- routes
function routes(app) {
  const isBeheerder = (req) => req.actor && req.actor.level >= auth.LEVEL.beheerder;

  app.get("/api/beheer/overzicht", auth.need("beheerder"), async (req, res, next) => {
    try { res.json(await overzicht()); } catch (e) { next(e); }
  });

  app.get(["/beheer", "/beheer/"], auth.identify, (req, res) => {
    priveHeaders(res);
    if (isBeheerder(req)) return res.type("html").send(HTML);
    if (!req.actor || !req.actor.level) return res.status(401).type("html").send(melding("Beheer", "Log eerst in op De Fokwijzer met een beheerdersaccount en open deze pagina dan opnieuw."));
    return res.status(403).type("html").send(melding("Beheer", "Deze pagina is enkel voor beheerders."));
  });
  // Overzicht van alle mails, opgebouwd uit de echte sjablonen (altijd actueel).
  app.get(["/beheer/mails", "/beheer/mails/"], auth.identify, (req, res) => {
    priveHeaders(res);
    if (isBeheerder(req)) return res.type("html").send(mailoverzicht.pagina(req.actor.name, { js: versie(MAILS_JS), css: versie(CSS) }));
    if (!req.actor || !req.actor.level) return res.status(401).type("html").send(melding("Mails", "Log eerst in op De Fokwijzer met een beheerdersaccount en open deze pagina dan opnieuw."));
    return res.status(403).type("html").send(melding("Mails", "Deze pagina is enkel voor beheerders."));
  });
  app.get("/beheer/mails.js", auth.identify, (req, res) => {
    priveHeaders(res);
    if (!isBeheerder(req)) return res.status(404).end();
    res.type("application/javascript").send(MAILS_JS);
  });
  app.get("/beheer/beheer.js", auth.identify, (req, res) => {
    priveHeaders(res);
    if (!isBeheerder(req)) return res.status(404).end();
    res.type("application/javascript").send(JS);
  });
  app.get("/beheer/beheer.css", auth.identify, (req, res) => {
    priveHeaders(res);
    if (!isBeheerder(req)) return res.status(404).end();
    res.type("text/css").send(CSS);
  });
}

module.exports = { routes, overzicht };
