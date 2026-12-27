"use strict";
// Alle mails die naar gebruikers kunnen gaan, met verzonnen gegevens. Gebruikt voor /beheer/mails en voor de testmails.
// De voorbeelden komen uit dezelfde functies als de echte mails, dus het overzicht is altijd actueel.
// Komt er een mail bij? Voeg ze toe aan LIJST.
const accountmail = require("./accountmail");
const aanvraagmail = require("./aanvraagmail");
const herinneringen = require("./herinneringen");
const { SITE, CONTACT, esc } = require("./mailsjabloon");

const HERINNERINGEN = [
  { datum: "2027-04-14", t: "Eerste drachtcontrole (echo)", merrie: "Voorbeeldmerrie van de Hoeve", extra: "Dekking met Voorbeeldhengst Z" },
  { datum: "2027-04-15", t: "Hoefsmid", merrie: "Voorbeeldmerrie van de Hoeve", extra: "" },
];
const KOPIE = "Verborgen kopie naar de mailbox van De Fokwijzer";
const LIJST = [
  { id: "welkom", titel: "Welkomstmail: Fokwijzer-profiel", wanneer: "Eén keer, meteen na het aanmaken van een account met een Fokwijzer-profiel.", naar: "De nieuwe gebruiker", kopie: "Geen", maak: (n) => accountmail.welkomInhoud(n, "paardenbeheerder") },
  { id: "welkom_bijdrager", titel: "Welkomstmail: Bijdrager", wanneer: "Eén keer, meteen na het aanmaken van een account als Bijdrager. Die heeft geen Mijn stal en krijgt dus andere eerste stappen.", naar: "De nieuwe gebruiker", kopie: "Geen", maak: (n) => accountmail.welkomInhoud(n, "gebruiker") },
  { id: "wachtwoord", titel: "Wachtwoord vergeten", wanneer: "Als iemand bij het inloggen op \"Wachtwoord vergeten?\" klikt en het adres bij een account hoort. Hoogstens drie per uur.", naar: "Het adres van het account", kopie: "Geen, want de link geeft toegang tot het account", maak: (n) => accountmail.wachtwoordInhoud(n, `${SITE()}/wachtwoord/voorbeeld`) },
  { id: "aanvraag", titel: "Paard toegevoegd", wanneer: "Enkele minuten nadat je een aanvraag goedkeurt. Meerdere paarden van dezelfde gebruiker komen samen in één mail.", naar: "De aanvrager", kopie: KOPIE, maak: () => aanvraagmail.inhoud([{ naam: "Voorbeeldmerrie van de Hoeve", gevraagd: "voorbeeldmerrie", status: "goedgekeurd" }]) },
  { id: "gegevens", titel: "Meer gegevens nodig", wanneer: "Enkel als je op de knop drukt bij een aanvraag die niet gevonden werd. Het kader met de gouden rand is je eigen notitie.", naar: "De aanvrager", kopie: KOPIE, maak: () => aanvraagmail.gegevensInhoud("Bella", "We vonden drie merries met de naam Bella. Weet je wie de vader is?") },
  { id: "bevestiging", titel: "E-mailadres bevestigen", wanneer: "Als een gebruiker herinneringen per mail aanzet of zijn adres wijzigt.", naar: "Het adres dat hij invulde", kopie: "Geen", maak: () => herinneringen.bevestigingInhoud("jan@voorbeeld.be", `${SITE()}/mail/ontvangen/voorbeeld`) },
  { id: "herinnering", titel: "Herinnering uit het merriedossier", wanneer: "Vanaf 7 uur, als er iets gepland staat. Alles van die ochtend komt in één mail.", naar: "Het bevestigde adres", kopie: "Geen", maak: () => herinneringen.herinneringInhoud(HERINNERINGEN, "herinnering", `${SITE()}/mail/ontvangen/voorbeeld`) },
];
const GEEN = ["Een aanvraag die je afkeurt", "Een aanvraag die je zelf deed en zelf goedkeurt", "Een advies van de expertenraad dat klaar is"];
const zoek = (id) => LIJST.find((x) => x.id === id) || null;

function pagina(naam, v) {
  const kaart = (x) => {
    const m = x.maak(naam);
    return `<section class="bh-mail" id="${x.id}"><div><h2>${esc(x.titel)}</h2><p>${esc(x.wanneer)}</p><dl><dt>Naar</dt><dd>${esc(x.naar)}</dd><dt>Kopie</dt><dd>${esc(x.kopie)}</dd><dt>Antwoord gaat naar</dt><dd>${CONTACT}</dd></dl>
<button type="button" class="bh-knop" data-stuur="${x.id}">Stuur naar mezelf</button><p class="bh-status" role="status"></p></div>
<div class="bh-mailvak"><div class="bh-mailkop">De Fokwijzer<b>${esc(m.titel)}</b></div><iframe title="Voorbeeld: ${esc(x.titel)}" sandbox="allow-same-origin" tabindex="-1" srcdoc="${esc(m.html)}"></iframe></div></section>`;
  };
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Mails · De Fokwijzer</title>
<link rel="stylesheet" href="/fonts/fonts.css"><link rel="stylesheet" href="/app.css"><link rel="stylesheet" href="/beheer/beheer.css?v=${v.css}"><link rel="icon" href="/favicon.png" type="image/png"></head>
<body><main class="bh"><header class="bh-kop"><div><p class="bh-kicker"><a href="/">De Fokwijzer</a> · <a href="/beheer">Beheer</a></p><h1>Mails naar gebruikers</h1><p class="bh-lede">Alle mails die De Fokwijzer kan sturen, zoals ze nu op de site staan. De gegevens zijn verzonnen en de knoppen in de voorbeelden werken niet.</p></div></header>
<nav class="bh-mailnav" aria-label="Mails">${LIJST.map((x) => `<a href="#${x.id}">${esc(x.titel)}</a>`).join("")}</nav>
${LIJST.map(kaart).join("\n")}
<section class="bh-sec"><h2>Hiervoor vertrekt geen mail</h2><ul>${GEEN.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></section></main><script src="/beheer/mails.js?v=${v.js}"></script></body></html>`;
}

module.exports = { LIJST, zoek, pagina };
