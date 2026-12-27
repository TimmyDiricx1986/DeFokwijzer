/* Proefpagina's van Jumping Mechelen (/jm/<proef>): tik een paard aan en zie met wie het past.
   Alle scores zijn vooraf berekend met de matchfunctie van De Fokwijzer en staan in de pagina zelf,
   zodat dit ook werkt bij zwak bereik in de zaal. */
(function () {
  "use strict";
  var D = JSON.parse(document.getElementById("jpData").textContent);
  var main = document.querySelector("main.jp"), dlg = document.getElementById("jpDlg"), uit = document.getElementById("jpIn");
  var proef = main.getAttribute("data-proef");
  function el(t, a, k) {
    var e = document.createElement(t);
    Object.keys(a || {}).forEach(function (n) { if (n === "text") e.textContent = a[n]; else e.setAttribute(n, a[n]); });
    (k || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function plat(s) { return String(s).normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g, ""); }
  function komma(x) { return String(x).replace(".", ","); }

  // ---- filter
  var knoppen = [].slice.call(document.querySelectorAll(".jp-filter button"));
  function filter(f) {
    knoppen.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f === f)); });
    [].forEach.call(document.querySelectorAll(".jp-rij"), function (r) {
      var g = r.dataset.g;
      r.hidden = f !== "fok" && g !== f;
    });
  }
  knoppen.forEach(function (b) { b.addEventListener("click", function () { filter(b.dataset.f); }); });
  filter("fok");

  // ---- detail
  function toon(pl) {
    var p = D.p[pl]; if (!p) return;
    var merrie = p.g === "merrie", pool = merrie ? D.h : D.m;
    var rang = p.s.map(function (s, i) { return i; }).filter(function (i) { return p.s[i] >= 0; }).sort(function (a, b) { return p.s[b] - p.s[a]; });
    var top = rang.slice(0, 5), zaal = rang.filter(function (i) { return pool[i].z; }).slice(0, 5);
    var kies = el("select", { id: "jpKies" });
    function groep(lab, f) {
      var o = el("optgroup", { label: lab });
      pool.map(function (x, i) { return i; }).filter(function (i) { return p.s[i] !== -2 && f(pool[i]); })
        .sort(function (a, b) { return pool[a].n.localeCompare(pool[b].n, "nl"); })
        .forEach(function (i) { o.appendChild(el("option", { value: i, text: pool[i].n + " (" + pool[i].v + " x " + pool[i].mv + ")" })); });
      kies.appendChild(o);
    }
    groep("Ook op Jumping Mechelen", function (x) { return x.z; });
    groep(merrie ? "Andere hengsten met dekinfo" : "Andere merries uit De Fokwijzer", function (x) { return !x.z; });
    var res = el("div", { class: "jp-res", "aria-live": "polite" });
    function veulen(i) {
      var x = pool[i], s = p.s[i]; kies.value = String(i); res.textContent = "";
      var hengst = merrie ? x : p, m = merrie ? p : x;
      var link = "/?bron=jm-" + proef + "&hengst=" + encodeURIComponent(hengst.i) + "&merrie=" + encodeURIComponent(m.i);
      var feit = [];
      if (x.j) feit.push("geboren in " + x.j);
      if (x.l) feit.push("sprong zelf " + x.l);
      if (merrie && x.s) feit.push("dekstation: " + x.s);
      res.appendChild(el("div", { class: "jp-score" }, [
        el("div", { class: "jp-cijfer" }, s < 0 ? [el("b", { text: "–" }), el("span", { text: "afgeraden" })] : [el("b", { text: String(Math.round(s)) }), el("span", { text: "op 100" })]),
        el("div", {}, [el("b", { text: hengst.n + " x " + m.n }), el("span", { text: "Inteelt van het veulen: " + komma(p.c[i]) + "%" }), feit.length ? el("span", { text: x.n + ": " + feit.join(", ") }) : null])
      ]));
      if (p.w[i]) res.appendChild(el("p", { class: "jp-let", text: p.w[i] }));
      res.appendChild(el("dl", { class: "jp-stam" }, [
        el("dt", { text: "Vader" }), el("dd", { text: hengst.n + " (" + hengst.v + " x " + hengst.mv + ")" }),
        el("dt", { text: "Moeder" }), el("dd", { text: m.n + " (" + m.v + " x " + m.mv + ")" })
      ]));
      res.appendChild(el("a", { class: "jm-btn", href: link, text: "Bekijk dit virtueel veulen" }));
    }
    function rij(i, n) {
      var x = pool[i], b = el("button", { type: "button" }, [
        el("span", { class: "jp-nr", text: String(n + 1) }),
        el("span", { class: "jp-tekst" }, [el("b", { text: x.n }), el("span", { class: "jp-af", text: x.v + " x " + x.mv + (x.l ? " · " + x.l : "") })]),
        el("span", { class: "jp-pt", text: String(Math.round(p.s[i])) })
      ]);
      b.addEventListener("click", function () { veulen(i); res.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); });
      return el("li", { class: "jp-rij" }, [b]);
    }
    uit.textContent = "";
    var dicht = el("button", { type: "button", class: "jp-dicht", "aria-label": "Sluiten", text: "×" });
    dicht.addEventListener("click", function () { dlg.close(); });
    kies.addEventListener("change", function () { veulen(Number(kies.value)); });
    [
      el("div", { class: "jp-kop" }, [el("div", {}, [el("h2", { id: "jpNaam", text: p.n }), el("p", { text: (merrie ? "Merrie" : "Hengst") + " · " + p.v + " x " + p.mv })]), dicht]),
      el("label", { class: "jp-lab", for: "jpKies", text: merrie ? "Kies zelf een hengst" : "Kies zelf een merrie" }), kies, res,
      el("h3", { text: merrie ? "Beste hengsten voor haar" : "Beste merries voor hem" }), el("ol", { class: "jp-lijst" }, top.map(rij)),
      zaal.length ? el("h3", { text: merrie ? "Hengsten op Jumping Mechelen" : "Merries op Jumping Mechelen" }) : null,
      zaal.length ? el("ol", { class: "jp-lijst" }, zaal.map(rij)) : null,
      merrie ? null : el("a", { class: "jm-btn licht", href: "/?bron=jm-" + proef + "&hengst=" + encodeURIComponent(p.i), text: "Zet hem naast je eigen merrie" })
    ].forEach(function (k) { if (k) uit.appendChild(k); });
    if (top.length) veulen(top[0]);
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }
  document.querySelector(".jp-lijst").addEventListener("click", function (e) { var b = e.target.closest("button[data-p]"); if (b) { toon(b.dataset.p); try { history.replaceState(null, "", "#" + b.dataset.p); } catch (_) {} } });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", function () { try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {} });
  if (/^#\d+$/.test(location.hash)) toon(location.hash.slice(1));

  // ---- uitslag erbij zodra die er is (document systeem/jm-uitslag-<datum>, zie uitslagen.js)
  ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"].forEach(function (d) {
    function lees(id) { return fetch("/api/c/systeem/" + id).then(function (r) { return r.ok ? r.json() : { data: null }; }).then(function (j) { return j.data; }); }
    function verwerk(x) {
      ((x && x.proeven) || []).filter(function (p) { return p.pagina === proef; }).forEach(function (p) {
        var bij = {};
        p.rijen.forEach(function (r) { if (r.id && /^\d+$/.test(r.pl)) bij[r.id] = r.pl; });
        [].forEach.call(document.querySelectorAll("button[data-p]"), function (b) {
          var h = D.p[b.dataset.p], t = b.querySelector(".jp-tekst");
          if (h && t && bij[h.i]) t.appendChild(el("span", { class: "jp-plaats", text: "Uitslag: " + bij[h.i] + "e plaats" }));
        });
        // Merries en hengsten die wel startten maar niet op de startlijst stonden: onderaan erbij.
        var staat = {}, lijst = document.querySelector(".jp-lijst");
        Object.keys(D.p).forEach(function (k) { staat[D.p[k].i] = 1; staat[plat(D.p[k].n)] = 1; });
        // Paarden zonder combinaties die al op de startlijst stonden: de regel met hun uitslag komt in de plaats.
        var gestart = {}; p.rijen.forEach(function (r) { gestart[plat(r.n)] = 1; });
        [].forEach.call(lijst.querySelectorAll("li[data-n]"), function (li) { if (!li.querySelector("button") && gestart[plat(li.dataset.n)]) li.remove(); });
        p.rijen.forEach(function (r) {
          if ((r.g !== "merrie" && r.g !== "hengst") || (r.id && staat[r.id]) || staat[plat(r.n)]) return;
          var link = r.id && (r.sg === "merrie" || r.sg === "hengst"), num = /^\d+$/.test(r.pl);
          lijst.appendChild(el("li", { class: "jp-rij", "data-g": link ? r.sg : r.g }, [el(link ? "a" : "div", link ? { class: "ju-rij", href: "/?bron=jm-" + proef + "&" + r.sg + "=" + encodeURIComponent(r.id) } : { class: "ju-rij dof" }, [
            el("span", { class: "jp-nr", text: num ? r.pl + "e" : "–" }),
            el("span", { class: "jp-tekst" }, [el("b", { text: r.n }), r.r ? el("span", { class: "jp-ruiter", text: " " + r.r }) : null,
              el("span", { class: "jp-af", text: [r.v && r.mv ? r.v + " x " + r.mv : r.v, r.g + (r.j ? " " + r.j : "")].filter(Boolean).join(" · ") }),
              el("span", { class: "jp-plaats", text: num ? "Uitslag: " + r.pl + "e plaats" : r.pl === "EL" ? "Uitgesloten" : r.pl === "RT" ? "Opgegeven" : r.pl })]),
            el("span", { class: "jp-pijl", text: link ? "bekijk ›" : "nog niet in De Fokwijzer" })
          ])]));
        });
        knoppen.forEach(function (b) { if (b.getAttribute("aria-pressed") === "true") filter(b.dataset.f); });
        var sl = document.querySelector(".jm-slogan");
        if (sl) sl.insertAdjacentElement("afterend", el("a", { class: "jm-btn licht", href: "/jm/uitslagen#" + encodeURIComponent(p.code), text: "Bekijk de volledige uitslag" }));
      });
    }
    lees("jm-uitslag-" + d).then(function (x) {
      verwerk(x);
      for (var i = 2; x && i <= (x.delen || 1); i++) lees("jm-uitslag-" + d + "-" + i).then(verwerk);
    }).catch(function () {});
  });

  // Eén bezoek per sessie tellen (zelfde telling als ?bron= in de app).
  try {
    var b = (new URLSearchParams(location.search).get("bron") || "jm-" + proef).toLowerCase().replace(/[^a-z0-9_.\-]/g, "").slice(0, 40), k = "fw-bron-" + b;
    if (/^[a-z0-9]/.test(b) && !sessionStorage.getItem(k)) { sessionStorage.setItem(k, "1"); fetch("/api/stat", { method: "POST", headers: { "content-type": "application/json", "x-fokwijzer": "1" }, body: JSON.stringify({ t: "bron", v: b }), keepalive: true }).catch(function () {}); }
  } catch (_) {}
})();
