"use strict";
// Toont een versleutelde pagina (inhoud.bin). De sleutel staat achter # in de link:
// dat deel gaat nooit naar de server en staat niet in deze repository.
async function uitNaam(naam) {
  try {
    const k = await (await fetch("/voorstel/kort.json", { cache: "no-cache" })).json();
    const b = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
    const basis = await crypto.subtle.importKey("raw", new TextEncoder().encode(naam), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: b(k.zout), iterations: k.rondes }, basis, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b(k.iv) }, key, b(k.data)));
  } catch (_) { return ""; }
}
(async () => {
  const meld = (t) => { document.getElementById("melding").textContent = t; };
  // Korte link /voorstel/<naam>: de naam opent de sleutel in kort.json. De naam staat niet in deze repository.
  const naam = (location.pathname.match(/^\/voorstel\/([a-z0-9-]+)\/?$/i) || [])[1];
  const sleutel = location.hash.slice(1) || (naam ? await uitNaam(naam.toLowerCase()) : "");
  if (naam && !sleutel) return meld("Deze link klopt niet. Kijk na of je de volledige link gebruikt.");
  if (!sleutel) return meld("Deze pagina is privé. Gebruik de volledige link die je kreeg.");
  let doos;
  try {
    const r = await fetch("/voorstel/inhoud.bin", { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    doos = new Uint8Array(await r.arrayBuffer());
  } catch (_) { return meld("De pagina kon niet geladen worden. Probeer het opnieuw."); }
  try {
    const ruw = Uint8Array.from(atob(sleutel.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", ruw, "AES-GCM", false, ["decrypt"]);
    const plat = await crypto.subtle.decrypt({ name: "AES-GCM", iv: doos.slice(0, 12) }, key, doos.slice(12));
    const p = JSON.parse(new TextDecoder().decode(plat));
    const stijl = new CSSStyleSheet();
    stijl.replaceSync(p.css);
    document.adoptedStyleSheets = [stijl];
    document.title = p.titel;
    document.body.innerHTML = p.html;
  } catch (_) { meld("Deze link klopt niet. Kijk na of je de volledige link gebruikt."); }
})();
addEventListener("hashchange", () => location.reload());
