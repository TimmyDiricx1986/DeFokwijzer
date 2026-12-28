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
  // Eén vaste knop. De accountknoppen in de kop worden pas later opgebouwd (en #artWho wordt dan weggehaald),
  // dus de knop wordt telkens opnieuw op zijn plaats gezet in plaats van opnieuw gemaakt.
  var uitgesteld = null, knop = null;
  function installKnop() {
    if (!knop) {
      knop = el("button", { type: "button", id: "fwInstall", class: "fw-lnk fw-install", hidden: "", text: "Installeer de app" });
      knop.addEventListener("click", function () {
        if (!uitgesteld) return;
        uitgesteld.prompt();
        uitgesteld.userChoice.then(function () { uitgesteld = null; knop.hidden = true; }, function () {});
      });
    }
    knop.hidden = !uitgesteld || standalone();
    var plek = document.querySelector("header.top .fw-acct:not(#artWho)") || document.querySelector("header.top .hdr-side");
    if (plek && knop.parentNode !== plek) plek.appendChild(knop);
    return knop;
  }
  var waker = null;
  function bewaak() {
    if (waker || !("MutationObserver" in window)) return;
    var kop = document.querySelector("header.top");
    if (!kop) return;
    waker = new MutationObserver(function () { if (uitgesteld && (!knop || !document.contains(knop) || !knop.closest(".fw-acct:not(#artWho)"))) installKnop(); });
    waker.observe(kop, { childList: true, subtree: true });
  }
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    if (standalone()) return;
    uitgesteld = e;
    installKnop();
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { installKnop(); bewaak(); });
    else bewaak();
  });
  window.addEventListener("appinstalled", function () {
    uitgesteld = null;
    if (knop) knop.hidden = true;
  });

  // ---------------------------------------------------------------- ingebouwde browser van Instagram, Facebook, TikTok, ...
  // Daar kan je geen app installeren. We tonen een balk met een knop om De Fokwijzer in de gewone browser te openen.
  var UA = navigator.userAgent || "";
  function inApp() {
    if (/Instagram/i.test(UA)) return "Instagram";
    if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(UA)) return "Facebook";
    if (/musical_ly|BytedanceWebview|TikTok/i.test(UA)) return "TikTok";
    if (/LinkedInApp/i.test(UA)) return "LinkedIn";
    if (/Snapchat/i.test(UA)) return "Snapchat";
    if (/Pinterest/i.test(UA)) return "Pinterest";
    return "";
  }
  var ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var android = /Android/i.test(UA);
  function inAppBalk() {
    var app = inApp();
    if (!app || standalone() || lees("fw-inapp") === "weg" || document.getElementById("fwInApp")) return;
    var url = location.href.replace(/#.*$/, "");
    var open = null;
    if (android) {
      var zonder = url.replace(/^https?:\/\//, "");
      open = "intent://" + zonder + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(url) + ";end";
    } else if (ios) {
      open = "x-safari-" + url;
    }
    var uitleg = ios
      ? "Je bekijkt De Fokwijzer in " + app + ". Wil je de app op je beginscherm? Open de site in Safari (via ··· en 'Openen in externe browser') en kies Deel, 'Zet op beginscherm'."
      : "Je bekijkt De Fokwijzer in " + app + ". Wil je de app installeren? Open de site in Chrome (via ⋮ en 'Openen in Chrome' of 'Openen in browser').";
    var sluit = el("button", { type: "button", class: "fw-ios-x", "aria-label": "Sluiten", title: "Sluiten", text: "×" });
    var kids = [el("img", { src: "/icons/icon-192.png", alt: "", width: "36", height: "36" }), el("span", { text: uitleg })];
    if (open) kids.push(el("a", { class: "fw-inapp-open", href: open, text: ios ? "Open in Safari" : "Open in Chrome" }));
    kids.push(sluit);
    var balk = el("div", { id: "fwInApp", class: "fw-ios-tip fw-inapp", role: "note" }, kids);
    sluit.addEventListener("click", function () { schrijf("fw-inapp", "weg"); balk.parentNode && balk.parentNode.removeChild(balk); });
    document.body.appendChild(balk);
  }

  // ---------------------------------------------------------------- tip voor iPhone en iPad (Safari)
  function iosSafari() {
    var ua = navigator.userAgent || "";
    var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return ios && /Safari/.test(ua) && !/FxiOS|OPiOS/.test(ua) && !inApp();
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
  function tips() { if (inApp()) inAppBalk(); else iosTip(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(tips, 1500); });
  else setTimeout(tips, 1500);
})();
