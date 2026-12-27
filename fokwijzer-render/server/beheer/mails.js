// Overzicht van de mails: hoogte van elk voorbeeld aanpassen en een voorbeeld naar jezelf sturen.
(function () {
  "use strict";
  function pas(f) { try { var d = f.contentDocument; if (d && d.body) f.style.height = Math.ceil(d.body.getBoundingClientRect().height) + "px"; } catch (_) {} }
  document.querySelectorAll(".bh-mailvak iframe").forEach(function (f) {
    f.addEventListener("load", function () { pas(f); });
    pas(f);
    if (window.ResizeObserver) new ResizeObserver(function () { pas(f); }).observe(f.parentNode);
  });
  document.querySelectorAll("[data-stuur]").forEach(function (b) {
    b.addEventListener("click", function () {
      var st = b.parentNode.querySelector(".bh-status");
      b.disabled = true; st.textContent = "Even geduld...";
      fetch("/api/mail/voorbeeld", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json", "x-fokwijzer": "1" }, body: JSON.stringify({ soort: b.getAttribute("data-stuur") }) })
        .then(function (r) { return r.json(); })
        .then(function (r) { st.textContent = r.ok ? "Verstuurd naar " + r.naar + ". Kijk ook in je spam." : r.fout || "Dat lukte niet."; }, function () { st.textContent = "Geen verbinding met de server."; })
        .then(function () { b.disabled = false; });
    });
  });
})();
