"use strict";
// Mails over het account: de welkomstmail en "wachtwoord vergeten".
// - De welkomstmail vertrekt één keer, na de registratie op de site. Mislukt ze, dan blijft het account gewoon bestaan.
// - Bij "wachtwoord vergeten" bewaart de server enkel de hash van de code. De link werkt één uur en één keer.
//   Een nieuwe aanvraag of een gewijzigd wachtwoord maakt oudere links ongeldig. De link openen verandert niets:
//   pas het formulier (POST) wijzigt het wachtwoord, zodat virusscanners die links openen geen kwaad kunnen.
// - Van de wachtwoordmail gaat nooit een kopie weg en de code komt nooit in een logboek.
const crypto = require("crypto");
const store = require("./store");
const mail = require("./mail");
const auth = require("./auth");
const { SITE, CONTACT, esc, knop, omhulsel, tekst } = require("./mailsjabloon");

const ACTOR = { label: "mail", userId: null, ip: null };
const GELDIG_MS = 60 * 60e3;
const MAX_PER_ADRES = 3; // aanvragen per uur per e-mailadres
const logId = (uid) => `${uid}-${crypto.randomBytes(6).toString("hex")}`;

// ---------------------------------------------------------------- welkom
function welkomInhoud(naam, rol) {
  const profiel = rol !== "gebruiker";
  const stappen = (profiel
    ? [["Zoek je merrie op", "en zet ze in Mijn stal."], ["Maak een virtueel veulen", "en bekijk meteen de stamboom en de inteelt."]]
    : [["Zoek een paard op", "en bekijk de stamboom en de gegevens."], ["Weet jij meer?", "Vul bij een paard een bron of opmerking aan."]]
  ).concat([["Staat een paard er niet in?", "Vraag het aan, dan zoeken wij het op. Je krijgt een mail zodra het online staat."]]);
  const titel = "Welkom bij De Fokwijzer";
  const intro = "De Fokwijzer is een gratis wikigids voor en door paardenfokkers. Zo begin je:";
  const stal = "Wil je ook je eigen stal bijhouden? Dat kan gratis met een Fokwijzer-profiel.";
  const slot = "Vragen of ideeën? Antwoord gewoon op deze mail.";
  const actie = profiel ? "Naar mijn Fokwijzer" : "Naar De Fokwijzer";
  const html = `<p>Dag ${esc(naam)},</p><p>${intro}</p><ol style="padding-left:20px">${stappen.map(([a, b]) => `<li style="margin:8px 0"><b>${a}</b> ${b}</li>`).join("")}</ol>${knop(SITE(), actie)}${profiel ? "" : `<p>${stal}</p>`}<p>${slot}</p>`;
  const text = `Dag ${naam},\n\n${intro}\n\n${stappen.map(([a, b], i) => `${i + 1}. ${a} ${b}`).join("\n")}\n\n${actie}: ${SITE()}\n\n${profiel ? "" : stal + "\n\n"}${slot}`;
  return { titel, html: omhulsel(titel, html, "Je krijgt deze mail omdat je met dit adres een account maakte op De Fokwijzer. Was jij dat niet? Antwoord op deze mail, dan verwijderen we het account."), text: tekst(text) };
}
async function stuurWelkom(uid) {
  if (!mail.ingesteld()) return false;
  const u = auth.userById(Number(uid));
  if (!u || !u.email) return false;
  const id = `welkom-${u.id}`;
  if (store.getDoc("maillog", id)) return false;
  // Eerst vastleggen, dan versturen: zo vertrekt ze nooit twee keer.
  store.writeDoc("maillog", id, { user_id: u.id, email: u.email, soort: "welkom", verzonden_op: new Date().toISOString(), items: [] }, ACTOR);
  const m = welkomInhoud(u.name, u.role);
  await mail.verstuur({ to: u.email, replyTo: CONTACT, subject: m.titel, html: m.html, text: m.text });
  return true;
}

// ---------------------------------------------------------------- wachtwoord vergeten
function wachtwoordInhoud(naam, url) {
  const titel = "Kies een nieuw wachtwoord";
  const intro = "Je vroeg een nieuw wachtwoord voor je account op De Fokwijzer. Klik op de knop om er een te kiezen:";
  const geldig = "De link werkt één uur en maar één keer.";
  const niet = "Vroeg je dit niet? Dan hoef je niets te doen. Je huidige wachtwoord blijft gewoon werken.";
  const html = `<p>Dag ${esc(naam)},</p><p>${intro}</p>${knop(url, titel)}<p>${geldig}</p><p style="font-size:13px;color:#6B6F66">${niet}</p>`;
  return { titel, html: omhulsel(titel, html, "Je krijgt deze mail omdat iemand een nieuw wachtwoord vroeg voor het account met dit adres op De Fokwijzer."), text: tekst(`Dag ${naam},\n\n${intro}\n${url}\n\n${geldig}\n\n${niet}`) };
}
const vragen = new Map(); // e-mailadres (bestaand of niet) -> tijdstippen
function magVragen(email) {
  const lijst = (vragen.get(email) || []).filter((t) => t > Date.now() - GELDIG_MS);
  if (lijst.length >= MAX_PER_ADRES) { vragen.set(email, lijst); return false; }
  vragen.set(email, lijst.concat(Date.now()));
  return true;
}
setInterval(() => { for (const [k, l] of vragen) if (!l.some((t) => t > Date.now() - GELDIG_MS)) vragen.delete(k); }, GELDIG_MS).unref();

// Geeft bewust niet terug of het adres bestaat; de route antwoordt altijd hetzelfde, voor dit begint.
async function vraagWachtwoord(email, ip) {
  const e = auth.cleanEmail(email);
  if (!e || !mail.ingesteld() || !magVragen(e)) return;
  const u = auth.userByEmail(e);
  if (!u) return;
  const code = auth.maakResetCode(u.id, GELDIG_MS);
  store.audit({ actor: `${u.name} <${u.email}>`, user_id: u.id, ip, action: "nieuw wachtwoord gevraagd" });
  const m = wachtwoordInhoud(u.name, `${SITE()}/wachtwoord/${code}`);
  await mail.verstuur({ to: u.email, replyTo: CONTACT, subject: "De Fokwijzer: kies een nieuw wachtwoord", html: m.html, text: m.text });
}

const VELD = "display:block;width:100%;box-sizing:border-box;margin:6px 0 16px;padding:11px 12px;border:1px solid #8C8F86;border-radius:8px;font-size:16px;background:#fff;color:#1F2420";
function pagina(titel, inhoud) {
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titel)} · De Fokwijzer</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/app.css"><script src="/i18n-en.js"></script><script src="/i18n.js"></script></head>
<body style="margin:0;background:#F6F1E8;font-family:Arial,Helvetica,sans-serif;color:#1F2420"><main style="max-width:520px;margin:40px auto;padding:0 16px"><div class="page" style="max-width:none;margin:0;background:#fff;border:1px solid #E4DCCB;border-radius:12px;padding:24px;line-height:1.5">
<div style="font-family:Georgia,serif;letter-spacing:2px;color:#13302A;font-weight:700;margin-bottom:14px">DE FOKWIJZER</div><h1 style="font-family:Georgia,serif;font-size:22px;color:#13302A;margin:0 0 12px">${esc(titel)}</h1>${inhoud}
<p style="margin:20px 0 0"><a href="/" style="color:#13302A">Naar De Fokwijzer</a></p></div></main></body></html>`;
}
const ongeldig = () => ({ status: 404, html: pagina("Link niet geldig", "<p>Deze link is verlopen of al gebruikt.</p><p>Vraag een nieuwe aan: klik bij het inloggen op \"Wachtwoord vergeten?\".</p>") });
function formulier(code, fout) {
  return pagina("Kies een nieuw wachtwoord", `${fout ? `<p role="alert" style="background:#FBE9E7;border-left:3px solid #A33A2C;padding:10px 14px;margin:0 0 16px">${esc(fout)}</p>` : ""}
<form method="post" action="/wachtwoord/${esc(code)}"><label for="nieuw">Nieuw wachtwoord (minstens 12 tekens)</label><input id="nieuw" name="nieuw" type="password" autocomplete="new-password" required minlength="12" maxlength="200" style="${VELD}">
<label for="herhaal">Herhaal je nieuwe wachtwoord</label><input id="herhaal" name="herhaal" type="password" autocomplete="new-password" required minlength="12" maxlength="200" style="${VELD}">
<button type="submit" style="background:#13302A;color:#fff;border:0;padding:13px 20px;border-radius:8px;font-weight:600;font-size:16px;cursor:pointer">Wachtwoord bewaren</button></form>`);
}
const wachtwoordPagina = (code) => (auth.resetGeldig(code) ? { status: 200, html: formulier(code) } : ongeldig());
async function wachtwoordBewaren(code, b, ip) {
  if (!auth.resetGeldig(code)) return ongeldig();
  const nieuw = b && b.nieuw, herhaal = b && b.herhaal;
  if (typeof nieuw !== "string" || nieuw !== herhaal) return { status: 400, html: formulier(code, "De twee wachtwoorden zijn niet gelijk.") };
  const r = await auth.resetWachtwoord(code, nieuw, ip);
  if (r.code === "ongeldig") return ongeldig();
  if (r.fout) return { status: 400, html: formulier(code, r.fout) };
  return { status: 200, html: pagina("Je wachtwoord is gewijzigd", "<p>Log in met je nieuwe wachtwoord. Op andere toestellen ben je uitgelogd.</p>") };
}

module.exports = { stuurWelkom, welkomInhoud, vraagWachtwoord, wachtwoordInhoud, wachtwoordPagina, wachtwoordBewaren };
