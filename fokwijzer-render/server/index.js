"use strict";
// De Fokwijzer: webserver met API, rechten en beveiliging.
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const { rateLimit } = require("express-rate-limit");
const store = require("./store");
const auth = require("./auth");
const ai = require("./ai");
const aanvragen = require("./aanvragen");
const aanvraagmail = require("./aanvraagmail");
const mail = require("./mail");
const accountmail = require("./accountmail");
const mailoverzicht = require("./mailoverzicht");
const { CONTACT } = require("./mailsjabloon");

const PORT = parseInt(process.env.PORT || "8080", 10);
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
const PROD = process.env.NODE_ENV === "production";
const { LEVEL } = auth;

if (PROD && !PUBLIC_URL) {
  console.error("Zet PUBLIC_URL (bv. https://fokwijzer.be) in productie.");
  process.exit(1);
}

const { isColl, rule, ID_RE, validDoc, readerRequest } = require("./validate");

// ---------------------------------------------------------------- live updates (SSE)
const clients = new Set();
function broadcast(coll, id) {
  const msg = `event: change\ndata: ${JSON.stringify({ coll, id })}\n\n`;
  for (const c of clients) {
    if (coll === "mijnstal") { if (c.level >= LEVEL.beheerder || (c.userId != null && String(c.userId) === String(id))) c.res.write(msg); continue; }
    if (c.level >= (rule(coll, id, "read") ?? 99)) c.res.write(msg);
  }
}

// ---------------------------------------------------------------- app
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY ? parseInt(process.env.TRUST_PROXY, 10) || process.env.TRUST_PROXY : false);

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'"],
      "style-src": ["'self'"],
      "style-src-attr": ["'unsafe-inline'"],
      "img-src": ["'self'", "data:"],
      "font-src": ["'self'"],
      "connect-src": ["'self'"],
      "worker-src": ["'self'"],
      "manifest-src": ["'self'"],
      "object-src": ["'none'"],
      "base-uri": ["'none'"],
      "form-action": ["'self'"],
      "frame-ancestors": ["'none'"],
      ...(PROD ? { "upgrade-insecure-requests": [] } : {}),
    },
  },
  strictTransportSecurity: PROD ? { maxAge: 31536000, includeSubDomains: true } : false,
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  crossOriginEmbedderPolicy: false,
}));
app.use((req, res, next) => {
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()");
  next();
});
app.use(compression({ filter: (req, res) => req.path !== "/api/stream" && compression.filter(req, res) }));

// Algemene limiet op API-gebruik per IP.
const authLimiter = (limit) => rateLimit({ windowMs: 15 * 60e3, limit, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel pogingen. Probeer het later opnieuw." } });
const loginLimit = authLimiter(20), registerLimit = authLimiter(10), passwordLimit = authLimiter(10);
const writeLimit = rateLimit({ windowMs: 60e3, limit: 120, skip: (req) => !!(req.actor && (req.actor.service || req.actor.level >= 3)), standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel wijzigingen per minuut." } });

app.use("/api/", express.json({ limit: "4mb" }));
app.use("/api/", auth.identify);
// Algemene limiet op API-gebruik per IP (beheerders en automatisering uitgezonderd, bv. voor een import).
app.use("/api/", rateLimit({ windowMs: 60e3, limit: 300, skip: (req) => !!(req.actor.service || req.actor.level >= 3), standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel verzoeken. Wacht even." } }));

// CSRF-bescherming: elke wijziging moet de eigen header dragen en van de eigen site komen.
app.use("/api/", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || req.actor.service) return next();
  if (req.get("x-fokwijzer") !== "1") return res.status(403).json({ fout: "Ongeldig verzoek." });
  // De aanvraag moet van de eigen site komen: het ingestelde adres (PUBLIC_URL) of het adres waarop de site nu draait.
  const origin = req.get("origin");
  if (origin && origin !== "null") {
    const allowed = new Set([`${req.protocol}://${req.get("host")}`]);
    if (PUBLIC_URL) allowed.add(PUBLIC_URL);
    if (!allowed.has(origin)) return res.status(403).json({ fout: "Ongeldige herkomst." });
  } else if (origin === "null") return res.status(403).json({ fout: "Ongeldige herkomst." });
  next();
});
app.use("/api/", (req, res, next) => { res.setHeader("Cache-Control", "no-store"); next(); });

const actorJson = (a) => (a.userId ? { id: a.userId, naam: a.name, email: a.email, rol: a.role, aanvraag: a.aanvraag || null, partner: !!a.partner } : a.service ? { naam: "automatisering", rol: "beheerder" } : null);

// ---------------------------------------------------------------- accounts
app.get("/api/me", (req, res) => {
  res.json({
    gebruiker: actorJson(req.actor),
    registratie: process.env.REGISTRATION !== "closed",
    ai: ai.enabled(),
    taken: { verwerking: HOOKS.has("verwerking"), veilingmeester: HOOKS.has("veilingmeester") },
    ...(req.actor && req.actor.level >= 3 ? { opslag: store.opslagInfo() } : {}),
  });
});
app.post("/api/auth/register", registerLimit, async (req, res) => {
  if (process.env.REGISTRATION === "closed") return res.status(403).json({ fout: "Registreren is gesloten. Vraag een beheerder om een account." });
  const r = await auth.register(req.body || {});
  if (r.fout) return res.status(400).json(r);
  auth.startSession(res, r.id);
  res.json({ ok: true });
  accountmail.stuurWelkom(r.id).catch((e) => console.error("[welkomstmail]", e.message));
});
// Wachtwoord vergeten: altijd hetzelfde antwoord, en pas daarna het werk. Zo verraadt niets of een adres een account heeft.
const vergetenLimit = rateLimit({ windowMs: 60 * 60e3, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel pogingen. Probeer het later opnieuw." } });
app.post("/api/auth/wachtwoord-vergeten", vergetenLimit, (req, res) => {
  if (!mail.ingesteld()) return res.status(501).json({ fout: "Een nieuw wachtwoord vragen lukt nu niet. Mail naar " + CONTACT + "." });
  res.json({ ok: true });
  const { email } = req.body || {}, ip = req.ip;
  setImmediate(() => accountmail.vraagWachtwoord(email, ip).catch((e) => console.error("[wachtwoordmail]", e.message)));
});
app.post("/api/auth/login", loginLimit, async (req, res) => {
  const b = req.body || {};
  const r = await auth.login(b.email, b.password, req.ip);
  if (r.fout) return res.status(401).json(r);
  auth.startSession(res, r.id);
  res.json({ ok: true });
});
app.post("/api/auth/logout", (req, res) => { auth.logout(req, res); res.json({ ok: true }); });
app.post("/api/auth/password", passwordLimit, auth.need("gebruiker"), async (req, res) => {
  const b = req.body || {};
  const r = await auth.changePassword(req.actor.userId, b.oud, b.nieuw);
  if (r.fout) return res.status(400).json(r);
  auth.startSession(res, req.actor.userId);
  res.json({ ok: true });
});
app.post("/api/auth/word-paardenbeheerder", writeLimit, auth.need("gebruiker"), (req, res) => {
  if (req.actor.service) return res.status(403).json({ fout: "Niet via automatisering." });
  const r = auth.becomeHorseManager(req.actor);
  if (r.fout) return res.status(400).json(r);
  auth.startSession(res, r.id);
  res.json({ ok: true });
});
app.post("/api/auth/partner", writeLimit, auth.need("gebruiker"), (req, res) => {
  if (req.actor.service) return res.status(403).json({ fout: "Niet via automatisering." });
  const r = auth.setPartnerFlag(req.actor, req.actor.userId, (req.body || {}).aan !== false);
  if (r.fout) return res.status(400).json(r);
  auth.startSession(res, req.actor.userId);
  res.json({ ok: true });
});
app.get("/api/users", auth.need("beheerder"), (req, res) => res.json(auth.listUsers()));
app.patch("/api/users/:id", auth.need("beheerder"), (req, res) => {
  if (req.actor.service) return res.status(403).json({ fout: "Niet via automatisering." });
  const b = req.body || {};
  const r = typeof b.partner === "boolean" && b.rol === undefined ? auth.setPartnerFlag(req.actor, parseInt(req.params.id, 10), b.partner) : auth.setRole(req.actor, parseInt(req.params.id, 10), b.rol);
  res.status(r.fout ? 400 : 200).json(r);
});
app.delete("/api/users/:id/aanvraag", auth.need("beheerder"), (req, res) => {
  const r = auth.rejectRequest(req.actor, parseInt(req.params.id, 10));
  res.status(r.fout ? 400 : 200).json(r);
});
app.delete("/api/users/:id", auth.need("beheerder"), (req, res) => {
  if (req.actor.service) return res.status(403).json({ fout: "Niet via automatisering." });
  const r = auth.deleteUser(req.actor, parseInt(req.params.id, 10));
  res.status(r.fout ? 400 : 200).json(r);
});

// ---------------------------------------------------------------- paarden aanvragen (pakket)
// Een aanvraag bevat 1 tot AANVRAAG_MAX_PAARDEN paarden; gebruikers mogen AANVRAAG_PER_DAG aanvragen per dag doen.
app.get("/api/aanvraag/limiet", auth.need("gebruiker"), (req, res) => {
  res.json(Object.assign(aanvragen.limiet(req.actor), { mail: mail.ingesteld() }));
});
app.post("/api/aanvraag", writeLimit, auth.need("gebruiker"), (req, res) => {
  const r = aanvragen.schoonPaarden((req.body || {}).paarden);
  if (r.fout) return res.status(400).json(r);
  const vol = aanvragen.daglimietFout(req.actor);
  if (vol) return res.status(429).json(vol);
  const docs = aanvragen.maakPakket(req.actor, r.paarden);
  for (const d of docs) {
    const err = validDoc("aanvragen", d.data) || (d.bijlage && validDoc("bijlagen", d.bijlage));
    if (err) return res.status(400).json({ fout: err });
  }
  for (const d of docs) {
    if (d.bijlage) { store.writeDoc("bijlagen", d.id, d.bijlage, req.actor); broadcast("bijlagen", d.id); }
    store.writeDoc("aanvragen", d.id, d.data, req.actor); broadcast("aanvragen", d.id);
  }
  const l = aanvragen.limiet(req.actor);
  res.json({ ok: true, pakket: docs[0].data.pakket, ids: docs.map((d) => d.id), resterend: l.resterend });
});

// ---------------------------------------------------------------- expertenraad (wachtrij)
// Een aanvraag bevat enkel de twee paarden en de matchgegevens; de paardgegevens neemt de server zelf uit
// de database. Een geplande taak verwerkt de wachtrij één keer per uur en zet het advies in "council".
const COUNCIL_PER_DAG = { 1: 3, 2: 10 };
const COUNCIL_VELDEN = ["naam", "geslacht", "geboortejaar", "stamboek", "stokmaat_cm", "stamboom", "hoogste_niveau_cm", "niveau_label", "nakomelingen", "fokwaarden", "wffs", "ocd", "ocd_toelichting", "record_status"];
function councilBrief(h) {
  const o = {};
  for (const k of COUNCIL_VELDEN) if (h[k] != null && h[k] !== "") o[k] = h[k];
  if (h.opmerking) o.opmerking = String(h.opmerking).slice(0, 1500);
  if (!o.wffs) o.wffs = "onbekend";
  return o;
}
const councilId = (s, m) => `${s}__${m}`.replace(/[^A-Za-z0-9_\-.~:@+]/g, "-").slice(0, 200);
app.post("/api/council/aanvraag", writeLimit, auth.need("gebruiker"), (req, res) => {
  const b = req.body || {};
  const sd = typeof b.hengst_id === "string" && store.getDoc("paarden", b.hengst_id);
  const md = typeof b.merrie_id === "string" && store.getDoc("paarden", b.merrie_id);
  if (!sd || !md || !sd.data || !md.data) return res.status(400).json({ fout: "Kies een hengst en een merrie uit De Fokwijzer." });
  const id = councilId(b.hengst_id, b.merrie_id);
  if (!ID_RE.test(id)) return res.status(400).json({ fout: "Deze combinatie kan niet aangevraagd worden." });
  const oud = store.getDoc("councilvragen", id);
  if (oud && oud.data && oud.data.status === "wachtrij") return res.json({ ok: true, id, al: true });
  const max = COUNCIL_PER_DAG[req.actor.level];
  if (max != null && !req.actor.service) {
    const sinds = Date.now() - 864e5;
    const n = store.listDocs("councilvragen").filter((d) => d.data && d.data.aanvrager_id === req.actor.userId && Date.parse(d.data.aangevraagd_op) > sinds).length;
    if (n >= max) return res.status(429).json({ fout: `Je kunt ${max} adviezen per dag aanvragen. Morgen kan het weer.`, code: "daglimiet" });
  }
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : undefined);
  const data = {
    hengst_id: b.hengst_id, merrie_id: b.merrie_id, hengst: sd.data.naam, merrie: md.data.naam,
    status: "wachtrij", aangevraagd_op: new Date().toISOString(), aanvrager_id: req.actor.userId,
    gegevens: { hengst: councilBrief(sd.data), merrie: councilBrief(md.data), matching: obj(b.matching) || {}, markt: obj(b.markt) || {} },
  };
  const err = validDoc("councilvragen", data);
  if (err) return res.status(400).json({ fout: err });
  store.writeDoc("councilvragen", id, data, req.actor); broadcast("councilvragen", id);
  res.json({ ok: true, id });
});

// ---------------------------------------------------------------- verslagen van de dierenarts (merriedossier)
// Een PDF of foto per verslag, enkel zichtbaar voor de eigenaar (id begint met het gebruikers-id) en voor beheerders.
const VERSLAG_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
const VERSLAG_MAX = 2.5 * 1024 * 1024, VERSLAG_PER_GEBRUIKER = 400;
const eigenVerslag = (req, id) => typeof id === "string" && /^[0-9]+-[a-f0-9]{16}$/.test(id) && (req.actor.level >= LEVEL.beheerder || (req.actor.userId != null && id.startsWith(String(req.actor.userId) + "-")));
app.post("/api/verslagen", writeLimit, auth.need("paardenbeheerder"), (req, res) => {
  const b = req.body || {};
  const type = String(b.type || "");
  if (!req.actor.userId) return res.status(403).json({ fout: "Enkel voor een eigen account." });
  if (!VERSLAG_TYPES.has(type)) return res.status(400).json({ fout: "Enkel PDF, JPG, PNG of WebP." });
  const m = /^data:([a-z/]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(b.data || ""));
  if (!m || m[1] !== type) return res.status(400).json({ fout: "Ongeldig bestand." });
  const grootte = Math.floor(m[2].length * 3 / 4);
  if (grootte > VERSLAG_MAX) return res.status(413).json({ fout: "Het bestand is te groot (maximaal 2,5 MB)." });
  if (store.countPrefix("verslagen", String(req.actor.userId) + "-") >= VERSLAG_PER_GEBRUIKER) return res.status(429).json({ fout: "Je hebt het maximum aantal verslagen bereikt." });
  const id = `${req.actor.userId}-${crypto.randomBytes(8).toString("hex")}`;
  const naam = String(b.naam || "verslag").replace(/[\u0000-\u001f<>"\\/]/g, "").slice(0, 120) || "verslag";
  store.writeQuiet("verslagen", id, { naam, type, grootte, data: b.data, merrie_id: String(b.merrie_id || "").slice(0, 160), opgeladen_op: new Date().toISOString() }, req.actor);
  res.json({ ok: true, id, naam, type, grootte });
});
app.get("/api/verslagen/:id", auth.need("paardenbeheerder"), (req, res) => {
  if (!eigenVerslag(req, req.params.id)) return res.status(403).json({ fout: "Je kunt enkel je eigen verslagen openen." });
  const d = store.getDoc("verslagen", req.params.id);
  if (!d) return res.status(404).json({ fout: "Verslag niet gevonden." });
  res.json({ data: d.data });
});
app.delete("/api/verslagen/:id", writeLimit, auth.need("paardenbeheerder"), (req, res) => {
  if (!eigenVerslag(req, req.params.id)) return res.status(403).json({ fout: "Je kunt enkel je eigen verslagen weghalen." });
  res.json({ ok: store.deleteQuiet("verslagen", req.params.id, req.actor) });
});

// ---------------------------------------------------------------- herinneringen per mail
const herinneringen = require("./herinneringen");
const mailLimit = rateLimit({ windowMs: 10 * 60e3, limit: 10, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Even te veel mails aangevraagd. Probeer het straks opnieuw." } });
const eigenAccount = (req, res) => { if (req.actor.userId == null) { res.status(403).json({ fout: "Enkel voor een eigen account." }); return false; } return true; };
const mailAntwoord = (res, r, uid) => res.status(r.fout ? (r.code === "daglimiet" ? 429 : r.code === "niet_ingesteld" ? 501 : 400) : 200).json(Object.assign({}, r, { status: herinneringen.status(uid) }));
app.get("/api/mail/status", auth.need("paardenbeheerder"), (req, res) => { if (eigenAccount(req, res)) res.json(herinneringen.status(req.actor.userId)); });
app.post("/api/mail/instellen", mailLimit, auth.need("paardenbeheerder"), async (req, res) => { if (eigenAccount(req, res)) mailAntwoord(res, await herinneringen.instellen(req.actor.userId, req.body || {}), req.actor.userId); });
app.post("/api/mail/opnieuw", mailLimit, auth.need("paardenbeheerder"), async (req, res) => { if (eigenAccount(req, res)) mailAntwoord(res, await herinneringen.opnieuw(req.actor.userId), req.actor.userId); });
app.post("/api/mail/test", mailLimit, auth.need("paardenbeheerder"), async (req, res) => { if (eigenAccount(req, res)) mailAntwoord(res, await herinneringen.testmail(req.actor.userId), req.actor.userId); });
app.post("/api/mail/stop", auth.need("paardenbeheerder"), (req, res) => { if (eigenAccount(req, res)) mailAntwoord(res, herinneringen.stop(req.actor.userId), req.actor.userId); });
// Handmatig of door een externe planner een ronde starten (service-token of beheerder).
app.post("/api/mail/ronde", auth.need("beheerder"), async (req, res) => res.json(await herinneringen.ronde({ altijd: !!(req.body && req.body.altijd) })));
// Mails over afgehandelde paardaanvragen meteen versturen (zonder de gewone wachttijd).
app.post("/api/mail/aanvragen", auth.need("beheerder"), async (req, res) => res.json(await aanvraagmail.ronde({ direct: true })));
// Bij een niet gevonden paard: de aanvrager per mail vragen welke gegevens hij kan meegeven (knop in de beoordeling).
const gegevensLimit = rateLimit({ windowMs: 10 * 60e3, limit: 60, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Even te veel mails verstuurd. Probeer het straks opnieuw." } });
const GEGEVENS_CODES = { onbekend: 404, al_gevraagd: 409, niet_ingesteld: 501 };
app.post("/api/aanvragen/:id/gegevens-vragen", gegevensLimit, auth.need("beheerder"), async (req, res) => {
  const b = req.body || {};
  const notitie = typeof b.notitie === "string" ? b.notitie.slice(0, aanvraagmail.MAX_NOTITIE) : "";
  try {
    const r = await aanvraagmail.vraagGegevens(req.params.id, req.actor, { notitie, opnieuw: b.opnieuw === true });
    if (r.ok) broadcast("aanvragen", req.params.id);
    res.status(r.fout ? GEGEVENS_CODES[r.code] || 400 : 200).json(r);
  } catch (e) {
    console.error("[aanvraagmail] gegevens", e.message);
    res.status(502).json({ fout: "De mail kon niet verstuurd worden. Probeer het later opnieuw." });
  }
});
// Voorbeeldmail naar jezelf, met verzonnen gegevens (Beheer-pagina en /beheer/mails).
app.post("/api/mail/voorbeeld", mailLimit, auth.need("beheerder"), async (req, res) => {
  if (!eigenAccount(req, res)) return;
  const soort = String((req.body || {}).soort || "");
  const v = mailoverzicht.zoek(soort);
  if (!v) return res.status(400).json({ fout: "Onbekende mail." });
  const m = v.maak(req.actor.name);
  try {
    await mail.verstuur({ to: req.actor.email, replyTo: CONTACT, subject: `[TEST] ${m.titel}`, html: m.html, text: m.text });
    res.json({ ok: true, naar: req.actor.email });
  } catch (e) { res.status(e.code === "niet_ingesteld" ? 501 : 502).json({ fout: e.message }); }
});
const linkLimit = rateLimit({ windowMs: 10 * 60e3, limit: 60, standardHeaders: "draft-7", legacyHeaders: false });
app.get("/mail/ontvangen/:token", linkLimit, (req, res) => { const r = herinneringen.linkPagina(req.params.token); res.status(r.status).type("html").send(r.html); });
app.post("/mail/ontvangen/:token", linkLimit, (req, res) => { const r = herinneringen.bevestig(req.params.token); res.status(r.status).type("html").send(r.html); });

// Nieuw wachtwoord kiezen via de link uit de mail. De code staat in het adres: niet bewaren en niet doorgeven aan andere sites.
const wachtwoordLimit = rateLimit({ windowMs: 15 * 60e3, limit: 30, standardHeaders: "draft-7", legacyHeaders: false });
app.use("/wachtwoord", wachtwoordLimit, (req, res, next) => { res.setHeader("Cache-Control", "no-store"); res.setHeader("Referrer-Policy", "no-referrer"); next(); });
app.get("/wachtwoord/:code", (req, res) => { const r = accountmail.wachtwoordPagina(req.params.code); res.status(r.status).type("html").send(r.html); });
app.post("/wachtwoord/:code", express.urlencoded({ extended: false, limit: "10kb" }), async (req, res) => { const r = await accountmail.wachtwoordBewaren(req.params.code, req.body, req.ip); res.status(r.status).type("html").send(r.html); });

// ---------------------------------------------------------------- documenten
function guard(req, res, op) {
  const { coll } = req.params;
  const id = req.params.id;
  if (!isColl(coll)) { res.status(404).json({ fout: "Onbekende collectie." }); return false; }
  if (id != null && !ID_RE.test(id)) { res.status(400).json({ fout: "Ongeldig id." }); return false; }
  const need = rule(coll, id, op);
  if (typeof need !== "number" || req.actor.level < need) {
    res.status(req.actor.level ? 403 : 401).json({ fout: req.actor.level ? "Je hebt hiervoor niet de juiste rol." : "Log eerst in." });
    return false;
  }
  // Mijn stal: enkel het eigen document (id = eigen gebruikers-id). Een beheerder kan elke stal openen (lezen).
  if (coll === "mijnstal" && !req.actor.service && !(op === "read" && req.actor.level >= LEVEL.beheerder) && (id == null || req.actor.userId == null || String(req.actor.userId) !== String(id))) {
    res.status(403).json({ fout: "Je kunt enkel je eigen stal bekijken en aanpassen." });
    return false;
  }
  // Fokkersprofiel: iedereen leest, enkel de eigenaar schrijft. Een beheerder mag een profiel weghalen.
  if (coll === "fokkers" && op !== "read" && !req.actor.service && !(op === "delete" && req.actor.level >= LEVEL.beheerder) && (id == null || req.actor.userId == null || String(req.actor.userId) !== String(id))) {
    res.status(403).json({ fout: "Je kunt enkel je eigen fokkersprofiel aanpassen." });
    return false;
  }
  return true;
}
const zonderAanvrager = (req, data) => {
  if (!data || data.aanvrager_id == null || req.actor.level >= LEVEL.beheerder || String(data.aanvrager_id) === String(req.actor.userId)) return data;
  const { aanvrager_id, ...rest } = data;
  return rest;
};
// Bezoekers en lezers mogen grote lijsten minder vaak opvragen.
const anonListLimit = rateLimit({ windowMs: 60e3, limit: 40, skip: (req) => req.actor.level >= 2, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel verzoeken. Wacht even." } });
app.get("/api/c/:coll", anonListLimit, (req, res) => {
  if (!guard(req, res, "read")) return;
  const { coll } = req.params;
  if (coll === "systeem") {
    return res.json(store.listDocs(coll).filter((d) => req.actor.level >= rule(coll, d.id, "read")));
  }
  // Wie een paard aanvroeg, is enkel voor de beheerder en voor de aanvrager zelf.
  if (coll === "aanvragen" && req.actor.level < LEVEL.beheerder) return res.json(store.listDocs(coll).map((d) => ({ id: d.id, data: zonderAanvrager(req, d.data) })));
  // Lijst als kant-en-klare JSON met ETag: de browser krijgt 304 als er niets veranderde.
  const { etag, body } = store.listJson(coll);
  res.setHeader("Cache-Control", "private, no-cache");
  res.setHeader("ETag", etag);
  if (req.get("if-none-match") === etag) return res.status(304).end();
  res.type("application/json").send(body);
});
// Een partner mag de eigen contact- en facturatiegegevens lezen.
const ownsPartner = (req, id) => { const p = store.getDoc("partners", id); return !!(p && req.actor.userId && p.data.eigenaar_id === req.actor.userId); };
app.get("/api/c/:coll/:id", (req, res) => {
  if (req.params.coll === "partner_admin" && req.actor.level < LEVEL.beheerder && ID_RE.test(req.params.id) && ownsPartner(req, req.params.id)) {
    const d = store.getDoc("partner_admin", req.params.id);
    return res.json({ id: req.params.id, data: d ? d.data : null });
  }
  if (!guard(req, res, "read")) return;
  const d = store.getDoc(req.params.coll, req.params.id);
  res.json({ id: req.params.id, data: d ? (req.params.coll === "aanvragen" ? zonderAanvrager(req, d.data) : d.data) : null });
});
// Gebruikers (niveau 1) mogen bij een paard alleen de wiki-onderdelen aanpassen.
const WIKI_FIELDS = new Set(["opmerking", "bronnen"]);
function onlyWiki(before, after) {
  const keys = new Set(Object.keys(before || {}).concat(Object.keys(after || {})));
  for (const k of keys) if (!WIKI_FIELDS.has(k) && JSON.stringify((before || {})[k]) !== JSON.stringify((after || {})[k])) return false;
  return true;
}
function save(req, res, id, data, cur) {
  const { coll } = req.params;
  if (coll === "paarden" && data && typeof data === "object" && !Array.isArray(data)) {
    if (cur && req.actor.level < LEVEL.paardenbeheerder && !onlyWiki(cur.data, data)) return res.status(403).json({ fout: "Als bijdrager kun je alleen bronnen en opmerkingen aanvullen." });
    // Wie een paard toevoegt, wordt de eigenaar ervan; alleen een beheerder kan dat veranderen.
    if (cur && cur.data && cur.data.eigenaar_id != null && req.actor.level < LEVEL.beheerder) data.eigenaar_id = cur.data.eigenaar_id;
    else if (!cur && req.actor.userId && req.actor.level < LEVEL.beheerder) data.eigenaar_id = req.actor.userId;
  }
  // Partners (niet-beheerders) beheren alleen hun eigen partnerplekken.
  if (coll === "partners" && req.actor.level < LEVEL.beheerder && data && typeof data === "object" && !Array.isArray(data)) {
    if (!req.actor.partner) return res.status(403).json({ fout: "Word eerst partner (bij je account of op de pagina Partners)." });
    if (cur && cur.data.eigenaar_id !== req.actor.userId) return res.status(403).json({ fout: "Je kunt alleen je eigen partnerplekken aanpassen." });
    data.eigenaar_id = req.actor.userId;
  }
  // Een partner vult de eigen contact- en facturatiegegevens in; tarief en betaling blijven bij de beheerder.
  if (coll === "partner_admin" && req.actor.level < LEVEL.beheerder && data && typeof data === "object" && !Array.isArray(data)) {
    const BETAAL = ["tarief", "periode", "status", "factuur", "betaald_op", "betaald_tot", "notities"];
    BETAAL.forEach((k) => { delete data[k]; if (cur && cur.data[k] !== undefined) data[k] = cur.data[k]; });
  }
  // Een aanvraag die afgehandeld wordt (toegevoegd of afgekeurd): de server legt vast wanneer en door wie,
  // zodat de aanvrager een mail kan krijgen (server/aanvraagmail.js), behalve als hij ze zelf afhandelde.
  if (coll === "aanvragen" && data && typeof data === "object" && !Array.isArray(data) && aanvraagmail.STATUSSEN.has(data.status) && (!cur || !cur.data || cur.data.status !== data.status)) {
    data.afgehandeld_op = new Date().toISOString();
    data.afgehandeld_door = req.actor.userId != null ? req.actor.userId : null;
  }
  // De aanvrager van een bestaande aanvraag blijft bewaard, ook als de bewerker hem niet te zien kreeg.
  if (coll === "aanvragen" && cur && cur.data && cur.data.aanvrager_id != null && req.actor.level < LEVEL.beheerder && data && typeof data === "object" && !Array.isArray(data)) data.aanvrager_id = cur.data.aanvrager_id;
  const err = validDoc(coll, data);
  if (err) return res.status(400).json({ fout: err });
  store.writeDoc(coll, id, data, req.actor);
  broadcast(coll, id);
  res.json({ ok: true, id });
}
// Nieuw document met een door de server gekozen id.
// Lezers mogen alleen een eenvoudige aanvraag indienen (naam en eventueel link).
const incoming = (req, creating) => {
  const d = (req.body || {}).data;
  if (creating && req.params.coll === "aanvragen" && req.actor.level >= 2) {
    // Ook bij paardenbeheerders en beheerders bijhouden wie de aanvraag deed.
    return d && typeof d === "object" && req.actor.userId && d.aanvrager_id == null ? Object.assign({}, d, { aanvrager_id: req.actor.userId }) : d;
  }
  if (!(creating && req.params.coll === "aanvragen" && req.actor.level < 2)) return d;
  const out = readerRequest(d);
  if (out && req.actor.userId) Object.assign(out, { aanvrager_id: req.actor.userId, pakket: crypto.randomBytes(8).toString("hex"), pakket_grootte: 1 });
  return out;
};
// Losse aanvragen via de algemene API vallen onder dezelfde daglimiet.
const daglimiet = (req, res, creating) => {
  if (!creating || req.params.coll !== "aanvragen" || req.actor.level >= 2) return true;
  const vol = aanvragen.daglimietFout(req.actor);
  if (vol) { res.status(429).json(vol); return false; }
  return true;
};
app.post("/api/c/:coll", writeLimit, (req, res) => {
  if (!guard(req, res, "create")) return;
  if (!daglimiet(req, res, true)) return;
  save(req, res, crypto.randomBytes(10).toString("hex"), incoming(req, true));
});
// Volledig vervangen (set). Bestaat het nog niet, dan geldt het recht om aan te maken.
app.put("/api/c/:coll/:id", writeLimit, (req, res) => {
  const exists = !!store.getDoc(req.params.coll, req.params.id);
  const eigenGegevens = req.params.coll === "partner_admin" && req.actor.level >= 1 && req.actor.level < LEVEL.beheerder && ID_RE.test(req.params.id) && ownsPartner(req, req.params.id);
  if (!eigenGegevens && !guard(req, res, exists ? "update" : "create")) return;
  if (!daglimiet(req, res, !exists)) return;
  save(req, res, req.params.id, incoming(req, !exists), exists ? store.getDoc(req.params.coll, req.params.id) : null);
});
// Velden samenvoegen (update).
app.patch("/api/c/:coll/:id", writeLimit, (req, res) => {
  if (!guard(req, res, "update")) return;
  const cur = store.getDoc(req.params.coll, req.params.id);
  if (!cur) return res.status(404).json({ fout: "Niet gevonden." });
  const patch = (req.body || {}).data;
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return res.status(400).json({ fout: "Ongeldige wijziging." });
  save(req, res, req.params.id, Object.assign({}, cur.data, patch), cur);
});
app.delete("/api/c/:coll/:id", writeLimit, (req, res) => {
  if (!guard(req, res, "delete")) return;
  if (req.params.coll === "partners" && req.actor.level < LEVEL.beheerder) {
    const cur = store.getDoc("partners", req.params.id);
    if (cur && (!req.actor.userId || cur.data.eigenaar_id !== req.actor.userId)) return res.status(403).json({ fout: "Je kunt alleen je eigen partnerplekken verwijderen." });
  }
  if (req.params.coll === "paarden" && req.actor.level < LEVEL.beheerder) {
    const cur = store.getDoc("paarden", req.params.id);
    if (cur && (!req.actor.userId || cur.data.eigenaar_id !== req.actor.userId)) return res.status(403).json({ fout: "Je kunt alleen paarden verwijderen die je zelf toevoegde." });
  }
  const ok = store.deleteDoc(req.params.coll, req.params.id, req.actor);
  if (ok) broadcast(req.params.coll, req.params.id);
  res.json({ ok });
});
// Importeren in blokken, alleen met het service-token (bv. om een export over te zetten).
app.post("/api/bulk", (req, res) => {
  if (!req.actor.service) return res.status(403).json({ fout: "Alleen met het service-token." });
  const docs = Array.isArray((req.body || {}).docs) ? req.body.docs : null;
  if (!docs || docs.length > 200) return res.status(400).json({ fout: "Stuur 1 tot 200 documenten per keer." });
  const resultaat = docs.map((d) => {
    if (!d || !isColl(d.coll) || typeof d.id !== "string" || !ID_RE.test(d.id)) return { id: d && d.id, fout: "Ongeldige collectie of id." };
    const err = validDoc(d.coll, d.data);
    if (err) return { id: d.id, fout: err };
    store.writeDoc(d.coll, d.id, d.data, req.actor);
    broadcast(d.coll, d.id);
    return { id: d.id, ok: true };
  });
  res.json({ resultaat });
});
// Wiki-geschiedenis van een document.
app.get("/api/history/:coll/:id", auth.need("paardenbeheerder"), (req, res) => {
  if (!guard(req, res, "read")) return;
  // E-mailadressen van andere bijdragers niet doorgeven.
  res.json(store.history(req.params.coll, req.params.id).map((h) => Object.assign(h, { actor: String(h.actor).replace(/\s*<[^>]*>$/, "") }, req.params.coll === "aanvragen" ? { before: zonderAanvrager(req, h.before), after: zonderAanvrager(req, h.after) } : {})));
});

// ---------------------------------------------------------------- live updates
app.get("/api/stream", (req, res) => {
  if (clients.size > 2000) return res.status(503).end();
  let mine = 0;
  for (const c of clients) if (c.ip === req.ip) mine++;
  if (mine >= 8) return res.status(429).end();
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.write("retry: 5000\n\n");
  const c = { res, level: req.actor.level, ip: req.ip, userId: req.actor.userId };
  clients.add(c);
  const ping = setInterval(() => res.write(": ping\n\n"), 25000);
  req.on("close", () => { clearInterval(ping); clients.delete(c); });
});

// ---------------------------------------------------------------- AI-advies (council)
// ---------------------------------------------------------------- bezoekersstatistieken
const stats = require("./stats");
const statLimit = rateLimit({ windowMs: 60e3, limit: 60, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel." } });
app.post("/api/stat", statLimit, (req, res) => {
  const b = req.body || {};
  stats.record(req, String(b.t || ""), b.v);
  res.status(204).end();
});
app.get("/api/stats", auth.need("beheerder"), (req, res) => {
  if (req.query.uren) return res.json(stats.reportUren(req.query.uren));
  res.json(stats.report(req.query.dagen, (id) => { const d = store.getDoc("paarden", id); return d && d.data && d.data.naam; }));
});
app.get("/api/ai/test", auth.need("beheerder"), async (req, res) => res.json(await ai.selfTest()));
app.post("/api/ai/json", auth.need("paardenbeheerder"), async (req, res) => {
  const ctl = new AbortController();
  res.on("close", () => { if (!res.writableEnded) ctl.abort(); });
  try {
    const b = req.body || {};
    const out = await ai.askJson(req.actor, b.prompt, { tier: b.tier, cache: b.cache }, ctl.signal);
    res.json({ ok: true, resultaat: out });
  } catch (e) {
    if (e instanceof ai.AiError) return res.status(e.status).json({ fout: e.message, code: e.code });
    console.error("[ai]", e);
    res.status(500).json({ fout: "Onverwachte fout.", code: "upstream" });
  }
});

// ---------------------------------------------------------------- geplande taken starten (webhooks)
// Webhooks werken alleen met een geheim, zodat de ontvanger kan controleren dat de oproep echt is.
const HOOKS = new Map();
if (process.env.WEBHOOK_SECRET && process.env.WEBHOOK_SECRET.length >= 24) {
  if (process.env.WEBHOOK_VERWERKING_URL) HOOKS.set("verwerking", process.env.WEBHOOK_VERWERKING_URL);
  if (process.env.WEBHOOK_VEILINGMEESTER_URL) HOOKS.set("veilingmeester", process.env.WEBHOOK_VEILINGMEESTER_URL);
} else if (process.env.WEBHOOK_VERWERKING_URL || process.env.WEBHOOK_VEILINGMEESTER_URL) {
  console.error("Webhooks uitgeschakeld: zet WEBHOOK_SECRET (minstens 24 tekens).");
}
const hookLimit = rateLimit({ windowMs: 10 * 60e3, limit: 3, message: { fout: "Deze taak werd net gestart. Probeer het later opnieuw." } });
app.post("/api/taak/:naam", hookLimit, auth.need("paardenbeheerder"), async (req, res) => {
  const url = HOOKS.get(req.params.naam);
  if (!url) return res.status(501).json({ fout: "Deze taak is niet ingesteld op de server.", code: "niet_ingesteld" });
  const body = JSON.stringify({ taak: req.params.naam, gestart_door: req.actor.label, tijd: store.now() });
  const sig = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET).update(body).digest("hex");
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", "x-fokwijzer-signature": sig }, body, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error("status " + r.status);
    store.audit({ actor: req.actor.label, user_id: req.actor.userId, ip: req.ip, action: `taak ${req.params.naam} gestart` });
    res.json({ ok: true });
  } catch (e) {
    console.error("[taak]", e.message);
    res.status(502).json({ fout: "De taak kon niet gestart worden.", code: "upstream" });
  }
});

// ---------------------------------------------------------------- beveiligde downloadlinks voor bijlagen
// De workflow "Wachtrij ophalen" vraagt met het service-token links aan voor de afbeeldingen in de
// wachtrij; de geplande Claude-taak downloadt ze zonder token. Elke link is ondertekend, kort geldig en
// werkt maar 1 keer (zie server/downloadlink.js).
const downloadlink = require("./downloadlink");
app.post("/api/downloadlinks", (req, res) => {
  if (!req.actor.service) return res.status(403).json({ fout: "Alleen met het service-token." });
  const ids = (req.body || {}).ids;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 200) return res.status(400).json({ fout: "Stuur 1 tot 200 ids." });
  const r = downloadlink.maak(ids);
  if (!r) return res.status(501).json({ fout: "Geen SERVICE_TOKEN ingesteld." });
  res.json(r);
});
const downloadLimit = rateLimit({ windowMs: 60e3, limit: 60, standardHeaders: "draft-7", legacyHeaders: false, message: { fout: "Te veel verzoeken. Wacht even." } });
app.get("/api/download/:id", downloadLimit, (req, res) => {
  const r = downloadlink.haal(req.params.id, req.query || {});
  if (r.fout) return res.status(r.status).json({ fout: r.fout });
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Disposition", "attachment");
  res.type(r.type).send(r.buffer);
});

// Beheer-dashboard op /beheer (enkel voor beheerders), met zijn eigen API-route.
require("./beheer").routes(app);

app.use("/api/", (req, res) => res.status(404).json({ fout: "Niet gevonden." }));
// Foutafhandeling zonder interne details te tonen.
app.use((err, req, res, next) => {
  if (err && err.type === "entity.too.large") return res.status(413).json({ fout: "Te groot." });
  if (err && err.type === "entity.parse.failed") return res.status(400).json({ fout: "Ongeldige JSON." });
  console.error(err);
  res.status(500).json({ fout: "Onverwachte fout." });
});

// ---------------------------------------------------------------- website
const PUB = path.join(__dirname, "..", "public");
app.use("/.well-known", express.static(path.join(PUB, ".well-known"), { dotfiles: "allow" }));
// Engelse versie: fokwijzer.onrender.com/en (de taal wordt in de browser gekozen en onthouden)
app.get(["/en", "/en/"], (req, res) => res.redirect(302, "/?lang=en"));
app.get(["/nl", "/nl/"], (req, res) => res.redirect(302, "/?lang=nl"));
// Jumping Mechelen: fokwijzer.onrender.com/jm (ook /mechelen werkt)
app.get(["/jm", "/jm/", "/JM", "/mechelen", "/mechelen/"], (req, res) => res.redirect(302, "/jm.html"));
// Een pagina per proef: /jm/<naam van de proef> (bestanden in public/jm/<naam>.html)
app.get("/jm/:proef", (req, res, next) => {
  const naam = String(req.params.proef).toLowerCase();
  if (!/^[a-z0-9-]{1,60}$/.test(naam)) return next();
  res.setHeader("Cache-Control", "no-cache");
  res.sendFile(path.join(PUB, "jm", naam + ".html"), (err) => { if (err) next(); });
});
// Veilingpaarden Auction Mechelen: fokwijzer.onrender.com/Auction-JM (ook /veiling en /auction)
app.get(["/Auction-JM", "/Auction-JM/", "/auction-jm", "/auction-jm/", "/veiling", "/veiling/", "/auction"], (req, res) => res.redirect(302, "/veiling.html"));
// Privépagina met korte link: /voorstel/<naam>. De pagina zelf controleert of de naam klopt.
app.get("/voorstel/:naam", (req, res, next) => {
  if (!/^[a-z0-9-]{1,40}$/i.test(req.params.naam)) return next();
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.sendFile(path.join(PUB, "voorstel", "index.html"));
});
// Beelden in de mails: webmail moet ze vanaf een ander adres mogen tonen.
app.use("/mail", express.static(path.join(PUB, "mail"), { index: false, maxAge: "7d", setHeaders: (res) => res.setHeader("Cross-Origin-Resource-Policy", "cross-origin") }));
// Bestanden met hun versie in het adres (?v=hash) veranderen nooit: een jaar bewaren. Enkel als de hash klopt met het
// bestand, zodat een oud of fout adres nooit een jaar lang de verkeerde inhoud vasthoudt.
const hashes = new Map();
const hashVan = (file) => {
  if (!hashes.has(file)) hashes.set(file, crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 10));
  return hashes.get(file);
};
app.use(express.static(PUB, {
  index: "index.html",
  dotfiles: "deny",
  setHeaders(res, file) {
    // De service worker en het manifest altijd opnieuw controleren, zodat een nieuwe versie meteen gevonden wordt.
    if (file.endsWith(".html") || /[\\/]sw\.js$/.test(file) || file.endsWith(".webmanifest")) res.setHeader("Cache-Control", "no-cache");
    else if (/[\\/]fonts[\\/]/.test(file)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    else if (res.req.query.v && res.req.query.v === hashVan(file)) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    else res.setHeader("Cache-Control", "public, max-age=300");
  },
}));
app.use((req, res) => res.status(404).sendFile(path.join(PUB, "404.html")));

if (require.main === module) {
  store.startBackups();
  require("./herinneringen").startPlanner();
  aanvraagmail.startPlanner();
  auth.bootstrapAdmin().catch((e) => console.error("[beheerder]", e.message));
  app.listen(PORT, () => {
    console.log(`De Fokwijzer draait op poort ${PORT}`);
    const o = store.opslagInfo();
    console.log(`[opslag] database in ${o.pad}: ${o.paarden} paarden, ${o.gebruikers} gebruikers`);
    if (o.vast === false) console.warn(`[opslag] LET OP: ${o.pad} is GEEN vaste schijf. Bij elke nieuwe versie gaan alle gegevens en accounts verloren. Koppel in Render een Disk op ${o.pad}.`);
  });
}
module.exports = app;
