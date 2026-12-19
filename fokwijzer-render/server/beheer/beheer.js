// Beheer-dashboard (/beheer): haalt /api/beheer/overzicht op en tekent tegels, grafieken en lijsten.
(function () {
  "use strict";
  var nf = new Intl.NumberFormat("nl-BE");
  var SVG = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }
  function svg(tag, attrs) { var n = document.createElementNS(SVG, tag); Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
  function getal(v) { return v == null ? "—" : nf.format(v); }
  function kortDag(s) { return s ? new Date(String(s).slice(0, 10) + "T00:00:00Z").toLocaleDateString("nl-BE", { day: "numeric", month: "short", timeZone: "UTC" }) : "—"; }
  function tijd(s) { return new Date(s).toLocaleString("nl-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }

  // Tegel met een getal en een verschil (groen als het goed is, rood als het slecht is).
  function tegel(label, waarde, sub, verschil) {
    var s = el("div", { class: "s" });
    if (verschil != null) {
      var v = el("span", { class: verschil > 0 ? "bh-op" : verschil < 0 ? "bh-neer" : "", text: (verschil > 0 ? "+" : verschil < 0 ? "−" : "±") + nf.format(Math.abs(verschil)) });
      s.appendChild(v); s.appendChild(document.createTextNode(" " + (sub || "")));
    } else if (sub) s.textContent = sub;
    return el("div", { class: "bh-kaart bh-tegel" }, [el("div", { class: "l", text: label }), el("div", { class: "v", text: getal(waarde) }), s]);
  }
  function vul(id, kids) { var n = $(id); n.textContent = ""; kids.forEach(function (k) { n.appendChild(k); }); }

  // Staafgrafiek die de breedte van haar vak volgt, met een tooltip bij aanwijzen of aantikken.
  var grafieken = [];
  function staafgrafiek(id, rijen, xLabel, yWaarde, uitleg, eenheid) {
    grafieken = grafieken.filter(function (g) { return g.id !== id; });
    grafieken.push({ id: id, teken: teken });
    teken();
    function teken() {
      var vak = $(id); vak.textContent = "";
      if (!rijen.length) { vak.appendChild(el("p", { class: "bh-leeg", text: "Nog geen gegevens." })); return; }
      var W = Math.max(280, vak.clientWidth || 600), H = 190, pl = 30, pr = 18, pt = 12, pb = 24;
      var max = Math.max(4, rijen.reduce(function (a, r) { return Math.max(a, yWaarde(r)); }, 0));
      var stap = Math.pow(10, Math.floor(Math.log10(max))); if (max / stap < 3) stap /= 2; if (stap < 1) stap = 1;
      var top = Math.ceil(max / stap) * stap;
      var s = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": uitleg });
      for (var g = 0; g <= top; g += stap) {
        var y = pt + (H - pt - pb) * (1 - g / top);
        s.appendChild(svg("line", { x1: pl, x2: W - pr, y1: y, y2: y, class: "grid" }));
        var t = svg("text", { x: pl - 6, y: y + 4, "text-anchor": "end", class: "as" }); t.textContent = nf.format(g); s.appendChild(t);
      }
      var bw = (W - pl - pr) / rijen.length, gat = Math.min(6, bw * 0.25);
      var elke = Math.max(1, Math.ceil(rijen.length / Math.max(1, Math.floor((W - pl) / 58))));
      var tip = el("div", { class: "bh-tip" }); tip.hidden = true;
      rijen.forEach(function (r, i) {
        var h = (H - pt - pb) * (yWaarde(r) / top), x = pl + i * bw + gat / 2, w = Math.max(1, bw - gat);
        var staaf = svg("rect", { x: x, y: pt + (H - pt - pb) - h, width: w, height: h, rx: Math.min(3, w / 2), class: "staaf" });
        s.appendChild(staaf);
        var raak = svg("rect", { x: pl + i * bw, y: pt, width: bw, height: H - pt - pb, class: "raak" });
        var toon = function () {
          staaf.classList.add("aan"); tip.hidden = false;
          tip.textContent = xLabel(r) + ": " + nf.format(yWaarde(r)) + " " + eenheid;
          var px = (pl + i * bw + bw / 2) / W * vak.clientWidth;
          tip.style.left = Math.max(tip.offsetWidth / 2, Math.min(vak.clientWidth - tip.offsetWidth / 2, px)) + "px";
        };
        var weg = function () { staaf.classList.remove("aan"); tip.hidden = true; };
        raak.addEventListener("pointerenter", toon); raak.addEventListener("pointerdown", toon); raak.addEventListener("pointerleave", weg);
        s.appendChild(raak);
        if ((rijen.length - 1 - i) % elke === 0) {
          var lab = svg("text", { x: pl + i * bw + bw / 2, y: H - 6, "text-anchor": "middle", class: "as" }); lab.textContent = xLabel(r); s.appendChild(lab);
        }
      });
      vak.appendChild(s); vak.appendChild(tip);
    }
  }
  var wacht;
  window.addEventListener("resize", function () { clearTimeout(wacht); wacht = setTimeout(function () { grafieken.forEach(function (g) { g.teken(); }); }, 150); });

  function tabel(id, koppen, rijen, leeg) {
    var n = $(id); n.textContent = "";
    if (!rijen.length) { n.appendChild(el("p", { class: "bh-leeg", text: leeg || "Nog geen gegevens." })); return; }
    var t = el("table", { class: "bh-tabel" });
    t.appendChild(el("tr", {}, koppen.map(function (k, i) { return el("th", { text: k, class: i === koppen.length - 1 ? "n" : "" }); })));
    rijen.forEach(function (r) { t.appendChild(el("tr", {}, r.map(function (c, i) { return c && c.nodeType ? el("td", {}, [c]) : el("td", { text: String(c), class: i === r.length - 1 ? "n" : "" }); }))); });
    n.appendChild(el("div", { class: "bh-tabelwrap" }, [t]));
  }

  var ROL = { beheerder: "Beheerder", paardenbeheerder: "Paarden-beheerder", gebruiker: "Gebruiker" };
  var STATUS = { wachtrij: "In de wachtrij", goedgekeurd: "Goedgekeurd", afgekeurd: "Afgekeurd", te_controleren: "Te controleren", gecontroleerd: "Gecontroleerd", onbekend: "Zonder status" };
  var mooi = function (s) { var t = STATUS[s] || String(s).replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };

  function teken(d) {
    var b = d.bezoekers, db = d.database, g = d.gebruikers, gh = d.github;
    var w7 = b.perDag.slice(-7).reduce(function (a, r) { return a + r.bezoekers; }, 0);
    var wV = b.perDag.slice(-14, -7).reduce(function (a, r) { return a + r.bezoekers; }, 0);

    // Samenvatting in één zin.
    var z = $("bh-samenvatting"); z.textContent = "";
    var deel = function (t) { z.appendChild(document.createTextNode(t)); };
    var vet = function (v) { z.appendChild(el("b", { text: getal(v) })); };
    deel("De laatste 7 dagen telde de site "); vet(w7); deel(" bezoekers (opgeteld per dag), kwamen er "); vet(db.nieuw_7d); deel(" paarden bij en gingen er ");
    if (gh.fout) { deel("— wijzigingen live (GitHub laadde niet)."); } else { vet(gh.live_7d); deel(" wijzigingen live. De database telt nu "); vet(db.paarden); deel(" paarden."); }

    vul("bh-tegels-bezoekers", [
      tegel("Vandaag", b.vandaag.bezoekers, "unieke bezoekers"),
      tegel("Laatste 7 dagen", w7, "t.o.v. de 7 dagen ervoor", w7 - wV),
      tegel("Laatste 30 dagen", b.periode.bezoekers, "bezoekers, opgeteld per dag"),
      tegel("Pagina's bekeken", b.periode.paginas, "laatste 30 dagen"),
    ]);
    staafgrafiek("bh-grafiek-bezoekers", b.perDag, function (r) { return kortDag(r.dag); }, function (r) { return r.bezoekers; }, "Staafgrafiek van de unieke bezoekers per dag over de laatste 30 dagen", "bezoekers");
    tabel("bh-lijst-paarden", ["Paard", "Weergaven"], b.paarden.map(function (p) { return [p.naam, nf.format(p.n)]; }));
    tabel("bh-lijst-bronnen", ["Link", "Bezoeken"], (b.bronnen || []).map(function (o) { return ["?bron=" + o.naam, nf.format(o.n)]; }), "Nog niemand kwam binnen via een link met ?bron=.");

    vul("bh-tegels-database", [
      tegel("Paarden", db.paarden, nf.format(db.hengsten) + " hengsten · " + nf.format(db.merries) + " merries"),
      tegel("Nieuwe paarden, 7 dagen", db.nieuw_7d, "t.o.v. de 7 dagen ervoor", db.nieuw_7d - db.nieuw_vorige_7d),
      tegel("Paarden bijgewerkt", db.bijgewerkt_30d, "wijzigingen, laatste 30 dagen"),
      tegel("Partners", db.partners, nf.format(db.fokkers) + " fokkersprofielen"),
    ]);
    staafgrafiek("bh-grafiek-paarden", db.nieuwPerWeek, function (r) { return kortDag(r.week); }, function (r) { return r.n; }, "Staafgrafiek van het aantal nieuwe paarden per week over de laatste 12 weken", "nieuwe paarden");
    tabel("bh-lijst-aanvragen", ["Status", "Aantal"], db.aanvragen.map(function (r) { return [mooi(r.status), nf.format(r.n)]; }), "Geen aanvragen.");
    tabel("bh-lijst-status", ["Status", "Paarden"], db.perStatus.map(function (r) { return [mooi(r.status), nf.format(r.n)]; }));

    vul("bh-tegels-gebruikers", [
      tegel("Accounts", g.totaal, nf.format(g.partners) + " partners"),
      tegel("Nieuwe accounts", g.nieuw_30d, "laatste 30 dagen"),
      tegel("Actief", g.actief_30d, "ingelogd, laatste 30 dagen"),
    ]);
    staafgrafiek("bh-grafiek-gebruikers", g.nieuwPerWeek, function (r) { return kortDag(r.week); }, function (r) { return r.n; }, "Staafgrafiek van het aantal nieuwe accounts per week over de laatste 12 weken", "nieuwe accounts");
    tabel("bh-lijst-rollen", ["Rol", "Accounts"], g.perRol.map(function (r) { return [ROL[r.role] || r.role, nf.format(r.n)]; }));

    var melding = $("bh-gh-melding");
    if (gh.fout) {
      melding.hidden = false; melding.textContent = "GitHub laadde niet: " + gh.fout;
      vul("bh-tegels-github", []); $("bh-github-details").hidden = true;
      return;
    }
    $("bh-github-details").hidden = false;
    melding.hidden = !gh.waarschuwing; melding.textContent = gh.waarschuwing || "";
    vul("bh-tegels-github", [
      tegel("Wijzigingen live, 7 dagen", gh.live_7d, "t.o.v. de 7 dagen ervoor", gh.live_7d - gh.live_vorige_7d),
      tegel("Commits, 7 dagen", gh.commits_7d, gh.laatsteCommit ? "laatste op " + kortDag(gh.laatsteCommit) : ""),
      tegel("Open pull requests", gh.open_prs, "wachten om live te gaan"),
    ]);
    staafgrafiek("bh-grafiek-github", gh.livePerWeek, function (r) { return kortDag(r.week); }, function (r) { return r.n; }, "Staafgrafiek van het aantal wijzigingen dat live ging per week over de laatste 8 weken", "wijzigingen");
    tabel("bh-lijst-prs", ["Wijziging", "Status", "Gemaakt"], gh.laatste.map(function (p) {
      var t = /^https:\/\//.test(p.url || "") ? el("a", { href: p.url, target: "_blank", rel: "noopener", text: "#" + p.nummer + " " + p.titel }) : document.createTextNode("#" + p.nummer + " " + p.titel);
      return [t, el("span", { class: "bh-label " + p.status, text: p.status === "live" ? "Live" : p.status === "open" ? "Open" : "Gesloten" }), kortDag(p.gemaakt)];
    }));
  }

  var knop = $("bh-vernieuw");
  function laad() {
    knop.disabled = true; knop.textContent = "Laden…";
    fetch("/api/beheer/overzicht", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) {
        if (r.status === 401 || r.status === 403) { location.reload(); throw new Error("Geen toegang meer."); }
        if (!r.ok) throw new Error("De server antwoordde " + r.status + ".");
        return r.json();
      })
      .then(function (d) { $("bh-fout").hidden = true; teken(d); $("bh-tijd").textContent = "Bijgewerkt " + tijd(d.bijgewerkt); })
      .catch(function (e) { var f = $("bh-fout"); f.hidden = false; f.textContent = "De cijfers konden niet laden. " + e.message; })
      .then(function () { knop.disabled = false; knop.textContent = "Vernieuwen"; });
  }
  knop.addEventListener("click", laad);
  laad();
})();
