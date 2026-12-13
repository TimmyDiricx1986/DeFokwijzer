/* De Fokwijzer als app: service worker, melding bij een nieuwe versie, knop "Installeer de app" en een tip voor iPhone/iPad. */
(function () {
  "use strict";
  var standalone = function () {
    try { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (_) { return false; }
  };
  var lees = function (k) { try { return localStorage.getItem(k); } catch (_) { return null; } };
  var schrijf = function (k, v) { try { localStorage.setItem(k, v); } catch (_) {} };
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }

  // ---------------------------------------------------------------- service worker en nieuwe versie
  var herladen = false;
  function toonNieuweVersie(reg) {
    if (document.getElementById("fwUpdate") || !reg.waiting) return;
    var knop = el("button", { type: "button", class: "fw-update-btn", text: "Vernieuwen" });
    var balk = el("div", { id: "fwUpdate", class: "fw-update", role: "status" }, [el("span", { text: "Nieuwe versie beschikbaar" }), " ", knop]);
    knop.addEventListener("click", function () {
      herladen = true; knop.disabled = true;
      if (reg.waiting) reg.waiting.postMessage({ type: "VERNIEUWEN" }); else location.reload();
    });
    document.body.insertBefore(balk, document.body.firstChild);
  }
  var veilig = location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1";
  if ("serviceWorker" in navigator && veilig) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).then(function (reg) {
        if (reg.waiting && navigator.serviceWorker.controller) toonNieuweVersie(reg);
        reg.addEventListener("updatefound", function () {
          var w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) toonNieuweVersie(reg);
          });
        });
        // Bij een app die lang openstaat: af en toe naar een nieuwe versie kijken.
        setInterval(function () { reg.update().catch(function () {}); }, 60 * 60e3);
      }).catch(function () {});
      navigator.serviceWorker.addEventListener("controllerchange", function () { if (herladen) location.reload(); });
    });
  }

  // ---------------------------------------------------------------- knop "Installeer de app" (Android, Chrome, Edge)
  var uitgesteld = null;
  function installKnop() {
    var b = document.getElementById("fwInstall");
    if (!b) {
      b = el("button", { type: "button", id: "fwInstall", class: "fw-lnk fw-install", hidden: "", text: "Installeer de app" });
      b.addEventListener("click", function () {
        if (!uitgesteld) return;
        uitgesteld.prompt();
        uitgesteld.userChoice.then(function () { uitgesteld = null; b.hidden = true; }, function () {});
      });
    }
    // In het menu bovenaan, bij de accountknoppen (die later geladen worden).
    var plek = document.querySelector("header.top .fw-acct") || document.querySelector("header.top .hdr-side");
    if (plek && b.parentNode !== plek) plek.appendChild(b);
    return b;
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    if (standalone()) return;
    uitgesteld = e;
    installKnop().hidden = false;
    // De accountknoppen komen pas na het laden: zet de knop dan opnieuw op zijn plaats.
    var tries = 0, t = setInterval(function () { installKnop(); if (++tries > 20 || document.querySelector("header.top .fw-acct #fwInstall")) clearInterval(t); }, 500);
  });
  window.addEventListener("appinstalled", function () {
    uitgesteld = null;
    var b = document.getElementById("fwInstall");
    if (b) b.hidden = true;
  });

  // ---------------------------------------------------------------- tip voor iPhone en iPad (Safari)
  function iosSafari() {
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  }
  function iosTip() {
    if (!iosSafari() || standalone() || lees("fw-ios-tip") === "weg" || document.getElementById("fwIosTip")) return;
    var sluit = el("button", { type: "button", class: "fw-ios-x", "aria-label": "Sluiten", title: "Sluiten", text: "×" });
    var tip = el("div", { id: "fwIosTip", class: "fw-ios-tip", role: "note" }, [
      el("img", { src: "/icons/icon-192.png", alt: "", width: "36", height: "36" }),
      el("span", { text: "Zet De Fokwijzer op je beginscherm: tik op Deel en kies 'Zet op beginscherm'." }),
      sluit,
    ]);
    sluit.addEventListener("click", function () { schrijf("fw-ios-tip", "weg"); tip.parentNode && tip.parentNode.removeChild(tip); });
    document.body.appendChild(tip);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(iosTip, 1500); });
  else setTimeout(iosTip, 1500);
})();
