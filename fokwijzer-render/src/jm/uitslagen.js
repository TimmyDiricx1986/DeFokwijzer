/* Uitslagen van Jumping Mechelen (/jm/uitslagen). De gegevens staan per dag in het openbare document
   systeem/jm-uitslag-<datum> (en -2, -3 bij een grote dag); een geplande taak vult die elke avond aan via imports/. */
(function () {
  "use strict";
  var DAGEN = ["2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30"];
  var KORT = ["za 26", "zo 27", "ma 28", "di 29", "wo 30"];
  var balk = document.getElementById("juDagen"), uit = document.getElementById("juUit");
  var data = {}, dag = null, soort = "alle";
  function el(t, a, k) {
    var e = document.createElement(t);
    Object.keys(a || {}).forEach(function (n) { if (n === "text") e.textContent = a[n]; else e.setAttribute(n, a[n]); });
    (k || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function doc(id) {
    return fetch("/api/c/systeem/" + id).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) { return j.data; });
  }
  function laad(d) {
    return doc("jm-uitslag-" + d).then(function (x) {
      if (!x) return null;
      var rest = [];
      for (var i = 2; i <= (x.delen || 1); i++) rest.push(doc("jm-uitslag-" + d + "-" + i));
      return Promise.all(rest).then(function (r) {
        r.forEach(function (y) { if (y) x.proeven = x.proeven.concat(y.proeven); });
        return x;
      });
    });
  }
  function veilig(u) { return /^https:\/\/results\.hippodata\.de\//.test(u || "") ? u : ""; }
  function score(p, r) {
    if (!/^\d+$/.test(r.pl)) return r.pl === "EL" ? "uitgesloten" : r.pl === "RT" ? "opgegeven" : r.pl;
    var t = [];
    // Uitgesloten of opgegeven in de barrage of tweede ronde: geen strafpunten.
    function deel(s, tijd, lab) { if (s && isNaN(parseFloat(s))) { t.push((lab ? lab + " " : "") + (s === "EL" ? "uitgesloten" : s === "RT" ? "opgegeven" : s)); return; } if (s || tijd) t.push((lab ? lab + " " : "") + [s && String(parseFloat(s)).replace(".", ",") + " str.", tijd && tijd.replace(".", ",") + " s"].filter(Boolean).join(" · ")); }
    deel(r.s1, r.t1, p.tweede === "fase2" ? "fase 1:" : p.tweede === "ronde2" ? "ronde 1:" : "");
    deel(r.s2, r.t2, p.tweede === "fase2" ? "fase 2:" : p.tweede === "ronde2" ? "ronde 2:" : "barrage:");
    return t.join(", ");
  }
  function rij(p, r) {
    var fok = r.g === "merrie" || r.g === "hengst", linkt = fok && r.id && (r.sg === "merrie" || r.sg === "hengst");
    var af = [r.v && r.mv ? r.v + " x " + r.mv : r.v, [r.g || "geslacht onbekend", r.j, linkt && r.sg !== r.g ? "(in De Fokwijzer: " + r.sg + ")" : ""].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
    var tekst = el("span", { class: "jp-tekst" }, [
      el("b", { text: r.n }), r.r ? el("span", { class: "jp-ruiter", text: " " + r.r }) : null,
      el("span", { class: "jp-af", text: af }), el("span", { class: "ju-score", text: score(p, r) })
    ]);
    var kant = linkt ? "bekijk ›" : r.g === "ruin" ? "✂️ ruin, geen link" : fok && !r.id ? "nog niet in De Fokwijzer" : "geen link";
    var kern = [el("span", { class: "jp-nr", text: /^\d+$/.test(r.pl) ? r.pl + "e" : "–" }), tekst, el("span", { class: "jp-pijl", text: kant })];
    return el("li", { class: "jp-rij" }, [linkt ? el("a", { class: "ju-rij", href: "/?bron=jm-uitslagen&" + r.sg + "=" + encodeURIComponent(r.id) }, kern) : el("div", { class: "ju-rij dof" }, kern)]);
  }
  function toon() {
    [].forEach.call(balk.children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.d === dag)); });
    uit.textContent = "";
    var x = data[dag];
    if (!x) { uit.appendChild(el("p", { text: x === undefined ? "De uitslagen konden niet geladen worden. Probeer het straks opnieuw." : "Nog geen uitslagen voor deze dag. We vullen ze 's avonds aan." })); return; }
    x.proeven.forEach(function (p) {
      var rijen = p.rijen.filter(function (r) { return soort === "alle" || r.g === soort; });
      var kop = el("summary", {}, [el("b", { text: p.naam }), el("span", { text: [p.uur && p.uur + " uur", p.arena, p.hoogte, soort === "alle" ? rijen.length + " starts" : rijen.length + (soort === "merrie" ? (rijen.length === 1 ? " merrie" : " merries") : (rijen.length === 1 ? " hengst" : " hengsten"))].filter(Boolean).join(" · ") })]);
      var d = el("details", { class: "ju-proef", id: String(p.code) }, [kop]);
      d.appendChild(rijen.length ? el("ol", { class: "jp-lijst" }, rijen.map(function (r) { return rij(p, r); })) : el("p", { text: "Geen paarden in deze keuze." }));
      if (p.tweede === "fase2") d.appendChild(el("p", { class: "jm-tip", text: "De bron geeft één tijd per combinatie; die staat bij fase 2." }));
      if (veilig(p.url)) d.appendChild(el("p", {}, [el("a", { href: p.url, target: "_blank", rel: "noopener", text: "Uitslag op Longines Timing" })]));
      if (location.hash === "#" + p.code || x.proeven.length === 1) d.open = true;
      uit.appendChild(d);
    });
    if (x.geen && x.geen.length) uit.appendChild(el("p", { text: "Nog geen uitslag: " + x.geen.join(", ") + "." }));
    if (x.pony && x.pony.length) {
      uit.appendChild(el("h2", { text: "Ponyproeven" }));
      uit.appendChild(el("ul", {}, x.pony.map(function (p) { return el("li", {}, [veilig(p.url) ? el("a", { href: p.url, target: "_blank", rel: "noopener", text: p.naam }) : el("span", { text: p.naam })]); })));
    }
  }
  DAGEN.forEach(function (d, i) {
    var b = el("button", { type: "button", "data-d": d, text: KORT[i] });
    b.addEventListener("click", function () { dag = d; toon(); });
    balk.appendChild(b);
  });
  var knoppen = [].slice.call(document.querySelectorAll(".jp-filter button"));
  knoppen.forEach(function (b) {
    b.addEventListener("click", function () {
      soort = b.dataset.f;
      var open = [].filter.call(uit.querySelectorAll("details"), function (d) { return d.open; }).map(function (d) { return d.id; });
      knoppen.forEach(function (k) { k.setAttribute("aria-pressed", String(k === b)); });
      toon();
      open.forEach(function (id) { var d = document.getElementById(id); if (d) d.open = true; });
    });
  });
  Promise.all(DAGEN.map(function (d) { return laad(d).then(function (x) { data[d] = x; }, function () { data[d] = undefined; }); })).then(function () {
    var h = location.hash.slice(1), met = DAGEN.filter(function (d) { return data[d]; });
    var vraag = new URLSearchParams(location.search).get("dag");
    dag = (h && met.filter(function (d) { return data[d].proeven.some(function (p) { return p.code === h; }); })[0]) || (DAGEN.indexOf(vraag) >= 0 ? vraag : met[met.length - 1]) || DAGEN[0];
    toon();
    var doel = h && document.getElementById(h);
    if (doel) doel.scrollIntoView();
  });
  // Eén bezoek per sessie tellen (zelfde telling als ?bron= in de app).
  try {
    if (!sessionStorage.getItem("fw-bron-jm-uitslagen")) { sessionStorage.setItem("fw-bron-jm-uitslagen", "1"); fetch("/api/stat", { method: "POST", headers: { "content-type": "application/json", "x-fokwijzer": "1" }, body: JSON.stringify({ t: "bron", v: "jm-uitslagen" }), keepalive: true }).catch(function () {}); }
  } catch (_) {}
})();
