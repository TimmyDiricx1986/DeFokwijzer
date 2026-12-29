/* Storingspagina: de service worker toont ze op het adres dat de bezoeker opende.
   Kijkt om de paar seconden of de server terug is en laadt dan de gevraagde pagina. */
(function () {
  "use strict";
  // Rechtstreeks geopend (/storing.html): enkel tonen, niet herladen.
  var direct = location.pathname === "/storing.html";
  function open() { if (direct) location.replace("/"); else location.reload(); }
  document.getElementById("opnieuw").addEventListener("click", open);
  if (direct) return;
  var wacht = 5000;
  function kijk() {
    fetch("/api/me", { cache: "no-store" }).then(function (r) {
      if (r.ok) open(); else later();
    }, later);
  }
  function later() {
    setTimeout(kijk, wacht);
    wacht = Math.min(wacht * 1.3, 30000);
  }
  later();
})();
