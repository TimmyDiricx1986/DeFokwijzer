/* De Fokwijzer: koppeling tussen de app en de eigen server.
   Biedt dezelfde functies die de app vroeger in Claude gebruikte (db, user, sample, downloads, mcp),
   plus inloggen, accountbeheer en wiki-geschiedenis. Alle tekst gaat via textContent (geen HTML-injectie). */
(function () {
  "use strict";
  var LEVEL = { anoniem: 0, gebruiker: 1, paardenbeheerder: 2, beheerder: 3, lezer: 1, bijdrager: 2 };
  var ROL_LABEL = { gebruiker: "Bijdrager", paardenbeheerder: "Fokwijzer-profiel", beheerder: "Beheerder", lezer: "Bijdrager", bijdrager: "Fokwijzer-profiel" };
  var ROL_UITLEG = {
    lezer: "Lezer: zoeken, stambomen en virtuele veulens bekijken. Daarvoor heb je geen account nodig.",
    gebruiker: "Bijdrager: vult de wiki aan met bronnen en opmerkingen en kan paarden aanvragen.",
    paardenbeheerder: "Fokwijzer-profiel: voegt paarden toe, beheert zijn eigen paarden en kan gegevens van andere paarden aanpassen.",
    beheerder: "Beheerder: beheert de hele site, gebruikers, partners en back-ups."
  };

  function api(method, url, body, signal) {
    return fetch(url, {
      method: method,
      credentials: "same-origin",
      headers: { "content-type": "application/json", "x-fokwijzer": "1" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: signal,
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok) {
          var e = new Error((j && j.fout) || "Fout " + r.status);
          e.status = r.status;
          e.code = (j && j.code) || (r.status === 401 ? "not_granted" : r.status === 403 ? "forbidden" : r.status === 429 ? "rate_limited" : "error");
          throw e;
        }
        return j;
      });
    }, function (err) {
      if (err && err.name === "AbortError") { var e = new Error("Gestopt."); e.code = "cancelled"; throw e; }
      var e2 = new Error("Geen verbinding met de server."); e2.code = "network"; throw e2;
    });
  }

  // ------------------------------------------------------------ sessie
  var me = api("GET", "/api/me").catch(function () { return { gebruiker: null, registratie: false, ai: false, taken: {} }; });
  me.then(function (m) {
    var rol = (m.gebruiker && m.gebruiker.rol) || "anoniem";
    document.documentElement.setAttribute("data-rol", rol);
  });

  // ------------------------------------------------------------ live updates
  var listeners = {};
  var es = null, hadError = false;
  function ensureStream() {
    if (es || typeof EventSource === "undefined") return;
    es = new EventSource("/api/stream");
    es.addEventListener("change", function (ev) {
      var d; try { d = JSON.parse(ev.data); } catch (_) { return; }
      (listeners[d.coll] || []).slice().forEach(function (f) { f(d.id); });
    });
    es.addEventListener("error", function () { hadError = true; });
    es.addEventListener("open", function () {
      if (!hadError) return;
      hadError = false;
      Object.keys(listeners).forEach(function (c) { listeners[c].slice().forEach(function (f) { f(null); }); });
    });
  }
  function sub(coll, fn) {
    ensureStream();
    (listeners[coll] = listeners[coll] || []).push(fn);
    return function () { listeners[coll] = (listeners[coll] || []).filter(function (x) { return x !== fn; }); };
  }

  // ------------------------------------------------------------ database
  var SEG = /^[A-Za-z0-9][A-Za-z0-9_.\-]{0,159}$/;
  function randomId() {
    var a = new Uint8Array(10); crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }
  function enc(s) { if (!SEG.test(s)) throw new Error("Ongeldig id."); return encodeURIComponent(s); }
  // Wat je zonder (voldoende) login niet mag lezen, wordt niet opgevraagd. De server controleert dit ook zelf.
  var READ = { aanvragen: 1, mijnstal: 2, bijlagen: 2, stamboomtests: 2, veiling_backlog: 3, partner_admin: 3, "systeem/instellingen": 3, "systeem/beveiliging": 3 };
  function readLevel(coll, id) { return READ[coll + "/" + id] || READ[coll] || 0; }
  function docSnap(id, data) { return { id: id, exists: data !== undefined, data: function () { return data; } }; }

  function docRef(coll, id) {
    var url = "/api/c/" + enc(coll) + "/" + enc(id);
    return {
      id: id,
      set: function (data) { return api("PUT", url, { data: data }).then(function () {}); },
      update: function (data) { return api("PATCH", url, { data: data }).then(function () {}); },
      delete: function () { return api("DELETE", url).then(function () {}); },
      get: function () {
        return me.then(function (m) {
          if (level(m) < readLevel(coll, id)) return docSnap(id, undefined);
          return api("GET", url).then(function (j) { return docSnap(id, j.data === null ? undefined : j.data); });
        });
      },
      onSnapshot: function (cb, onErr) {
        var alive = true, t = null;
        var load = function () {
          this.get().then(function (s) { if (alive) cb(s); }, function (e) { if (alive && onErr) onErr(e); });
        }.bind(this);
        load();
        var un = sub(coll, function (changed) { if (changed && changed !== id) return; clearTimeout(t); t = setTimeout(load, 150); });
        return function () { alive = false; un(); };
      },
    };
  }
  function collRef(coll) {
    return {
      doc: function (id) { return docRef(coll, id || randomId()); },
      onSnapshot: function (cb, onErr) {
        var alive = true, t = null;
        var load = function () {
          me.then(function (m) {
            if (level(m) < readLevel(coll)) return [];
            return api("GET", "/api/c/" + enc(coll));
          }).then(function (list) {
            if (alive) cb({ docs: list.map(function (x) { return docSnap(x.id, x.data); }), size: list.length });
          }, function (e) { if (alive && onErr) onErr(e); });
        };
        load();
        // Grote collecties (paarden) pas opnieuw ophalen als een reeks wijzigingen voorbij is, met hoogstens
        // één keer per 5 s tijdens een lange import. Zo blijft de browser licht tijdens imports.
        var groot = coll === "paarden", eerste = 0;
        var un = sub(coll, function () {
          clearTimeout(t);
          var nu = Date.now(); if (!eerste) eerste = nu;
          var wacht = groot ? (nu - eerste > 5000 ? 0 : 1500) : 300;
          t = setTimeout(function () { eerste = 0; load(); }, wacht);
        });
        return function () { alive = false; un(); };
      },
    };
  }
  var dbNs = {
    collection: collRef,
    doc: function (p) { var s = String(p).split("/"); return docRef(s[0], s[1]); },
  };

  // ------------------------------------------------------------ overige functies voor de app
  function level(m) { return LEVEL[(m.gebruiker && m.gebruiker.rol) || "anoniem"] || 0; }
  var userNs = me.then(function (m) {
    return {
      level: level(m),
      rol: (m.gebruiker && m.gebruiker.rol) || "anoniem",
      partner: !!(m.gebruiker && m.gebruiker.partner),
      id: function () { return Promise.resolve(m.gebruiker && m.gebruiker.id != null ? String(m.gebruiker.id) : ""); },
      can: function (p) { return Promise.resolve(p === "data.write" ? level(m) >= 2 : p === "wiki.write" ? level(m) >= 1 : false); },
    };
  });
  var sampleNs = {
    json: function (prompt, opts) {
      opts = opts || {};
      return api("POST", "/api/ai/json", { prompt: prompt, tier: opts.modelTier === "complex" ? "complex" : "standard", cache: opts.cache !== false }, opts.signal)
        .then(function (j) { return j.resultaat; });
    },
  };
  var downloadsNs = {
    save: function (o) {
      var blob = (o.data instanceof Blob && !o.mimeType) ? o.data : new Blob([o.data], { type: o.mimeType || (o.data && o.data.type) || "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = String(o.filename || "download").replace(/[^\w.\-]+/g, "_");
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      return Promise.resolve({ ok: true });
    },
  };
  var mcpNs = {
    callTool: function (server, tool, args) {
      var t = String((args && args.trigger_id) || "");
      var naam = t === "veilingmeester" ? "veilingmeester" : "verwerking";
      return api("POST", "/api/taak/" + naam, {});
    },
  };

  // Paarden aanvragen als pakket (max. 5 paarden per aanvraag, daglimiet per gebruiker, gecontroleerd door de server).
  window.fokwijzerAanvraag = {
    limiet: function () {
      return me.then(function (m) {
        if (level(m) < 1) { var e = new Error("Log in om een paard aan te vragen."); e.code = "not_granted"; throw e; }
        return api("GET", "/api/aanvraag/limiet");
      });
    },
    dien: function (paarden) { return api("POST", "/api/aanvraag", { paarden: paarden }); },
  };

  // Namen van gebruikers (enkel voor beheerders), om te tonen wie een aanvraag deed.
  window.fokwijzerGebruikers = {
    namen: function () { return api("GET", "/api/users").then(function (l) { var m = {}; (l || []).forEach(function (u) { m[String(u.id)] = u.name + (u.email ? " (" + u.email + ")" : ""); }); return m; }); },
  };
  // Bij een niet gevonden paard de aanvrager per mail om meer gegevens vragen (enkel beheerders).
  window.fokwijzerAanvraagMail = {
    vraagGegevens: function (id, b) { return api("POST", "/api/aanvragen/" + encodeURIComponent(id) + "/gegevens-vragen", b || {}); },
  };
  // Verslagen van de dierenarts (merriedossier) en herinneringen per mail.
  window.fokwijzerVerslag = {
    upload: function (b) { return api("POST", "/api/verslagen", b); },
    get: function (id) { return api("GET", "/api/verslagen/" + encodeURIComponent(id)).then(function (r) { return r.data; }); },
    weg: function (id) { return api("DELETE", "/api/verslagen/" + encodeURIComponent(id)); },
  };
  window.fokwijzerMail = {
    status: function () { return api("GET", "/api/mail/status"); },
    instellen: function (b) { return api("POST", "/api/mail/instellen", b); },
    opnieuw: function () { return api("POST", "/api/mail/opnieuw", {}); },
    test: function () { return api("POST", "/api/mail/test", {}); },
    stop: function () { return api("POST", "/api/mail/stop", {}); },
  };

  // Expertenraad: een aanvraag gaat in een wachtrij die één keer per uur verwerkt wordt.
  window.fokwijzerCouncil = {
    vraag: function (body) { return api("POST", "/api/council/aanvraag", body); },
  };

  window.claude = {
    use: function (name) {
      if (name === "db") return Promise.resolve(dbNs);
      if (name === "user") return userNs;
      if (name === "downloads") return Promise.resolve(downloadsNs);
      if (name === "sample") return me.then(function (m) {
        if (!m.ai || level(m) < 2) { var e = new Error("niet beschikbaar"); e.code = "sampling_disabled"; throw e; }
        return sampleNs;
      });
      if (name === "mcp") return me.then(function (m) {
        if (!m.taken || !(m.taken.verwerking || m.taken.veilingmeester) || level(m) < 2) { var e = new Error("niet ingesteld"); e.code = "niet_ingesteld"; throw e; }
        return mcpNs;
      });
      return Promise.reject(new Error("Onbekende functie"));
    },
  };

  // ------------------------------------------------------------ hulpfuncties voor de interface
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  function dialog(title, body) {
    var d = el("dialog", { class: "fw-dlg", "aria-label": title });
    var close = el("button", { class: "btn ghost", type: "button", text: "Sluiten" });
    close.addEventListener("click", function () { d.close(); });
    d.appendChild(el("div", { class: "fw-dlg-head" }, [el("h2", { text: title }), close]));
    d.appendChild(el("div", { class: "fw-dlg-body" }, [body]));
    d.addEventListener("close", function () { d.remove(); });
    document.body.appendChild(d);
    d.showModal();
    return d;
  }
  function field(label, type, name, extra) {
    var id = "fw-" + name + "-" + Math.random().toString(36).slice(2, 7);
    var inp = el("input", Object.assign({ id: id, type: type, name: name, required: "required" }, extra || {}));
    return { wrap: el("div", { class: "field" }, [el("label", { class: "label", for: id, text: label }), inp]), input: inp };
  }
  function status() { return el("div", { class: "status", role: "status" }); }
  function fail(st, e) { st.className = "status err"; st.textContent = e.message || "Er ging iets mis."; }

  // ------------------------------------------------------------ inloggen en registreren
  function loginDialog(m, mode, kiesPb, kiesPartner) {
    var form = el("form", { class: "stack", novalidate: "novalidate" });
    var reg = mode === "registreren";
    var fName = field("Naam", "text", "naam", { autocomplete: "name", maxlength: "60" });
    var fMail = field("E-mailadres", "email", "email", { autocomplete: "email", maxlength: "254" });
    var fPw = field(reg ? "Wachtwoord (minstens 12 tekens)" : "Wachtwoord", "password", "password", { autocomplete: reg ? "new-password" : "current-password", maxlength: "200" });
    if (reg) form.appendChild(fName.wrap);
    form.appendChild(fMail.wrap);
    form.appendChild(fPw.wrap);
    var keuze = null;
    if (reg) {
      keuze = el("fieldset", { class: "fw-rolkeuze" }, [el("legend", { text: "Wat wil je doen op De Fokwijzer?" })]);
      [["gebruiker", "Bijdrager", "Bronnen en opmerkingen aanvullen en paarden aanvragen. Meteen actief."],
       ["paardenbeheerder", "Fokwijzer-profiel", "Je eigen paarden toevoegen en beheren, en gegevens van andere paarden aanpassen. Ook meteen actief."]].forEach(function (o, i) {
        var id = "fw-rol-" + o[0];
        var r = el("input", { type: "radio", name: "fw-rol", id: id, value: o[0] });
        if ((i === 1) === !!kiesPb) r.checked = true;
        keuze.appendChild(el("label", { class: "fw-rol", for: id }, [r, el("span", {}, [el("b", { text: o[1] }), el("span", { class: "small muted", text: o[2] })])]));
      });
      form.appendChild(keuze);
      var pid = "fw-partner-" + Math.random().toString(36).slice(2, 7);
      var pchk = el("input", { type: "checkbox", id: pid, name: "fw-partner" });
      if (kiesPartner) pchk.checked = true;
      form.appendChild(el("label", { class: "fw-rol fw-partnerkeuze", for: pid }, [pchk, el("span", {}, [el("b", { text: "Ik wil ook partner worden" }), el("span", { class: "small muted", text: "Zet je bedrijf of dienst in de kijker op De Fokwijzer, met je logo bij je hengsten, in de kop of onderaan. Voorlopig gratis. Kan ook later, op de pagina Partners." })])]));
      form.appendChild(el("p", { class: "small muted", text: "Alleen lezen? Daarvoor heb je geen account nodig." }));
    }
    var st = status();
    var btn = el("button", { class: "btn", type: "submit", text: reg ? "Account maken" : "Inloggen" });
    form.appendChild(el("div", { class: "row" }, [btn]));
    form.appendChild(st);
    if (!reg) {
      var vg = el("button", { class: "btn ghost fw-link", type: "button", text: "Wachtwoord vergeten?" });
      vg.addEventListener("click", function () { d.close(); vergetenDialog(fMail.input.value); });
      form.appendChild(vg);
    }
    if (m.registratie) {
      var sw = el("button", { class: "btn ghost fw-link", type: "button", text: reg ? "Ik heb al een account" : "Nog geen account? Maak er een" });
      sw.addEventListener("click", function () { d.close(); loginDialog(m, reg ? "inloggen" : "registreren"); });
      form.appendChild(sw);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      btn.disabled = true; st.className = "status"; st.textContent = "Even geduld...";
      var body = reg ? { naam: fName.input.value, name: fName.input.value, email: fMail.input.value, password: fPw.input.value, rol: keuze.querySelector("input:checked").value === "paardenbeheerder" ? "paardenbeheerder" : "gebruiker", partner: !!form.querySelector("input[name=fw-partner]:checked") } : { email: fMail.input.value, password: fPw.input.value };
      api("POST", reg ? "/api/auth/register" : "/api/auth/login", body).then(function () { location.reload(); }, function (err) { btn.disabled = false; fail(st, err); });
    });
    var d = dialog(reg ? "Account maken" : "Inloggen", form);
    (reg ? fName : fMail).input.focus();
  }

  // Wachtwoord vergeten: de server stuurt een link per mail (het antwoord is altijd hetzelfde, ook zonder account).
  function vergetenDialog(email) {
    var form = el("form", { class: "stack", novalidate: "novalidate" });
    var fMail = field("E-mailadres", "email", "email", { autocomplete: "email", maxlength: "254" });
    fMail.input.value = email || "";
    var st = status();
    var btn = el("button", { class: "btn", type: "submit", text: "Stuur me een link" });
    [el("p", { class: "small muted", style: "margin:0", text: "Vul het e-mailadres van je account in. Je krijgt een mail met een link om een nieuw wachtwoord te kiezen." }), fMail.wrap, el("div", { class: "row" }, [btn]), st].forEach(function (x) { form.appendChild(x); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!fMail.input.value.trim() || !fMail.input.checkValidity()) return fail(st, new Error("Vul een geldig e-mailadres in."));
      btn.disabled = true; st.className = "status"; st.textContent = "Even geduld...";
      api("POST", "/api/auth/wachtwoord-vergeten", { email: fMail.input.value }).then(function () {
        st.className = "status ok"; st.textContent = "Als er een account is met dit adres, krijg je zo een mail met een link. Kijk ook in je spam.";
      }, function (err) { btn.disabled = false; fail(st, err); });
    });
    dialog("Wachtwoord vergeten", form);
    fMail.input.focus();
  }

  function passwordDialog() {
    var form = el("form", { class: "stack", novalidate: "novalidate" });
    var fOld = field("Huidig wachtwoord", "password", "oud", { autocomplete: "current-password" });
    var fNew = field("Nieuw wachtwoord (minstens 12 tekens)", "password", "nieuw", { autocomplete: "new-password" });
    var st = status();
    var btn = el("button", { class: "btn", type: "submit", text: "Wijzigen" });
    [fOld.wrap, fNew.wrap, el("div", { class: "row" }, [btn]), st].forEach(function (x) { form.appendChild(x); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); btn.disabled = true;
      api("POST", "/api/auth/password", { oud: fOld.input.value, nieuw: fNew.input.value }).then(function () {
        st.className = "status ok"; st.textContent = "Je wachtwoord is gewijzigd. Andere sessies zijn afgemeld.";
      }, function (err) { btn.disabled = false; fail(st, err); });
    });
    dialog("Wachtwoord wijzigen", form);
  }

  // Gebruikersoverzicht op de Beheer-pagina (alleen beheerders).
  function usersPanel(m, root, onCount) {
    var st = status();
    var table = el("table", { class: "fw-users" });
    root.appendChild(el("p", { class: "small muted", text: [ROL_UITLEG.gebruiker, ROL_UITLEG.paardenbeheerder, ROL_UITLEG.beheerder].join(" ") }));
    var wrap = el("div", { class: "fw-users-wrap" }, [table]);
    root.appendChild(wrap); root.appendChild(st);
    function load() {
      api("GET", "/api/users").then(function (list) {
        list.sort(function (a, b) { return (b.aanvraag ? 1 : 0) - (a.aanvraag ? 1 : 0); });
        var open = list.filter(function (u) { return u.aanvraag; }).length;
        if (onCount) onCount(open, list.length);
        table.textContent = "";
        table.appendChild(el("tr", {}, ["Naam", "E-mail", "Rol", "Partner", "Laatst ingelogd", ""].map(function (h) { return el("th", { text: h }); })));
        list.forEach(function (u) {
          var sel = el("select", { "aria-label": "Rol van " + u.name });
          ["gebruiker", "paardenbeheerder", "beheerder"].forEach(function (r) { var o = el("option", { value: r, text: ROL_LABEL[r] }); if (r === u.role) o.selected = true; sel.appendChild(o); });
          function setRol(r, msg) { api("PATCH", "/api/users/" + u.id, { rol: r }).then(function () { st.className = "status ok"; st.textContent = msg || ("Rol van " + u.name + " gewijzigd. Dit geldt vanaf de volgende keer dat " + u.name + " inlogt."); load(); }, function (e) { fail(st, e); load(); }); }
          sel.addEventListener("change", function () { setRol(sel.value); });
          var pc = el("input", { type: "checkbox", "aria-label": u.name + " is partner" });
          pc.checked = !!u.partner;
          pc.addEventListener("change", function () { api("PATCH", "/api/users/" + u.id, { partner: pc.checked }).then(function () { st.className = "status ok"; st.textContent = u.name + (pc.checked ? " is nu partner." : " is geen partner meer.") + " Dit geldt vanaf de volgende keer dat " + u.name + " inlogt."; }, function (e) { fail(st, e); load(); }); });
          var del = el("button", { class: "btn danger", type: "button", text: "Verwijderen" });
          if (m.gebruiker && u.id === m.gebruiker.id) del.disabled = true;
          del.addEventListener("click", function () {
            if (!confirm("Account van " + u.name + " verwijderen?")) return;
            api("DELETE", "/api/users/" + u.id).then(load, function (e) { fail(st, e); });
          });
          var stal = el("button", { class: "btn ghost", type: "button", text: "Gegevens" });
          stal.addEventListener("click", function () { stalDialog(u); });
          table.appendChild(el("tr", {}, [el("td", { text: u.name }), el("td", { text: u.email }), el("td", {}, [sel]), el("td", {}, [pc]), el("td", { text: u.last_login ? new Date(u.last_login).toLocaleString("nl-BE") : "nooit" }), el("td", {}, [stal, del])]));
        });
      }, function (e) { fail(st, e); });
    }
    load();
    return load;
  }

  // ------------------------------------------------------------ alles wat een gebruiker invoerde (beheerder, enkel lezen)
  function stalDialog(u) {
    var box = el("div", { class: "stack fw-ug" });
    var st = status();
    st.textContent = "Laden...";
    box.appendChild(st);
    var uid = String(u.id);
    function opt(p) { return p.then(function (r) { return r; }, function () { return null; }); }
    function datum(v) { if (!v) return ""; var d = new Date(String(v).length <= 10 ? v + "T12:00:00" : v); return isNaN(d) ? String(v) : d.toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "numeric" }); }
    function h3(t) { box.appendChild(el("h3", { text: t })); }
    function leeg(t) { box.appendChild(el("p", { class: "small muted", text: t, style: "margin:0" })); }
    function tabel(koppen, rijen) {
      var tb = el("table", { class: "fw-users" });
      tb.appendChild(el("tr", {}, koppen.map(function (k) { return el("th", { text: k }); })));
      rijen.forEach(function (r) { tb.appendChild(el("tr", {}, r.map(function (c) { return el("td", {}, [c == null ? "" : c]); }))); });
      box.appendChild(el("div", { class: "fw-users-wrap" }, [tb]));
    }
    function lijst(pairs) {
      var dl = el("dl");
      pairs.forEach(function (p) { if (p[1] == null || p[1] === "" || p[1] === false) return; dl.appendChild(el("dt", { text: p[0] })); dl.appendChild(el("dd", { text: p[1] === true ? "ja" : String(p[1]) })); });
      if (dl.childNodes.length) box.appendChild(dl);
    }
    function verslagKnop(v) {
      var b = el("button", { class: "linkbtn", type: "button", text: v.naam || "verslag" });
      b.addEventListener("click", function () {
        api("GET", "/api/verslagen/" + encodeURIComponent(v.id)).then(function (r) {
          var d = r && r.data; if (!d || !d.data) return;
          var w = window.open(); if (w) { w.document.title = d.naam || "Verslag"; var isPdf = /pdf/.test(d.type || ""); var n = w.document.createElement(isPdf ? "iframe" : "img"); n.src = d.data; n.style.cssText = isPdf ? "border:0;width:100%;height:100vh" : "max-width:100%"; w.document.body.style.margin = "0"; w.document.body.appendChild(n); }
        }, function (e) { fail(st, e); });
      });
      return b;
    }
    Promise.all([
      opt(api("GET", "/api/c/mijnstal/" + encodeURIComponent(uid))),
      api("GET", "/api/c/paarden"),
      opt(api("GET", "/api/c/fokkers/" + encodeURIComponent(uid))),
      opt(api("GET", "/api/c/mailinst/" + encodeURIComponent(uid))),
      opt(api("GET", "/api/c/aanvragen")),
      opt(api("GET", "/api/c/councilvragen")),
    ]).then(function (r) {
      var d = (r[0] && r[0].data) || {}, naam = {}, eigen = [];
      (r[1] || []).forEach(function (p) { var x = p.data || {}; naam[p.id] = x.naam || p.id; if (x.eigenaar_id != null && String(x.eigenaar_id) === uid) eigen.push(x.naam || p.id); });
      var nm = function (id) { return naam[id] || id; };
      var SO = window.FW_SOORTEN || {};
      st.textContent = "";
      box.appendChild(el("p", { class: "small muted", style: "margin:0", text: "Enkel lezen. " + (u.email || "") + (u.last_login ? ", laatst ingelogd op " + new Date(u.last_login).toLocaleString("nl-BE") : "") }));

      // Mijn stal
      h3("Mijn stal" + (d.naam ? ": " + d.naam : ""));
      var rol = d.rol || {};
      var hs = (d.hengsten || []).map(function (id) { return nm(id) + (rol[id] === "eigendom" ? " (in eigendom)" : rol[id] === "fokkerij" ? " (te gebruiken in fokkerij)" : ""); });
      var ms = (d.merries || []).map(nm);
      if (!hs.length && !ms.length && !eigen.length) leeg("Nog geen paarden in de stal.");
      else lijst([["Hengsten (" + hs.length + ")", hs.join(", ")], ["Merries (" + ms.length + ")", ms.join(", ")], ["Zelf toegevoegd (" + eigen.length + ")", eigen.join(", ")]]);

      // Merriedossier
      h3("Merriedossier");
      var dos = d.dossier || {}, mids = Object.keys(dos);
      if (!mids.length) leeg("Nog geen merriedossier.");
      mids.forEach(function (mid) {
        var x = dos[mid] || {}, info = (x && x.info) || {}, items = Array.isArray(x && x.items) ? x.items.slice() : [];
        box.appendChild(el("h4", { text: (x && x.naam) || nm(mid) }));
        lijst(Object.keys(info).map(function (k) { var l = k.replace(/_/g, " "); return [l.charAt(0).toUpperCase() + l.slice(1), info[k]]; }));
        if (!items.length) { leeg("Nog geen ingaven."); return; }
        var tot = items.reduce(function (a, it) { return a + (Number(it.bedrag) || 0) + (Number(it.dekgeld) || 0); }, 0);
        if (tot) lijst([["Kosten samen", "€ " + tot.toLocaleString("nl-BE", { maximumFractionDigits: 2 })]]);
        items.sort(function (a, b) { return (b.datum || "") < (a.datum || "") ? -1 : 1; });
        tabel(["Datum", "Soort", "Gegevens", "Verslag"], items.map(function (it) {
          var s = SO[it.soort] || { l: it.soort, v: [] };
          var delen = [];
          (s.v || []).forEach(function (v) {
            var k = v[0], val = it[k];
            if (k === "datum" || k === "tijd" || val == null || val === "" || val === false) return;
            if (v[2] === "sel" && v[3] && v[3][val] != null) val = v[3][val];
            if (v[2] === "date") val = datum(val);
            if (v[2] === "check") val = "ja";
            if (v[2] === "hengst") val = nm(val);
            delen.push(v[1] + ": " + val);
          });
          var vs = el("span");
          (it.verslagen || []).forEach(function (v, i) { if (i) vs.appendChild(document.createTextNode(", ")); vs.appendChild(verslagKnop(v)); });
          return [datum(it.datum) + (it.tijd ? ", " + it.tijd : ""), s.l || it.soort, delen.join("; "), vs];
        }));
      });

      // Combinaties en virtuele veulens
      h3("Combinaties en virtuele veulens");
      var vv = d.veulens || [];
      if (!vv.length) leeg("Nog geen bewaarde combinaties.");
      else tabel(["Naam", "Hengst x merrie", "Notitie", "Bewaard"], vv.map(function (v) {
        return [v.naam || "", (nm(v.s) || v.s_naam || "?") + " x " + (nm(v.m) || v.m_naam || "?"), v.notitie || "", datum(v.gemaakt_op)];
      }));

      // Fokkersprofiel
      h3("Fokkersprofiel");
      var f = r[2] && r[2].data;
      if (!f) leeg("Geen fokkersprofiel gepubliceerd.");
      else lijst([["Stal", f.stalnaam], ["Contactpersoon", f.naam], ["Plaats", [f.plaats, f.land].filter(Boolean).join(", ")], ["E-mail", f.email], ["Telefoon", f.telefoon], ["Website", f.website], ["Over de fokkerij", f.over], ["Paarden van de stal tonen", f.toon_stal ? "ja" : "nee"], ["Bijgewerkt", datum(f.bijgewerkt)]]);

      // Herinneringen per mail
      h3("Herinneringen per mail");
      var mi = r[3] && r[3].data;
      if (!mi) leeg("Niet ingesteld.");
      else lijst([["E-mailadres", mi.email], ["Bevestigd", mi.bevestigd ? (mi.bevestigd_op ? datum(mi.bevestigd_op) : "ja") : "nog niet"], ["Dagen vooraf", mi.vooraf === 0 ? "op de dag zelf" : String(mi.vooraf)], ["Ook op de dag zelf", mi.dagzelf ? "ja" : "nee"], ["Actief", mi.actief === false ? "nee" : "ja"]]);

      // Aanvragen
      h3("Aanvragen (paard laten opzoeken)");
      var av = (r[4] || []).filter(function (x) { return x.data && x.data.aanvrager_id != null && String(x.data.aanvrager_id) === uid; });
      if (!av.length) leeg("Geen aanvragen.");
      else tabel(["Aangevraagd", "Paard", "Link", "Status"], av.sort(function (a, b) { return (b.data.aangevraagd_op || "") < (a.data.aangevraagd_op || "") ? -1 : 1; }).map(function (x) {
        var a = x.data, l = a.link ? el("a", { href: /^https?:\/\//.test(a.link) ? a.link : "https://" + a.link, target: "_blank", rel: "noopener", text: a.link.length > 40 ? a.link.slice(0, 40) + "..." : a.link }) : "";
        return [datum(a.aangevraagd_op), a.naam || "", l, a.status || ""];
      }));

      // Expertenraad
      h3("Expertenraad");
      var cv = (r[5] || []).filter(function (x) { return x.data && x.data.aanvrager_id != null && String(x.data.aanvrager_id) === uid; });
      if (!cv.length) leeg("Geen aanvragen bij de expertenraad.");
      else tabel(["Aangevraagd", "Hengst x merrie", "Status"], cv.map(function (x) {
        var a = x.data, g = a.gegevens || {};
        return [datum(a.aangevraagd_op), (a.hengst || (g.hengst && g.hengst.naam) || nm(a.hengst_id) || "?") + " x " + (a.merrie || (g.merrie && g.merrie.naam) || nm(a.merrie_id) || "?"), a.status || ""];
      }));
    }, function (e) { fail(st, e); });
    var dl = dialog("Gegevens van " + u.name, box);
    dl.classList.add("fw-wide");
  }

  // ------------------------------------------------------------ wiki-geschiedenis van een paard
  function historyDialog(id, canRestore) {
    var box = el("div", { class: "stack" });
    var st = status();
    box.appendChild(st);
    var list = el("ol", { class: "fw-hist" });
    box.appendChild(list);
    function fmt(v) { if (v == null) return "leeg"; var s = typeof v === "string" ? v : JSON.stringify(v); return s.length > 140 ? s.slice(0, 140) + "..." : s; }
    api("GET", "/api/history/paarden/" + encodeURIComponent(id)).then(function (rows) {
      if (!rows.length) { st.textContent = "Nog geen wijzigingen geregistreerd."; return; }
      rows.forEach(function (r) {
        var li = el("li");
        li.appendChild(el("div", {}, [el("b", { text: new Date(r.ts).toLocaleString("nl-BE") }), " · " + r.action + " door " + r.actor.replace(/\s*<[^>]*>$/, "")]));
        var b = r.before || {}, a = r.after || {};
        var keys = Object.keys(Object.assign({}, b, a)).filter(function (k) { return JSON.stringify(b[k]) !== JSON.stringify(a[k]); });
        if (keys.length) {
          var ul = el("ul", { class: "small" });
          keys.slice(0, 12).forEach(function (k) { ul.appendChild(el("li", { text: k + ": " + fmt(b[k]) + " → " + fmt(a[k]) })); });
          if (keys.length > 12) ul.appendChild(el("li", { text: "en nog " + (keys.length - 12) + " velden" }));
          li.appendChild(ul);
        }
        if (canRestore && r.after) {
          var rb = el("button", { class: "btn ghost", type: "button", text: "Deze versie terugzetten" });
          rb.addEventListener("click", function () {
            if (!confirm("Deze versie van het paard terugzetten?")) return;
            api("PUT", "/api/c/paarden/" + encodeURIComponent(id), { data: r.after }).then(function () { st.className = "status ok"; st.textContent = "Versie teruggezet."; }, function (e) { fail(st, e); });
          });
          li.appendChild(rb);
        }
        list.appendChild(li);
      });
    }, function (e) { fail(st, e); });
    dialog("Geschiedenis", box);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest('[data-act="hist"]');
    if (b) { e.preventDefault(); me.then(function (m) { historyDialog(b.getAttribute("data-id"), level(m) >= 2); }); }
  });

  // ------------------------------------------------------------ accountknoppen in de kop
  function mountAccount(m) {
    if (m.opslag && m.opslag.vast === false) {
      var wb = el("div", { class: "fw-warn-disk", role: "alert" }, [el("b", { text: "Let op, beheerder: " }), "de database staat niet op een vaste schijf (" + m.opslag.pad + "). Bij elke nieuwe versie gaan alle paarden en accounts verloren. Koppel in Render een Disk op " + m.opslag.pad + " en maak nu een export."]);
      var hd = document.querySelector("header.top"); if (hd && hd.parentNode) hd.parentNode.insertBefore(wb, hd.nextSibling);
    }
    var side = document.querySelector("header.top .hdr-side") || document.querySelector("header.top");
    if (!side) return;
    var g = m.gebruiker;
    // De Claude-versie toont "Eigenaar - Beheerder"; op de website komt daar het echte account.
    var al = document.getElementById("adminLink");
    if (al && al.parentNode) al.parentNode.removeChild(al);
    if (!al) al = el("button", { type: "button", class: "fw-lnk", id: "adminLink", text: "Beheer" });
    var aw = document.getElementById("artWho");
    if (aw) aw.parentNode.removeChild(aw);
    function who() { return el("span", { class: "fw-who" }, [el("b", { text: g.naam }), " - " + (ROL_LABEL[g.rol] || g.rol) + (g.partner && g.rol !== "beheerder" ? " · Partner" : "")]); }
    function pwBtn() { var b = el("button", { class: "fw-lnk", type: "button", text: "Wachtwoord" }); b.addEventListener("click", passwordDialog); return b; }
    function outBtn() { var b = el("button", { class: "fw-lnk", type: "button", text: "Uitloggen" }); b.addEventListener("click", function () { api("POST", "/api/auth/logout", {}).then(function () { location.reload(); }); }); return b; }
    function inBtns(target) {
      var lb = el("button", { class: "fw-lnk strong", type: "button", text: "Inloggen" });
      lb.addEventListener("click", function () { loginDialog(m, "inloggen"); });
      target.appendChild(lb);
      if (m.registratie) {
        var rb = el("button", { class: "fw-lnk", type: "button", text: "Account maken" });
        rb.addEventListener("click", function () { loginDialog(m, "registreren"); });
        target.appendChild(rb);
      }
    }
    var box = el("div", { class: "fw-acct" });
    // Ook rechtsboven op de Beheer-pagina: wie is ingelogd, met in- en uitloggen.
    var acc = document.getElementById("adminAcct");
    if (acc) { acc.textContent = ""; acc.className = "fw-acct"; }
    if (g) {
      box.appendChild(who());
      if (g.rol === "beheerder") {
        if (al) box.appendChild(al);
        var ax = document.getElementById("adminExtra");
        if (ax && !ax.firstChild) {
          // Link naar het beheer-dashboard (/beheer): alle cijfers op één pagina.
          ax.appendChild(el("div", { class: "card", style: "margin-bottom:12px" }, [
            el("h3", { text: "Opvolging", style: "margin:0" }),
            el("p", { class: "small muted", style: "margin:6px 0 10px", text: "Bezoekers, database, gebruikers en ontwikkeling samen op één pagina. Enkel voor beheerders." }),
            el("a", { class: "btn", href: "/beheer", style: "display:inline-block;text-decoration:none", text: "Open het beheer-dashboard" })]));
          statsCard(ax);
          var acard = el("div", { class: "card", style: "margin-bottom:12px" }, [el("h3", { text: "AI-advies (council)", style: "margin:0" }), el("p", { class: "small muted", style: "margin:6px 0 10px", text: m.ai ? "Er is een API-sleutel ingesteld. Test of de sleutel en het model werken." : "Er is nog geen API-sleutel ingesteld (ANTHROPIC_API_KEY in Render)." })]);
          var ast = status();
          if (m.ai) {
            var ab = el("button", { class: "btn ghost", type: "button", text: "AI testen" });
            ab.addEventListener("click", function () { ab.disabled = true; ast.className = "status"; ast.textContent = "Even testen...";
              api("GET", "/api/ai/test").then(function (r) { ab.disabled = false; ast.className = "status " + (r.ok ? "ok" : "err"); ast.textContent = r.ok ? "AI werkt (model " + r.model + ")." : r.fout; }, function (e) { ab.disabled = false; fail(ast, e); }); });
            acard.appendChild(ab);
          }
          acard.appendChild(ast); ax.appendChild(acard);
          // Voorbeeldmails naar jezelf: zo zie je in je eigen mailbox hoe elke mail eruitziet.
          var mst = status();
          var msel = el("select", { "aria-label": "Welke mail" });
          [["welkom", "Welkomstmail (Fokwijzer-profiel)"], ["welkom_bijdrager", "Welkomstmail (Bijdrager)"], ["wachtwoord", "Wachtwoord vergeten"], ["aanvraag", "Paard toegevoegd"], ["gegevens", "Meer gegevens nodig"], ["bevestiging", "E-mailadres bevestigen"], ["herinnering", "Herinnering uit het merriedossier"]].forEach(function (o) { msel.appendChild(el("option", { value: o[0], text: o[1] })); });
          var mb = el("button", { class: "btn ghost", type: "button", text: "Stuur testmail" });
          mb.addEventListener("click", function () { mb.disabled = true; mst.className = "status"; mst.textContent = "Even geduld...";
            api("POST", "/api/mail/voorbeeld", { soort: msel.value }).then(function (r) { mb.disabled = false; mst.className = "status ok"; mst.textContent = "Testmail verstuurd naar " + r.naar + ". Kijk ook in je spam."; }, function (e) { mb.disabled = false; fail(mst, e); }); });
          ax.appendChild(el("div", { class: "card", style: "margin-bottom:12px" }, [el("h3", { text: "Mails testen", style: "margin:0" }), el("p", { class: "small muted", style: "margin:6px 0 10px", text: "Stuur een voorbeeld naar je eigen e-mailadres, met verzonnen gegevens. Gebruikers krijgen niets." }), el("div", { class: "row", style: "gap:8px" }, [msel, mb, el("a", { class: "btn ghost", href: "/beheer/mails", style: "text-decoration:none", text: "Bekijk alle mails" })]), mst]));
          var ucard = el("div", { class: "card", style: "margin-bottom:12px" });
          var h = el("h3", { text: "Gebruikers en rollen", style: "margin:0 0 6px" });
          ucard.appendChild(h); ax.appendChild(ucard);
          usersPanel(m, ucard, function (open, n) {
            h.textContent = "Gebruikers en rollen (" + n + ")";
          });
        }
      }
      box.appendChild(pwBtn()); box.appendChild(outBtn());
      if (acc) { acc.appendChild(el("span", { class: "muted", text: "Ingelogd als" })); acc.appendChild(who()); acc.appendChild(pwBtn()); acc.appendChild(outBtn()); }
    } else {
      inBtns(box);
      if (acc) inBtns(acc);
    }
    side.insertBefore(box, side.firstChild);
  }
  // Knoppen in de app (bv. op Mijn Fokwijzer): account maken, inloggen, Fokwijzer-profiel worden.
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-acct]");
    if (!b) return;
    e.preventDefault();
    var a = b.getAttribute("data-acct");
    me.then(function (m) {
      if (a === "inloggen") loginDialog(m, "inloggen");
      else if (a === "registreren" || a === "registreren-pb" || a === "registreren-partner") loginDialog(m, "registreren", a === "registreren-pb", a === "registreren-partner");
      else if (a === "word-partner") {
        b.disabled = true;
        api("POST", "/api/auth/partner", {}).then(function () { location.reload(); }, function (err) { b.disabled = false; var st = document.getElementById("ptStatus"); if (st) fail(st, err); });
      }
      else if (a === "word-pb") {
        b.disabled = true;
        api("POST", "/api/auth/word-paardenbeheerder", {}).then(function () { location.reload(); }, function (err) { b.disabled = false; var st = document.getElementById("pbStatus"); if (st) fail(st, err); });
      }
    });
  });
  // ------------------------------------------------------------ bezoekersstatistieken
  // Zonder cookies: de server maakt per dag een onomkeerbare code; beheerders en zoekmachines tellen niet mee.
  window.__fwTrack = function (t, v) {
    try { fetch("/api/stat", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "content-type": "application/json", "x-fokwijzer": "1" }, body: JSON.stringify({ t: t, v: v }) }).catch(function () {}); } catch (_) {}
  };
  var TAB_NAAM = { info: "Info", zoeken: "Zoeken", matches: "Beste matches", vergelijken: "Virtueel veulen", aanvragen: "Paard aanvragen", beheer: "Mijn Fokwijzer", partners: "Partners", admin: "Beheer", stam: "Stamlijnen", veilingen: "Veilingen" };
  var SVG = "http://www.w3.org/2000/svg";
  function svg(tag, attrs) { var n = document.createElementNS(SVG, tag); Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
  function fmtDag(d) { var p = d.split("-"); return parseInt(p[2], 10) + "/" + parseInt(p[1], 10); }
  function statsCard(root) {
    var card = el("div", { class: "card fw-stats", style: "margin-bottom:12px" });
    var head = el("div", { class: "fw-stats-head" }, [el("h3", { text: "Bezoekers", style: "margin:0" })]);
    // Per dag (7, 30 of 90 dagen) of per uur (24 uur, 3 dagen of 7 dagen, in Belgische tijd).
    var mode = el("div", { class: "fw-seg", role: "group", "aria-label": "Per dag of per uur" });
    var per = el("div", { class: "fw-seg", role: "group", "aria-label": "Periode" });
    var body = el("div");
    var perUur = false, dagen = 30, uren = 24;
    function knoppen() {
      per.textContent = "";
      (perUur ? [[24, "24 uur"], [72, "3 dagen"], [168, "7 dagen"]] : [[7, "7 dagen"], [30, "30 dagen"], [90, "90 dagen"]]).forEach(function (o) {
        var b = el("button", { type: "button", class: "fw-seg-b", "aria-pressed": String(o[0] === (perUur ? uren : dagen)), text: o[1] });
        b.addEventListener("click", function () { if (perUur) uren = o[0]; else dagen = o[0]; knoppen(); load(); });
        per.appendChild(b);
      });
    }
    [["dag", "Per dag"], ["uur", "Per uur"]].forEach(function (o) {
      var b = el("button", { type: "button", class: "fw-seg-b", "aria-pressed": String((o[0] === "uur") === perUur), text: o[1] });
      b.addEventListener("click", function () { perUur = o[0] === "uur"; mode.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); knoppen(); load(); });
      mode.appendChild(b);
    });
    knoppen();
    head.appendChild(el("div", { class: "fw-stats-ctl" }, [mode, per])); card.appendChild(head); card.appendChild(body);
    card.appendChild(el("p", { class: "small muted", style: "margin:10px 0 0", text: "Unieke bezoekers worden per dag geteld: wie op drie dagen langskomt, telt drie keer in de week. Beheerders en zoekmachines tellen niet mee. Geen cookies en geen IP-adressen; zichtbaar voor beheerders." }));
    root.appendChild(card);
    function tile(lab, val, sub) { return el("div", { class: "fw-tile" }, [el("div", { class: "fw-tile-l", text: lab }), el("div", { class: "fw-tile-v num", text: String(val) }), sub ? el("div", { class: "fw-tile-s", text: sub }) : null]); }
    var DAGN = ["zo", "ma", "di", "wo", "do", "vr", "za"];
    function uurLabel(k) { return parseInt(k.slice(11, 13), 10) + "u"; }
    function uurTip(k) { var d = new Date(k.slice(0, 10) + "T12:00:00Z"); var h = parseInt(k.slice(11, 13), 10); return DAGN[d.getUTCDay()] + " " + fmtDag(k.slice(0, 10)) + ", " + h + ":00 tot " + (h + 1) + ":00"; }
    function chart(rows, o) {
      o = o || {};
      var lab = o.label || function (r) { return fmtDag(r.dag); }, tipLab = o.tip || lab;
      var W = 760, H = 180, pl = 34, pr = 8, pt = 10, pb = 24;
      var max = Math.max(4, rows.reduce(function (a, r) { return Math.max(a, r.bezoekers); }, 0));
      var step = Math.pow(10, Math.floor(Math.log10(max))); var top = Math.ceil(max / step) * step; if (top / step < 3) { step = step / 2; }
      var s = svg("svg", { viewBox: "0 0 " + W + " " + H, class: "fw-chart", role: "img", "aria-label": o.aria || "Unieke bezoekers per dag" });
      for (var g = 0; g <= top; g += step) {
        var y = pt + (H - pt - pb) * (1 - g / top);
        s.appendChild(svg("line", { x1: pl, x2: W - pr, y1: y, y2: y, class: "fw-grid" }));
        var tl = svg("text", { x: pl - 6, y: y + 4, "text-anchor": "end", class: "fw-ax" }); tl.textContent = g; s.appendChild(tl);
      }
      var bw = (W - pl - pr) / rows.length, gap = Math.min(4, bw * 0.25);
      var tip = el("div", { class: "fw-tip", hidden: "hidden" });
      rows.forEach(function (r, i) {
        var h = (H - pt - pb) * (r.bezoekers / top), x = pl + i * bw + gap / 2, w = Math.max(1, bw - gap), y = pt + (H - pt - pb) - h;
        var rad = Math.min(4, w / 2);
        if (h > 0) s.appendChild(svg("path", { class: "fw-bar", d: "M" + x + "," + (y + h) + "V" + (y + rad) + "Q" + x + "," + y + " " + (x + rad) + "," + y + "H" + (x + w - rad) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + rad) + "V" + (y + h) + "Z" }));
        var hit = svg("rect", { x: pl + i * bw, y: pt, width: bw, height: H - pt - pb, class: "fw-hit" });
        hit.addEventListener("mouseenter", function () { tip.hidden = false; tip.textContent = ""; tip.appendChild(el("b", { text: tipLab(r) })); tip.appendChild(document.createTextNode(" · " + r.bezoekers + " bezoekers · " + r.paginas + " pagina's")); tip.style.left = ((pl + i * bw + bw / 2) / W * 100) + "%"; });
        hit.addEventListener("mouseleave", function () { tip.hidden = true; });
        s.appendChild(hit);
        var every = o.every || (rows.length > 31 ? 14 : rows.length > 8 ? 5 : 1);
        var toon = o.toon ? o.toon(r, i) : (rows.length - 1 - i) % every === 0;
        if (toon) { var t = svg("text", { x: pl + i * bw + bw / 2, y: H - 6, "text-anchor": "middle", class: "fw-ax" }); t.textContent = o.as ? o.as(r) : lab(r); s.appendChild(t); }
      });
      return el("div", { class: "fw-chart-wrap" }, [s, tip]);
    }
    function table(title, rows, kop) {
      var t = el("table", { class: "fw-users" });
      t.appendChild(el("tr", {}, [el("th", { text: kop }), el("th", { text: "Weergaven", style: "text-align:right" })]));
      rows.forEach(function (r) { t.appendChild(el("tr", {}, [el("td", { text: r[0] }), el("td", { text: String(r[1]), class: "num", style: "text-align:right" })])); });
      if (!rows.length) t.appendChild(el("tr", {}, [el("td", { colspan: "2", class: "small muted", text: "Nog geen gegevens." })]));
      return el("div", { class: "fw-stat-list" }, [el("div", { class: "label", text: title }), t]);
    }
    function loadUren() {
      api("GET", "/api/stats?uren=" + uren).then(function (r) {
        body.textContent = "";
        var dr = r.drukst && r.drukst.bezoekers ? r.drukst : null;
        body.appendChild(el("div", { class: "fw-tiles" }, [
          tile("Dit uur", r.ditUur ? r.ditUur.bezoekers : 0, "unieke bezoekers"),
          tile("Drukste uur", dr ? dr.bezoekers : 0, dr ? uurTip(dr.uur) : "nog geen bezoekers"),
          tile("Laatste " + (uren === 24 ? "24 uur" : uren / 24 + " dagen"), r.periode.bezoekers, "bezoekers, opgeteld per uur"),
          tile("Pagina's bekeken", r.periode.paginas, "in deze periode")]));
        body.appendChild(el("div", { class: "label", style: "margin:14px 0 4px", text: "Unieke bezoekers per uur" }));
        var n = r.perUur.length;
        var cw = chart(r.perUur, { aria: "Unieke bezoekers per uur", label: function (x) { return uurLabel(x.uur); }, tip: function (x) { return uurTip(x.uur); },
          toon: function (x, i) { var h = parseInt(x.uur.slice(11, 13), 10); return n <= 24 ? h % 3 === 0 : n <= 72 ? h % 12 === 0 : h === 0; },
          as: function (x) { var h = parseInt(x.uur.slice(11, 13), 10); return n > 24 && h === 0 ? fmtDag(x.uur.slice(0, 10)) : uurLabel(x.uur); } });
        body.appendChild(cw);
        if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (cw.clientWidth) { cw.scrollLeft = cw.scrollWidth; ro.disconnect(); } }); ro.observe(cw); }
        if (uren > 24) {
          body.appendChild(el("div", { class: "label", style: "margin:14px 0 4px", text: "Op welk uur komen bezoekers? (opgeteld over de periode)" }));
          body.appendChild(chart(r.patroon, { aria: "Bezoekers per uur van de dag", label: function (x) { return x.uur + "u"; }, tip: function (x) { return x.uur + ":00 tot " + (x.uur + 1) + ":00"; }, toon: function (x) { return x.uur % 3 === 0; } }));
        }
        var dt = el("details", { class: "fw-tbl" }, [el("summary", { class: "small", text: "Toon als tabel" })]);
        var tb = el("table", { class: "fw-users" }); tb.appendChild(el("tr", {}, ["Uur", "Bezoekers", "Pagina's"].map(function (h) { return el("th", { text: h }); })));
        r.perUur.slice().reverse().forEach(function (d) { tb.appendChild(el("tr", {}, [el("td", { text: uurTip(d.uur) }), el("td", { class: "num", text: String(d.bezoekers) }), el("td", { class: "num", text: String(d.paginas) })])); });
        dt.appendChild(el("div", { class: "fw-users-wrap" }, [tb])); body.appendChild(dt);
        if (r.sinds) body.appendChild(el("p", { class: "small muted", style: "margin:8px 0 0", text: "Per uur wordt bijgehouden sinds " + uurTip(r.sinds).replace(/ tot .*$/, "") + " en 100 dagen bewaard." }));
      }, function (e) { body.textContent = ""; var st = status(); fail(st, e); body.appendChild(st); });
    }
    function load() {
      body.textContent = ""; body.appendChild(el("p", { class: "small muted", text: "Laden..." }));
      if (perUur) return loadUren();
      api("GET", "/api/stats?dagen=" + dagen).then(function (r) {
        body.textContent = "";
        body.appendChild(el("div", { class: "fw-tiles" }, [
          tile("Vandaag", r.vandaag.bezoekers, "unieke bezoekers"),
          tile("Laatste 7 dagen", r.week.bezoekers, "bezoekers, opgeteld per dag"),
          tile("Laatste " + r.dagen + " dagen", r.periode.bezoekers, "bezoekers, opgeteld per dag"),
          tile("Pagina's bekeken", r.periode.paginas, "laatste " + r.dagen + " dagen")]));
        body.appendChild(el("div", { class: "label", style: "margin:14px 0 4px", text: "Unieke bezoekers per dag" }));
        var cw = chart(r.perDag); body.appendChild(cw);
        // Op de gsm: de meest recente dagen eerst in beeld (zodra de grafiek zichtbaar is).
        if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (cw.clientWidth) { cw.scrollLeft = cw.scrollWidth; ro.disconnect(); } }); ro.observe(cw); }
        var dt = el("details", { class: "fw-tbl" }, [el("summary", { class: "small", text: "Toon als tabel" })]);
        var tb = el("table", { class: "fw-users" }); tb.appendChild(el("tr", {}, ["Dag", "Bezoekers", "Pagina's"].map(function (h) { return el("th", { text: h }); })));
        r.perDag.slice().reverse().forEach(function (d) { tb.appendChild(el("tr", {}, [el("td", { text: d.dag }), el("td", { class: "num", text: String(d.bezoekers) }), el("td", { class: "num", text: String(d.paginas) })])); });
        dt.appendChild(el("div", { class: "fw-users-wrap" }, [tb])); body.appendChild(dt);
        body.appendChild(el("div", { class: "fw-stat-grid" }, [
          table("Populaire onderdelen", r.onderdelen.map(function (o) { return [TAB_NAAM[o.naam] || o.naam, o.n]; }), "Onderdeel"),
          table("Meest bekeken paarden", r.paarden.map(function (o) { return [o.naam, o.n]; }), "Paard")]));
        var bl = table("Binnengekomen via een eigen link", (r.bronnen || []).map(function (o) { return ["?bron=" + o.naam, o.n]; }), "Link");
        bl.querySelector("th:last-child").textContent = "Bezoeken";
        bl.appendChild(el("p", { class: "small muted", style: "margin:6px 0 0", text: "Zet ?bron= achter het adres in een post of story, bv. fokwijzer.onrender.com/?bron=jm. Elke bezoeker telt één keer per sessie." }));
        body.appendChild(el("div", { class: "fw-stat-grid", style: "margin-top:12px" }, [bl]));
      }, function (e) { body.textContent = ""; var st = status(); fail(st, e); body.appendChild(st); });
    }
    load();
  }

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  // Eigen link per campagne (bv. fokwijzer.onrender.com/?bron=jm): één keer per sessie geteld, daarna weg uit de adresbalk.
  function telBron() {
    try {
      var u = new URL(location.href), b = (u.searchParams.get("bron") || "").toLowerCase().replace(/[^a-z0-9_.\-]/g, "").slice(0, 40);
      if (!u.searchParams.has("bron")) return;
      if (/^[a-z0-9]/.test(b)) { var k = "fw-bron-" + b, al = null; try { al = sessionStorage.getItem(k); sessionStorage.setItem(k, "1"); } catch (_) {} if (!al) window.__fwTrack("bron", b); }
      u.searchParams.delete("bron"); history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch (_) {}
  }
  ready(function () { me.then(mountAccount); window.__fwTrack("load"); telBron(); });
})();
