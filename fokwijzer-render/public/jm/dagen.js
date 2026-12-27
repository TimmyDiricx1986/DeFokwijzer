/* /jm: vult het overzicht per dag aan met proeven waarvoor er vooraf geen startlijst was.
   Bron: de uitslagen per dag (systeem/jm-uitslag-<datum>), die een geplande taak elke avond aanvult. */
(function () {
  "use strict";
  var vak = document.querySelector(".jm-dagen"); if (!vak) return;
  var NAAM = { 26: "Zaterdag", 27: "Zondag", 28: "Maandag", 29: "Dinsdag", 30: "Woensdag" };
  function el(t, a, k) {
    var e = document.createElement(t);
    Object.keys(a || {}).forEach(function (n) { if (n === "text") e.textContent = a[n]; else e.setAttribute(n, a[n]); });
    (k || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function lees(id) { return fetch("/api/c/systeem/" + id).then(function (r) { return r.ok ? r.json() : { data: null }; }).then(function (j) { return j.data; }); }
  function dag(d) {
    var id = "jm-uitslag-2026-12-" + d;
    return lees(id).then(function (x) {
      if (!x) return [];
      var rest = [];
      for (var i = 2; i <= (x.delen || 1); i++) rest.push(lees(id + "-" + i));
      return Promise.all(rest).then(function (r) { return r.reduce(function (a, y) { return a.concat(y ? y.proeven : []); }, x.proeven); });
    }).catch(function () { return []; });
  }
  function minuten(t) { var m = /(\d+)[.:](\d+)/.exec(t || ""); return m ? m[1] * 60 + Number(m[2]) : 9999; }
  function kaart(d) {
    var h = document.getElementById("dag" + d);
    if (h) return h.closest(".jm-dag");
    var s = el("section", { class: "jm-dag " + (d % 2 ? "goud" : "rood"), "aria-labelledby": "dag" + d }, [
      el("h3", { id: "dag" + d }, [el("span", { class: "jm-bal", "aria-hidden": "true", text: String(d) }), el("span", { text: NAAM[d] + " " + d + " december" })])
    ]);
    // Dagen in volgorde houden, ook als er al latere dagen op de pagina staan.
    var na = [].filter.call(vak.querySelectorAll("h3[id^=dag]"), function (x) { return Number(x.id.slice(3)) > d; })[0];
    vak.insertBefore(s, na ? na.closest(".jm-dag") : null);
    return s;
  }
  // Blok van een arena binnen de dag: Christmas Arena eerst.
  function blok(k, naam) {
    var b = [].filter.call(k.querySelectorAll(".jm-arena"), function (x) { return x.dataset.arena === naam; })[0];
    if (b) return b;
    b = el("div", { class: "jm-arena", "data-arena": naam }, [el("h4", { text: naam })]);
    k.insertBefore(b, naam === "Christmas Arena" ? k.querySelector(".jm-arena") : null);
    return b;
  }
  // Kaart zonder arenablokken (arena enkel onder de datum): omzetten.
  [].forEach.call(vak.querySelectorAll(".jm-dag"), function (k) {
    var sm = k.querySelector("h3 small");
    if (k.querySelector(".jm-arena") || !sm) return;
    var rijen = [].slice.call(k.querySelectorAll("a")), b = blok(k, sm.textContent.trim());
    rijen.forEach(function (a) { b.appendChild(a); });
    sm.remove();
  });
  Promise.all([26, 27, 28, 29, 30].map(function (d) { return dag(d).then(function (p) { return [d, p]; }); })).then(function (alle) {
    alle.forEach(function (dp) {
      if (!dp[1].length) return;
      var k = kaart(dp[0]);
      dp[1].forEach(function (p) {
        // Proef die al als "startlijst volgt" op de pagina stond: de uitslag neemt haar plaats in.
        [].forEach.call(k.querySelectorAll("[data-code]"), function (r) { if (r.dataset.code === String(p.code)) r.remove(); });
        var naar = "/jm/uitslagen#" + encodeURIComponent(p.code), er = p.pagina && k.querySelector('a[href="/jm/' + p.pagina + '"]');
        var knop = el("a", { class: "jm-uitslag", href: naar, text: "Uitslag", "aria-label": "Uitslag van " + p.naam });
        var rij = el("div", { class: "jm-rij" });
        if (er) { er.parentNode.insertBefore(rij, er); rij.appendChild(er); rij.appendChild(knop); return; }
        var g = p.rijen.map(function (r) { return r.g; }), wat = [g.indexOf("merrie") >= 0 && "merries", g.indexOf("hengst") >= 0 && "hengsten"].filter(Boolean).join(" en ");
        rij.appendChild(el("a", { href: naar }, [
          el("time", { text: p.uur }),
          el("span", {}, [el("b", { text: p.naam + (p.hoogte ? " " + p.hoogte : "") }), el("small", { text: wat || "enkel ruinen" })]),
          el("i", { "aria-hidden": "true", text: "›" })
        ]));
        rij.appendChild(knop);
        var b = blok(k, p.arena || "Andere arena");
        var later = [].filter.call(b.children, function (c) { var t = c.querySelector("time"); return t && minuten(t.textContent) > minuten(p.uur); })[0];
        b.insertBefore(rij, later || null);
      });
    });
  });
})();
