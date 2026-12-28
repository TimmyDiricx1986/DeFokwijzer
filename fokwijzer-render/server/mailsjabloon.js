"use strict";
// Gedeeld sjabloon voor alle mails: omhulsel, knop en de handtekening van De Fokwijzer.
// De beelden staan op de site zelf (public/mail/): beelden in de mail zelf (base64) toont Gmail niet.
// Het webadres komt uit PUBLIC_URL en verandert dus vanzelf mee als de site verhuist.
const SITE = () => (process.env.PUBLIC_URL || "https://fokwijzer.onrender.com").replace(/\/$/, "");
const CONTACT = "info@defokwijzer.be";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const knop = (url, tekst) => `<p style="margin:22px 0"><a href="${esc(url)}" style="background:#13302A;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600;display:inline-block">${esc(tekst)}</a></p>`;

// Op een smal scherm komen de twee kolommen vanzelf onder elkaar (inline-block); Outlook krijgt een gewone tabel.
function handtekening() {
  const s = esc(SITE()), naam = esc(SITE().replace(/^https?:\/\//, ""));
  return `<div style="margin-top:26px;border-top:1px solid #E4DCCB;padding-top:20px;font-family:Arial,Helvetica,sans-serif;color:#1F2420">
<p style="margin:0 0 14px;font-size:15px;line-height:20px">Met vriendelijke groeten,</p>
<div style="font-size:0"><!--[if mso]><table role="presentation" width="100%"><tr><td width="255" valign="top"><![endif]--><div style="display:inline-block;vertical-align:top;width:100%;max-width:255px;margin-bottom:16px">
<div style="font-size:19px;line-height:25px;color:#1F2420">Timmy Diricx</div>
<div style="font-size:14px;line-height:20px;color:#5D645C;padding-bottom:12px">Hoofdwijzer</div>
<a href="${s}"><img src="${s}/mail/logo.png" width="230" alt="De Fokwijzer" style="display:block;border:0;width:230px;height:auto"></a>
<div style="padding-top:12px;font-size:15px;line-height:20px"><a href="${s}" style="color:#8A6638;font-weight:bold;text-decoration:none">${naam}</a></div>
</div><!--[if mso]></td><td valign="top"><![endif]--><div style="display:inline-block;vertical-align:top;width:100%;max-width:290px;box-sizing:border-box;border-left:1px solid #B08A5A;padding-left:20px;margin-bottom:16px">
<div style="font-size:15px;line-height:25px;font-weight:bold">De Fokwijzer</div>
<div style="font-size:14px;line-height:20px;color:#5D645C">De wikigids voor en door paardenfokkers</div>
<div style="font-size:14px;line-height:20px;padding-top:12px"><a href="mailto:${CONTACT}" style="color:#1E4639;text-decoration:none">${CONTACT}</a></div>
<div style="font-size:11px;line-height:16px;color:#6B6F66;padding:3px 0 12px">DiLie BV &middot; BE 1046.514.885</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:8px"><a href="https://www.instagram.com/fokwijzer/"><img src="${s}/mail/instagram.png" width="34" height="34" alt="Instagram" style="display:block;border:0"></a></td><td><a href="https://www.tiktok.com/@defokwijzer"><img src="${s}/mail/tiktok.png" width="34" height="34" alt="TikTok" style="display:block;border:0"></a></td></tr></table>
</div><!--[if mso]></td></tr></table><![endif]--></div>
<a href="${s}"><img src="${s}/mail/banner.jpg" width="550" alt="Maak je eigen Fokwijzer" style="display:block;border:0;width:100%;max-width:600px;height:auto"></a>
</div>`;
}
const tekst = (t) => `${t}\n\nMet vriendelijke groeten,\nTimmy Diricx, Hoofdwijzer\n\nDe Fokwijzer, de wikigids voor en door paardenfokkers\n${CONTACT}\n${SITE()}\n\nDiLie BV, BE 1046.514.885`;

// titel wordt ge-escaped; inhoud en voet zijn HTML (escape gegevens van gebruikers zelf).
function omhulsel(titel, inhoud, voet) {
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#F6F1E8;font-family:Arial,Helvetica,sans-serif;color:#1F2420">
<div style="max-width:600px;margin:0 auto;padding:24px"><div style="background:#ffffff;border:1px solid #E4DCCB;border-radius:12px;padding:24px">
<div style="font-family:Georgia,serif;letter-spacing:2px;color:#13302A;font-weight:700">DE FOKWIJZER</div>
<div style="font-size:11px;letter-spacing:1px;color:#B08A5A;margin-bottom:16px">EEN WIKIGIDS VOOR EN DOOR PAARDENFOKKERS</div>
<h1 style="font-family:Georgia,serif;font-size:22px;color:#13302A;margin:0 0 12px">${esc(titel)}</h1>${inhoud}
${handtekening()}</div>
<p style="font-size:12px;color:#6B6F66;margin:14px 4px">${voet}</p></div></body></html>`;
}

module.exports = { SITE, CONTACT, esc, knop, handtekening, tekst, omhulsel };
