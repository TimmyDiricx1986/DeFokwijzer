"use strict";
// Mail naar wie een paard aanvroeg, enkel zodra een beheerder de aanvraag goedkeurt
// ("goedgekeurd": het paard staat nu op De Fokwijzer). Bij afkeuren gaat er geen mail weg.
// Een ronde loopt om de paar minuten. Ze wacht WACHT_MIN minuten na het afhandelen, zodat alle paarden
// uit één pakket (of die kort na elkaar afgehandeld worden) in één mail per gebruiker komen.
// Wie zijn eigen aanvraag afhandelt, krijgt geen mail. Aanvragen die afgehandeld werden voor deze functie
// voor het eerst draaide, krijgen ook geen mail (markering "aanvraagmail-vanaf" in de maillog).
const crypto = require("crypto");
const store = require("./store");
const mail = require("./mail");
const auth = require("./auth");

const SITE = () => (process.env.PUBLIC_URL || "https://fokwijzer.onrender.com").replace(/\/$/, "");
const ACTOR = { label: "mail", userId: null, ip: null };
const SOORT = "aanvraag";
const MARKER = "aanvraagmail-vanaf";
const WACHT_MIN = Math.max(0, parseInt(process.env.AANVRAAG_MAIL_WACHT_MIN || "5", 10) || 0);
const UIT = /^(0|uit|false|nee)$/i.test(process.env.AANVRAAG_MAIL || "");
// Verborgen kopie van elke aanvraagmail naar de mailbox van De Fokwijzer. Leeg zetten (AANVRAAG_MAIL_BCC=) schakelt het uit.
const BCC = process.env.AANVRAAG_MAIL_BCC === undefined ? "defokwijzer@gmail.com" : process.env.AANVRAAG_MAIL_BCC.trim();
const STATUSSEN = new Set(["goedgekeurd", "afgekeurd"]); // afhandeling vastleggen (index.js)
const MAIL_STATUSSEN = new Set(["goedgekeurd"]); // enkel hiervoor gaat er een mail weg
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const sleutel = (id, status) => `${id}|${status}`;

function omhulsel(titel, inhoud) {
  return `<!doctype html><html><body style="margin:0;background:#F6F1E8;font-family:Arial,Helvetica,sans-serif;color:#1F2420">
<div style="max-width:560px;margin:0 auto;padding:24px"><div style="background:#ffffff;border:1px solid #E4DCCB;border-radius:12px;padding:24px">
<div style="font-family:Georgia,serif;letter-spacing:2px;color:#13302A;font-weight:700">DE FOKWIJZER</div>
<div style="font-size:11px;letter-spacing:1px;color:#B08A5A;margin-bottom:16px">EEN WIKIGIDS VOOR EN DOOR PAARDENFOKKERS</div>
<h1 style="font-family:Georgia,serif;font-size:22px;color:#13302A;margin:0 0 12px">${esc(titel)}</h1>${inhoud}</div>
<p style="font-size:12px;color:#6B6F66;margin:14px 4px">Je krijgt deze mail omdat je op <a href="${esc(SITE())}" style="color:#13302A">De Fokwijzer</a> een paard liet opzoeken. Je krijgt enkel een mail als een paard dat je aanvroeg, toegevoegd is.</p></div></body></html>`;
}

// Moment vanaf wanneer afgehandelde aanvragen een mail krijgen (bij de eerste ronde vastgelegd).
function vanaf() {
  const m = store.getDoc("maillog", MARKER);
  if (m && m.data && m.data.vanaf) return m.data.vanaf;
  const nu = new Date().toISOString();
  store.writeDoc("maillog", MARKER, { soort: "marker", vanaf: nu }, ACTOR);
  return nu;
}

function alVerstuurd() {
  const s = new Set();
  for (const d of store.listDocs("maillog")) if (d.data && d.data.soort === SOORT) for (const x of d.data.items || []) s.add(x.sleutel);
  return s;
}

// Afgehandelde aanvragen die nog een mail moeten krijgen, per gebruiker.
function teSturen(opts = {}) {
  const start = vanaf();
  const grens = (opts.nu ? opts.nu.getTime() : Date.now()) - WACHT_MIN * 60e3;
  const al = alVerstuurd();
  const perGebruiker = new Map();
  const klaarVoorMail = new Map(); // gebruiker -> mag nu al (laatste afhandeling is oud genoeg)
  for (const d of store.listDocs("aanvragen")) {
    const a = d.data || {};
    if (!MAIL_STATUSSEN.has(a.status) || a.aanvrager_id == null || typeof a.afgehandeld_op !== "string") continue;
    if (a.afgehandeld_op < start || al.has(sleutel(d.id, a.status))) continue;
    if (a.afgehandeld_door != null && String(a.afgehandeld_door) === String(a.aanvrager_id)) continue;
    const uid = String(a.aanvrager_id);
    if (!perGebruiker.has(uid)) { perGebruiker.set(uid, []); klaarVoorMail.set(uid, true); }
    perGebruiker.get(uid).push({ id: d.id, naam: (a.voorstel && a.voorstel.naam) || a.naam, gevraagd: a.naam, status: a.status, reden: a.reden || "", op: a.afgehandeld_op });
    const t = Date.parse(a.afgehandeld_op);
    if (!opts.direct && !(t <= grens)) klaarVoorMail.set(uid, false);
  }
  return [...perGebruiker.entries()].filter(([uid]) => klaarVoorMail.get(uid)).map(([uid, items]) => ({ uid, items: items.sort((x, y) => (x.op < y.op ? -1 : 1)).slice(0, 50) }));
}

function inhoud(items) {
  const ok = items.filter((x) => x.status === "goedgekeurd");
  const nee = items.filter((x) => x.status === "afgekeurd");
  const naamHtml = (x) => `<b>${esc(x.naam)}</b>${x.gevraagd && x.naam && x.gevraagd.toLowerCase() !== x.naam.toLowerCase() ? ` <span style="color:#6B6F66">(aangevraagd als ${esc(x.gevraagd)})</span>` : ""}`;
  const naamTxt = (x) => `${x.naam}${x.gevraagd && x.naam && x.gevraagd.toLowerCase() !== x.naam.toLowerCase() ? ` (aangevraagd als ${x.gevraagd})` : ""}`;
  const titel = !nee.length
    ? (ok.length === 1 ? `${ok[0].naam} staat op De Fokwijzer` : `${ok.length} paarden staan op De Fokwijzer`)
    : !ok.length ? (nee.length === 1 ? `Je aanvraag voor ${nee[0].naam}` : "Je aanvragen op De Fokwijzer") : "Je aanvragen op De Fokwijzer";
  let html = "", text = "";
  if (ok.length) {
    html += `<p>${ok.length === 1 ? "Het paard dat je liet opzoeken, is nagekeken en toegevoegd:" : "De paarden die je liet opzoeken, zijn nagekeken en toegevoegd:"}</p><ul style="padding-left:20px">${ok.map((x) => `<li style="margin:4px 0">${naamHtml(x)}</li>`).join("")}</ul>`;
    text += `${ok.length === 1 ? "Het paard dat je liet opzoeken, is nagekeken en toegevoegd:" : "De paarden die je liet opzoeken, zijn nagekeken en toegevoegd:"}\n${ok.map((x) => `- ${naamTxt(x)}`).join("\n")}\n\n`;
  }
  if (nee.length) {
    html += `<p>${nee.length === 1 ? "Dit paard konden we niet toevoegen:" : "Deze paarden konden we niet toevoegen:"}</p><ul style="padding-left:20px">${nee.map((x) => `<li style="margin:4px 0">${naamHtml(x)}${x.reden ? `<br><span style="color:#6B6F66;font-size:13px">Reden: ${esc(x.reden)}</span>` : ""}</li>`).join("")}</ul>
<p style="font-size:13px;color:#6B6F66">Een link naar een stamboompagina of een printscreen van de stamboom helpt ons om het juiste paard te vinden als je het opnieuw aanvraagt.</p>`;
    text += `${nee.length === 1 ? "Dit paard konden we niet toevoegen:" : "Deze paarden konden we niet toevoegen:"}\n${nee.map((x) => `- ${naamTxt(x)}${x.reden ? ` (reden: ${x.reden})` : ""}`).join("\n")}\nEen link naar een stamboompagina of een printscreen van de stamboom helpt ons om het juiste paard te vinden als je het opnieuw aanvraagt.\n\n`;
  }
  html += `<p style="margin:22px 0"><a href="${esc(SITE())}" style="background:#13302A;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;display:inline-block">Naar De Fokwijzer</a></p>
<p style="font-size:13px;color:#6B6F66">Zie je iets dat niet klopt? Met je account kun je bij het paard bronnen en opmerkingen aanvullen, of laat het ons weten via defokwijzer@gmail.com.</p>`;
  text += `Naar De Fokwijzer: ${SITE()}\nZie je iets dat niet klopt? Met je account kun je bij het paard bronnen en opmerkingen aanvullen, of laat het ons weten via defokwijzer@gmail.com.`;
  return { titel, html: omhulsel(titel, html), text: `${titel}\n\n${text}` };
}

async function stuur(uid, items) {
  const u = auth.userById(Number(uid));
  if (!u || !u.email) return false;
  const m = inhoud(items);
  await mail.verstuur({ to: u.email, bcc: BCC || undefined, subject: `De Fokwijzer: ${m.titel}`, html: m.html, text: m.text });
  const id = `${uid}-${crypto.randomBytes(6).toString("hex")}`;
  store.writeDoc("maillog", id, { user_id: Number(uid), email: u.email, soort: SOORT, verzonden_op: new Date().toISOString(), items: items.map((x) => ({ sleutel: sleutel(x.id, x.status), t: x.status, merrie: x.naam })) }, ACTOR);
  return true;
}

let bezig = false;
async function ronde(opts = {}) {
  if (UIT || bezig || !mail.ingesteld()) return { verstuurd: 0, overgeslagen: true };
  bezig = true;
  let verstuurd = 0, fouten = 0;
  try {
    for (const { uid, items } of teSturen(opts)) {
      try { if (await stuur(uid, items)) verstuurd++; } catch (e) { fouten++; console.error("[aanvraagmail]", uid, e.message); }
    }
  } finally { bezig = false; }
  return { verstuurd, fouten };
}
function startPlanner() {
  const t = setInterval(() => { ronde().catch((e) => console.error("[aanvraagmail]", e.message)); }, 3 * 60e3);
  t.unref();
  setTimeout(() => ronde().catch(() => {}), 90e3).unref();
}

module.exports = { ronde, startPlanner, teSturen, inhoud, STATUSSEN };
