"use strict";
// Beveiligingstests voor de API. Draaien met:  npm test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "fw-test-"));
process.env.COOKIE_SECURE = "false";
process.env.SERVICE_TOKEN = "t".repeat(40);
process.env.MAIL_PROVIDER = "test";
process.env.PUBLIC_URL = "";
const app = require("../server/index");
const auth = require("../server/auth");

let base, server;
test.before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
  await auth.createUser("beheer@test.be", "Beheer", "Sterk-wachtwoord-123", "beheerder");
  await auth.createUser("bij@test.be", "Bijdrager", "Sterk-wachtwoord-456", "paardenbeheerder");
  await auth.createUser("lees@test.be", "Lezer", "Sterk-wachtwoord-789", "gebruiker");
});
test.after(() => server.close());

const H = { "content-type": "application/json", "x-fokwijzer": "1" };
// Sessies hergebruiken, zodat de tests de inlog-limiet (20 per kwartier) niet opgebruiken.
const sessies = new Map();
async function login(email, pw) {
  const k = email + "\n" + pw;
  if (sessies.has(k)) {
    const c = sessies.get(k);
    const m = await (await fetch(base + "/api/me", { headers: { cookie: c } })).json();
    if (m.gebruiker) return c;
  }
  const c = await loginNieuw(email, pw);
  sessies.set(k, c);
  return c;
}
async function loginNieuw(email, pw) {
  const r = await fetch(base + "/api/auth/login", { method: "POST", headers: H, body: JSON.stringify({ email, password: pw }) });
  assert.equal(r.status, 200);
  return r.headers.get("set-cookie").split(";")[0];
}
const put = (url, data, cookie, extra) => fetch(base + url, { method: "PUT", headers: Object.assign({}, H, cookie ? { cookie } : {}, extra || {}), body: JSON.stringify({ data }) });

test("anoniem mag paarden lezen maar niet schrijven", async () => {
  assert.equal((await fetch(base + "/api/c/paarden")).status, 200);
  assert.equal((await put("/api/c/paarden/p1", { naam: "A" })).status, 401);
});

test("anoniem mag aanvragen en back-log niet lezen", async () => {
  assert.equal((await fetch(base + "/api/c/aanvragen")).status, 401);
  assert.equal((await fetch(base + "/api/c/veiling_backlog")).status, 401);
});

test("lezer mag aanvragen indienen maar geen paarden schrijven", async () => {
  const c = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await put("/api/c/aanvragen/a1", { naam: "Ratina Z", status: "wachtrij" }, c)).status, 200);
  assert.equal((await put("/api/c/aanvragen/a1", { naam: "x", status: "goedgekeurd" }, c)).status, 403, "bestaande aanvraag wijzigen vraagt bijdrager");
  assert.equal((await put("/api/c/paarden/p1", { naam: "A" }, c)).status, 403);
});

test("paarden-beheerder mag paarden schrijven, alleen eigen paarden verwijderen, geen partners beheren", async () => {
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await put("/api/c/paarden/van-beheer", { naam: "Van beheer" }, cb)).status, 200);
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  assert.equal((await put("/api/c/paarden/p1", { naam: "A" }, c)).status, 200);
  assert.equal((await put("/api/c/paarden/eigen", { naam: "Eigen" }, c)).status, 200);
  assert.equal((await put("/api/c/paarden/van-beheer", { naam: "Van beheer", opmerking: "aangevuld" }, c)).status, 200, "andere paarden bewerken mag");
  assert.equal((await fetch(base + "/api/c/paarden/van-beheer", { method: "DELETE", headers: Object.assign({ cookie: c }, H) })).status, 403, "andermans paard verwijderen mag niet");
  assert.equal((await fetch(base + "/api/c/paarden/eigen", { method: "DELETE", headers: Object.assign({ cookie: c }, H) })).status, 200, "eigen paard verwijderen mag");
  assert.equal((await put("/api/c/partners/x", { naam: "B" }, c)).status, 403, "geen partner");
  assert.equal((await put("/api/c/systeem/instellingen", { a: 1 }, c)).status, 403);
  assert.equal((await fetch(base + "/api/users", { headers: { cookie: c } })).status, 403);
});

test("CSRF: zonder eigen header of met vreemde herkomst geweigerd", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  const r1 = await fetch(base + "/api/c/paarden/p2", { method: "PUT", headers: { "content-type": "application/json", cookie: c }, body: JSON.stringify({ data: { naam: "x" } }) });
  assert.equal(r1.status, 403);
  const r2 = await put("/api/c/paarden/p2", { naam: "x" }, c, { origin: "https://kwaadaardig.example" });
  assert.equal(r2.status, 403);
  const r3 = await put("/api/c/paarden/p2", { naam: "x" }, c, { origin: "null" });
  assert.equal(r3.status, 403);
  const r4 = await put("/api/c/paarden/p2", { naam: "x" }, c, { origin: base });
  assert.equal(r4.status, 200, "eigen adres wordt aanvaard");
});

test("validatie: HTML, prototype-sleutels, foute id's en te grote documenten", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  assert.equal((await put("/api/c/paarden/p3", { naam: "<script>alert(1)</script>" }, c)).status, 400);
  assert.equal((await put("/api/c/paarden/p3", { bron: "javascript:alert(1)" }, c)).status, 400);
  const r = await fetch(base + "/api/c/paarden/p3", { method: "PUT", headers: Object.assign({ cookie: c }, H), body: '{"data":{"__proto__":{"x":1}}}' });
  assert.equal(r.status, 400);
  assert.equal((await put("/api/c/paarden/..%2Fetc", { naam: "a" }, c)).status, 400);
  assert.equal((await put("/api/c/paarden/groot", { t: "x".repeat(450000) }, c)).status, 400);
  assert.equal((await put("/api/c/onbekend/x", { a: 1 }, c)).status, 404);
});

test("geschiedenis wordt bijgehouden en is alleen voor bijdragers", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  await put("/api/c/paarden/p4", { naam: "Eerst" }, c);
  await put("/api/c/paarden/p4", { naam: "Daarna" }, c);
  const h = await (await fetch(base + "/api/history/paarden/p4", { headers: { cookie: c } })).json();
  assert.equal(h.length, 2);
  assert.equal(h[0].after.naam, "Daarna");
  assert.equal((await fetch(base + "/api/history/paarden/p4")).status, 401);
});

test("verkeerd wachtwoord geeft geen hint over het bestaan van een account", async () => {
  const a = await fetch(base + "/api/auth/login", { method: "POST", headers: H, body: JSON.stringify({ email: "lees@test.be", password: "fout-fout-fout" }) });
  const b = await fetch(base + "/api/auth/login", { method: "POST", headers: H, body: JSON.stringify({ email: "bestaatniet@test.be", password: "fout-fout-fout" }) });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.deepEqual(await a.json(), await b.json());
});

test("service-token werkt en een fout token wordt geweigerd", async () => {
  const ok = await fetch(base + "/api/c/veilingen/v1", { method: "PUT", headers: { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) }, body: JSON.stringify({ data: { veiling: "Test" } }) });
  assert.equal(ok.status, 200);
  const bad = await fetch(base + "/api/c/veilingen/v1", { method: "PUT", headers: { "content-type": "application/json", authorization: "Bearer fout" }, body: JSON.stringify({ data: { veiling: "Test" } }) });
  assert.equal(bad.status, 401);
});

test("beveiligingsheaders staan op de pagina", async () => {
  const r = await fetch(base + "/");
  const csp = r.headers.get("content-security-policy");
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-powered-by"), null);
});

test("laatste beheerder kan zijn rol niet verliezen", async () => {
  const c = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const users = await (await fetch(base + "/api/users", { headers: { cookie: c } })).json();
  const me = users.find((u) => u.email === "beheer@test.be");
  const r = await fetch(base + "/api/users/" + me.id, { method: "PATCH", headers: Object.assign({ cookie: c }, H), body: JSON.stringify({ rol: "gebruiker" }) });
  assert.equal(r.status, 400);
});

// ---- regressietests na de security-review
test("namen van prototype-eigenschappen zijn geen collecties", async () => {
  for (const c of ["constructor", "__proto__", "toString", "hasOwnProperty"]) {
    const r = await fetch(base + "/api/c/" + c + "/x1", { method: "PUT", headers: H, body: JSON.stringify({ data: { a: 1 } }) });
    assert.ok([400, 401, 403, 404].includes(r.status), c + " gaf " + r.status);
    assert.notEqual((await fetch(base + "/api/c/" + c)).status, 200, c);
  }
});

test("verborgen javascript-links worden geweigerd", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  for (const v of ["java\tscript:alert(1)", "javascript\n:alert(1)", " JaVaScRiPt:alert(1)", "javascript&colon;alert(1)", "data:image/svg+xml;base64,PHN2Zz4="]) {
    assert.equal((await put("/api/c/paarden/p5", { url: v }, c)).status, 400, JSON.stringify(v));
  }
  assert.equal((await put("/api/c/paarden/p5", { url: "https://www.horsetelex.com/x", tekst: "kleiner dan <1m40 springen" }, c)).status, 200);
});

test("een lezer kan geen agentresultaten of status meesturen bij een aanvraag", async () => {
  const c = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await put("/api/c/aanvragen/a9", { naam: "Nep", status: "klaar", voorstel: { naam: "Nep" } }, c)).status, 200);
  const b = await login("bij@test.be", "Sterk-wachtwoord-456");
  const d = await (await fetch(base + "/api/c/aanvragen/a9", { headers: { cookie: b } })).json();
  assert.equal(d.data.status, "wachtrij");
  assert.equal(d.data.voorstel, undefined);
});

test("lijsten hebben een ETag en geven 304 als er niets veranderde", async () => {
  const r1 = await fetch(base + "/api/c/paarden");
  const et = r1.headers.get("etag");
  assert.ok(et);
  const r2 = await fetch(base + "/api/c/paarden", { headers: { "if-none-match": et } });
  assert.equal(r2.status, 304);
});

test("een ongeldige cookie breekt de API niet", async () => {
  const r = await fetch(base + "/api/me", { headers: { cookie: "fw_sess=%E0%A4%A" } });
  assert.equal(r.status, 200);
});

test("geschiedenis toont geen e-mailadressen", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  const h = await (await fetch(base + "/api/history/paarden/p4", { headers: { cookie: c } })).json();
  assert.ok(h.every((x) => !/@/.test(x.actor)));
});

test("entiteiten en andere URL-trucs worden geweigerd; naam als object geeft 400", async () => {
  const c = await login("bij@test.be", "Sterk-wachtwoord-456");
  for (const v of ["java&Tab;script:alert(1)", "java&#9;script:alert(1)", "javascript&#x3A;alert(1)", "data:application/xhtml+xml;base64,AA", "blob:https://x/1"]) {
    assert.equal((await put("/api/c/paarden/p6", { url: v }, c)).status, 400, v);
  }
  const l = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await put("/api/c/aanvragen/a10", { naam: { toString: 1 } }, l)).status, 400);
});

test("parallelle raadpogingen worden één voor één afgehandeld en begrensd", async () => {
  const bad = () => fetch(base + "/api/auth/login", { method: "POST", headers: H, body: JSON.stringify({ email: "doelwit@test.be", password: "fout-fout-fout" }) });
  const t0 = Date.now();
  const rs = await Promise.all(Array.from({ length: 6 }, bad));
  assert.ok(rs.every((r) => r.status === 401));
  assert.ok(Date.now() - t0 >= 2000, "pogingen hadden opeenvolgend vertraagd moeten worden");
});

test("bulk-import alleen met service-token, met validatie per document", async () => {
  const anon = await fetch(base + "/api/bulk", { method: "POST", headers: H, body: JSON.stringify({ docs: [] }) });
  assert.equal(anon.status, 403);
  const r = await fetch(base + "/api/bulk", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) },
    body: JSON.stringify({ docs: [{ coll: "paarden", id: "b1", data: { naam: "Bulk" } }, { coll: "constructor", id: "x", data: {} }, { coll: "paarden", id: "b2", data: { naam: "<b>x</b>" } }] }) });
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).resultaat.map((x) => !!x.ok), [true, false, false]);
});

test("eerste beheerder via instellingen alleen als er nog geen gebruikers zijn", async () => {
  process.env.ADMIN_EMAIL = "nieuw@test.be"; process.env.ADMIN_PASSWORD = "Nog-een-sterk-ww-1";
  await auth.bootstrapAdmin();
  assert.ok(!auth.listUsers().some((u) => u.email === "nieuw@test.be"), "er is al een beheerder");
  delete process.env.ADMIN_EMAIL; delete process.env.ADMIN_PASSWORD;
});

test("gebruiker mag alleen bronnen en opmerkingen van een paard aanvullen", async () => {
  const c = await login("lees@test.be", "Sterk-wachtwoord-789");
  const patch = (data) => fetch(base + "/api/c/paarden/p1", { method: "PATCH", headers: Object.assign({ cookie: c }, H), body: JSON.stringify({ data }) });
  assert.equal((await patch({ opmerking: "Mooie springer" })).status, 200);
  assert.equal((await patch({ bronnen: [{ naam: "FEI", url: "https://www.fei.org" }] })).status, 200);
  assert.equal((await patch({ naam: "Andere naam" })).status, 403);
  assert.equal((await put("/api/c/paarden/nieuw-van-gebruiker", { naam: "X" }, c)).status, 403, "nieuw paard toevoegen mag niet");
});

test("paarden-beheerder kies je zelf, zonder goedkeuring; gebruiker kan zelf overstappen", async () => {
  const r = await fetch(base + "/api/auth/register", { method: "POST", headers: H, body: JSON.stringify({ email: "fokker@test.be", name: "Fokker", password: "Paarden-fokken-2026", aanvraag: "paardenbeheerder" }) });
  assert.equal(r.status, 200);
  const cu = r.headers.get("set-cookie").split(";")[0];
  const me = await (await fetch(base + "/api/me", { headers: { cookie: cu } })).json();
  assert.equal(me.gebruiker.rol, "paardenbeheerder", "meteen paarden-beheerder");
  assert.equal((await put("/api/c/paarden/van-fokker", { naam: "Van fokker" }, cu)).status, 200);
  const r2 = await fetch(base + "/api/auth/register", { method: "POST", headers: H, body: JSON.stringify({ email: "gewoon@test.be", name: "Gewoon", password: "Paarden-kijken-2026" }) });
  const cg = r2.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await fetch(base + "/api/me", { headers: { cookie: cg } })).json()).gebruiker.rol, "gebruiker");
  const up = await fetch(base + "/api/auth/word-paardenbeheerder", { method: "POST", headers: Object.assign({ cookie: cg }, H), body: "{}" });
  assert.equal(up.status, 200);
  const cg2 = up.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await fetch(base + "/api/me", { headers: { cookie: cg2 } })).json()).gebruiker.rol, "paardenbeheerder");
});

test("betaalgegevens van partners zijn alleen voor beheerders", async () => {
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await put("/api/c/partner_admin/p1", { contact: "Jan", status: "gratis" }, cb)).status, 200);
  assert.equal((await fetch(base + "/api/c/partner_admin")).status, 401, "anoniem");
  const cp = await login("bij@test.be", "Sterk-wachtwoord-456");
  assert.equal((await fetch(base + "/api/c/partner_admin", { headers: { cookie: cp } })).status, 403, "paarden-beheerder");
  assert.equal((await put("/api/c/partner_admin/p1", { contact: "X" }, cp)).status, 403);
  const r = await fetch(base + "/api/c/partner_admin", { headers: { cookie: cb } });
  assert.equal(r.status, 200);
});

test("partner: eigen partnerplekken en eigen gegevens, niets van anderen", async () => {
  const r = await fetch(base + "/api/auth/register", { method: "POST", headers: H, body: JSON.stringify({ email: "voeders@test.be", name: "Voeders", password: "Haver-en-hooi-2026", rol: "paardenbeheerder", partner: true }) });
  assert.equal(r.status, 200);
  const c = r.headers.get("set-cookie").split(";")[0];
  const me = await (await fetch(base + "/api/me", { headers: { cookie: c } })).json();
  assert.equal(me.gebruiker.rol, "paardenbeheerder");
  assert.equal(me.gebruiker.partner, true);
  assert.equal((await put("/api/c/partners/voeders1", { naam: "Voeders NV", type: "voet" }, c)).status, 200);
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await put("/api/c/partners/van-beheer", { naam: "Ander", type: "kop" }, cb)).status, 200);
  assert.equal((await put("/api/c/partners/van-beheer", { naam: "Gekaapt", type: "kop" }, c)).status, 403);
  assert.equal((await fetch(base + "/api/c/partners/van-beheer", { method: "DELETE", headers: Object.assign({ cookie: c }, H) })).status, 403);
  assert.equal((await put("/api/c/partner_admin/voeders1", { contact: "Piet", status: "betaald", tarief: 0 }, c)).status, 200);
  const g = await (await fetch(base + "/api/c/partner_admin/voeders1", { headers: { cookie: c } })).json();
  assert.equal(g.data.contact, "Piet");
  assert.equal(g.data.status, undefined, "betaalstatus kan een partner niet zelf zetten");
  assert.equal((await fetch(base + "/api/c/partner_admin/van-beheer", { headers: { cookie: c } })).status, 403);
  assert.equal((await fetch(base + "/api/c/partners/voeders1", { method: "DELETE", headers: Object.assign({ cookie: c }, H) })).status, 200);
  const cg = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await put("/api/c/partners/x2", { naam: "B" }, cg)).status, 403);
  const up = await fetch(base + "/api/auth/partner", { method: "POST", headers: Object.assign({ cookie: cg }, H), body: "{}" });
  assert.equal(up.status, 200);
  const cg2 = up.headers.get("set-cookie").split(";")[0];
  assert.equal((await put("/api/c/partners/x2", { naam: "B", type: "voet" }, cg2)).status, 200);
});

test("bezoekersstatistieken: uniek per dag, zonder beheerders, alleen leesbaar voor beheerders", async () => {
  const ua = { "user-agent": "Mozilla/5.0 Testbrowser" };
  const post = (body, extra) => fetch(base + "/api/stat", { method: "POST", headers: Object.assign({}, H, ua, extra || {}), body: JSON.stringify(body) });
  assert.equal((await post({ t: "load" })).status, 204);
  await post({ t: "load" });
  await post({ t: "tab", v: "zoeken" });
  await post({ t: "paard", v: "p1" });
  await post({ t: "load" }, { "user-agent": "Googlebot/2.1" });
  await post({ t: "bron", v: "jm" });
  await post({ t: "bron", v: "<script>" });
  assert.equal((await fetch(base + "/api/stats")).status, 401);
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  await post({ t: "load" }, { cookie: cb, "user-agent": "Mozilla/5.0 Beheerder" });
  const r = await (await fetch(base + "/api/stats?dagen=7", { headers: { cookie: cb } })).json();
  assert.equal(r.vandaag.bezoekers, 1, "zelfde bezoeker telt één keer; bot en beheerder tellen niet");
  assert.equal(r.vandaag.paginas, 3);
  assert.equal(r.paarden[0].id, "p1");
  assert.deepEqual(r.bronnen, [{ naam: "jm", n: 1 }], "eigen link ?bron= telt apart, ongeldige waarden niet");
  assert.equal(r.perDag.length, 7);
});

test("aanvraag als pakket: max 5 paarden, max 3 aanvragen per dag voor gebruikers", async () => {
  await auth.createUser("pakket@test.be", "Pakket", "Sterk-wachtwoord-321", "gebruiker");
  const c = await login("pakket@test.be", "Sterk-wachtwoord-321");
  const dien = (paarden, cookie) => fetch(base + "/api/aanvraag", { method: "POST", headers: Object.assign({}, H, cookie ? { cookie } : {}), body: JSON.stringify({ paarden }) });
  const p = (n, pre) => Array.from({ length: n }, (_, i) => ({ naam: `${pre} ${i + 1}` }));

  assert.equal((await dien(p(1, "Anon"))).status, 401, "zonder account geen aanvraag");
  assert.equal((await dien(p(6, "Zes"), c)).status, 400, "meer dan 5 paarden wordt geweigerd");
  assert.equal((await dien([], c)).status, 400);
  assert.equal((await dien([{ naam: "Dubbel" }, { naam: "dubbel" }], c)).status, 400);
  assert.equal((await dien([{ naam: "X", link: "javascript:alert(1)" }], c)).status, 400);
  assert.equal((await dien([{ naam: "<b>x</b>" }], c)).status, 400);

  const eerste = await dien([{ naam: "Vijf 1", link: "horsetelex.com/horses/1" }].concat(p(5, "Vijf").slice(1)), c);
  assert.equal(eerste.status, 200);
  const j = await eerste.json();
  assert.equal(j.ids.length, 5);
  assert.equal(j.resterend, 2);
  assert.equal((await dien(p(1, "Twee"), c)).status, 200);
  assert.equal((await dien(p(2, "Drie"), c)).status, 200);
  const vierde = await dien(p(1, "Vier"), c);
  assert.equal(vierde.status, 429, "de vierde aanvraag van de dag wordt geweigerd");
  assert.equal((await vierde.json()).code, "daglimiet");
  assert.equal((await put("/api/c/aanvragen/omweg1", { naam: "Omweg" }, c)).status, 429, "ook niet via de algemene API");
  const l = await (await fetch(base + "/api/aanvraag/limiet", { headers: { cookie: c } })).json();
  assert.deepEqual([l.gebruikt, l.resterend, l.max_paarden, l.vrijgesteld], [3, 0, 5, false]);

  // De documenten dragen het pakket en de aanvrager mee, met link en wachtrij-status.
  const b = await login("bij@test.be", "Sterk-wachtwoord-456");
  const d = await (await fetch(base + `/api/c/aanvragen/${j.ids[0]}`, { headers: { cookie: b } })).json();
  assert.equal(d.data.status, "wachtrij");
  assert.equal(d.data.pakket, j.pakket);
  assert.equal(d.data.pakket_grootte, 5);
  assert.equal(d.data.link, "https://horsetelex.com/horses/1");
  // De aanvrager staat in het document, maar enkel een beheerder (of de aanvrager zelf) krijgt hem te zien.
  assert.equal(d.data.aanvrager_id, undefined);
  const bh = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.ok((await (await fetch(base + `/api/c/aanvragen/${j.ids[0]}`, { headers: { cookie: bh } })).json()).data.aanvrager_id);

  // Paarden-beheerders zijn vrijgesteld van de daglimiet, maar niet van het maximum per aanvraag.
  for (let i = 0; i < 4; i++) assert.equal((await dien(p(1, `Beheer${i}`), b)).status, 200);
  assert.equal((await dien(p(6, "BeheerZes"), b)).status, 400);
});

test("aanvraag met afbeelding: alleen echte PNG/JPG/WebP, apart opgeslagen en enkel leesbaar voor paarden-beheerders", async () => {
  await auth.createUser("foto@test.be", "Foto", "Sterk-wachtwoord-654", "gebruiker");
  const c = await login("foto@test.be", "Sterk-wachtwoord-654");
  const dien = (paarden) => fetch(base + "/api/aanvraag", { method: "POST", headers: Object.assign({}, H, { cookie: c }), body: JSON.stringify({ paarden }) });
  // kleinste geldige JPEG-kop is genoeg voor de controle van de eerste bytes
  const jpg = "data:image/jpeg;base64," + Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1]).toString("base64");
  assert.equal((await dien([{ naam: "Nep", afbeelding: "data:image/jpeg;base64," + Buffer.from("<script>").toString("base64") }])).status, 400, "geen echte afbeelding");
  assert.equal((await dien([{ naam: "Svg", afbeelding: "data:image/svg+xml;base64,PHN2Zy8+" }])).status, 400, "geen SVG");
  const r = await dien([{ naam: "Met foto", afbeelding: jpg }, { naam: "Zonder foto" }]);
  assert.equal(r.status, 200);
  const j = await r.json();
  const b = await login("bij@test.be", "Sterk-wachtwoord-456");
  const a = await (await fetch(base + `/api/c/aanvragen/${j.ids[0]}`, { headers: { cookie: b } })).json();
  assert.equal(a.data.bijlage, true);
  assert.equal(a.data.afbeelding, undefined, "de afbeelding zit niet in de aanvraag zelf");
  const bij = await (await fetch(base + `/api/c/bijlagen/${j.ids[0]}`, { headers: { cookie: b } })).json();
  assert.equal(bij.data.afbeelding, jpg);
  assert.equal((await fetch(base + `/api/c/bijlagen/${j.ids[0]}`, { headers: { cookie: c } })).status, 403, "een gewone gebruiker kan bijlagen niet lezen");
  assert.equal((await put(`/api/c/bijlagen/zelf`, { afbeelding: jpg }, c)).status, 403, "en kan ze niet rechtstreeks aanmaken");
});

test("downloadlink voor een bijlage: alleen aan te maken met het service-token, ondertekend en maar 1 keer bruikbaar", async () => {
  const S = { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) };
  const jpgBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1]);
  const jpg = "data:image/jpeg;base64," + jpgBytes.toString("base64");
  assert.equal((await fetch(base + "/api/c/bijlagen/st-dl1", { method: "PUT", headers: S, body: JSON.stringify({ data: { afbeelding: jpg } }) })).status, 200);
  const vraag = (ids, h) => fetch(base + "/api/downloadlinks", { method: "POST", headers: h, body: JSON.stringify({ ids }) });
  const b = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await vraag(["st-dl1"], Object.assign({}, H, { cookie: b }))).status, 403, "ook een beheerder via de browser niet");
  const r = await vraag(["st-dl1", "bestaat-niet", "../x"], S);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.deepEqual(Object.keys(j.links), ["st-dl1"], "enkel bestaande bijlagen met een afbeelding");
  const link = j.links["st-dl1"];
  const vals = link.replace(/sig=[^&]+/, "sig=" + "A".repeat(43));
  assert.equal((await fetch(base + vals)).status, 404, "vervalste handtekening");
  const ander = link.replace("/st-dl1?", "/st-dl2?");
  assert.equal((await fetch(base + ander)).status, 404, "link geldt enkel voor die bijlage");
  const later = link.replace(/exp=\d+/, (m) => "exp=" + (parseInt(m.slice(4), 10) + 3600));
  assert.equal((await fetch(base + later)).status, 404, "vervaltijd niet aan te passen");
  const d = await fetch(base + link);
  assert.equal(d.status, 200);
  assert.equal(d.headers.get("content-type"), "image/jpeg");
  assert.equal(d.headers.get("cache-control"), "no-store");
  assert.deepEqual(Buffer.from(await d.arrayBuffer()), jpgBytes);
  assert.equal((await fetch(base + link)).status, 410, "tweede keer geweigerd");
});

test("downloadlink voor bewijs als PDF in delen", async () => {
  const S = { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) };
  const pdf = Buffer.from("%PDF-1.4\n% test bewijs\n%%EOF\n");
  const b64 = pdf.toString("base64"), half = Math.ceil(b64.length / 8) * 4;
  const zet = (id, data) => fetch(base + "/api/c/bijlagen/" + id, { method: "PUT", headers: S, body: JSON.stringify({ data }) });
  assert.equal((await zet("bw-x-0-d0", { data: b64.slice(0, half) })).status, 200);
  assert.equal((await zet("bw-x-0-d1", { data: b64.slice(half) })).status, 200);
  assert.equal((await zet("bw-x-0", { soort: "bewijs", type: "application/pdf", naam: "bewijs.pdf", delen: 2 })).status, 200);
  assert.equal((await zet("bw-x-1", { soort: "bewijs", type: "application/pdf", naam: "kapot.pdf", delen: 3 })).status, 200);
  const j = await (await fetch(base + "/api/downloadlinks", { method: "POST", headers: S, body: JSON.stringify({ ids: ["bw-x-0", "bw-x-1"] }) })).json();
  assert.deepEqual(Object.keys(j.links), ["bw-x-0"], "een PDF met ontbrekende delen krijgt geen link");
  const d = await fetch(base + j.links["bw-x-0"]);
  assert.equal(d.status, 200);
  assert.equal(d.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await d.arrayBuffer()), pdf);  assert.equal((await zet("bw-x-3", { soort: "bewijs", type: "application/pdf", naam: "klein.pdf", afbeelding: "data:application/pdf;base64," + b64 })).status, 200, "een kleine PDF wordt bewaard zoals een afbeelding");
  const j3 = await (await fetch(base + "/api/downloadlinks", { method: "POST", headers: S, body: JSON.stringify({ ids: ["bw-x-3"] }) })).json();
  const d3 = await fetch(base + j3.links["bw-x-3"]);
  assert.equal(d3.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await d3.arrayBuffer()), pdf);
  const groot = "A".repeat(190000);
  assert.equal((await zet("bw-x-2-d0", { data: groot })).status, 200, "een deel van 190.000 tekens past (zo deelt de site een PDF op)");
  assert.equal((await zet("bw-x-2-d1", { data: groot + "A".repeat(20000) })).status, 400, "langer dan 200.000 tekens wordt geweigerd");
});

test("mijn stal: enkel het eigen document, enkel voor Fokwijzer-profielen", async () => {
  const cp = await login("bij@test.be", "Sterk-wachtwoord-456");
  const me = await (await fetch(base + "/api/me", { headers: { cookie: cp } })).json();
  const eigen = String(me.gebruiker.id);
  const stal = { hengsten: ["p1"], merries: [], veulens: [{ id: "v1", s: "p1", m: "p2", naam: "Veulen 2027" }] };
  assert.equal((await put("/api/c/mijnstal/" + eigen, stal, cp)).status, 200, "eigen stal bewaren");
  const terug = await (await fetch(base + "/api/c/mijnstal/" + eigen, { headers: { cookie: cp } })).json();
  assert.deepEqual(terug.data.hengsten, ["p1"]);
  const patch = await fetch(base + "/api/c/mijnstal/" + eigen, { method: "PATCH", headers: Object.assign({ cookie: cp }, H), body: JSON.stringify({ data: { merries: ["p2"] } }) });
  assert.equal(patch.status, 200, "eigen stal aanvullen");
  assert.equal((await fetch(base + "/api/c/mijnstal", { headers: { cookie: cp } })).status, 403, "geen lijst van alle stallen");
  assert.equal((await put("/api/c/mijnstal/iemand-anders", stal, cp)).status, 403, "andermans stal schrijven mag niet");
  assert.equal((await fetch(base + "/api/c/mijnstal/iemand-anders", { headers: { cookie: cp } })).status, 403, "andermans stal lezen mag niet");
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const viaBeheer = await fetch(base + "/api/c/mijnstal/" + eigen, { headers: { cookie: cb } });
  assert.equal(viaBeheer.status, 200, "een beheerder kan elke stal openen");
  assert.deepEqual((await viaBeheer.json()).data.merries, ["p2"]);
  assert.equal((await fetch(base + "/api/c/mijnstal", { headers: { cookie: cb } })).status, 200, "een beheerder ziet de lijst");
  assert.equal((await put("/api/c/mijnstal/" + eigen, { hengsten: [] }, cb)).status, 403, "maar past andermans stal niet aan");
  const cl = await login("lees@test.be", "Sterk-wachtwoord-789");
  const ml = await (await fetch(base + "/api/me", { headers: { cookie: cl } })).json();
  assert.equal((await put("/api/c/mijnstal/" + String(ml.gebruiker.id), stal, cl)).status, 403, "bijdrager heeft geen stal");
  assert.equal((await fetch(base + "/api/c/mijnstal/" + eigen)).status, 401, "anoniem");
});

test("expertenraad: aanvragen in de wachtrij, met daglimiet", async () => {
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  await put("/api/c/paarden/cr-h", { naam: "Raad Hengst", geslacht: "hengst", wffs: "N/N" }, cb);
  await put("/api/c/paarden/cr-m", { naam: "Raad Merrie", geslacht: "merrie" }, cb);
  const vraag = (body, cookie) => fetch(base + "/api/council/aanvraag", { method: "POST", headers: Object.assign({}, H, cookie ? { cookie } : {}), body: JSON.stringify(body) });
  assert.equal((await vraag({ hengst_id: "cr-h", merrie_id: "cr-m" })).status, 401, "anoniem");
  const cl = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await vraag({ hengst_id: "bestaat-niet", merrie_id: "cr-m" }, cl)).status, 400);
  const r = await vraag({ hengst_id: "cr-h", merrie_id: "cr-m", matching: { score: 77 } }, cl);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.id, "cr-h__cr-m");
  const nog = await (await vraag({ hengst_id: "cr-h", merrie_id: "cr-m" }, cl)).json();
  assert.equal(nog.al, true, "al in de wachtrij");
  const doc = await (await fetch(base + "/api/c/councilvragen/cr-h__cr-m", { headers: { cookie: cl } })).json();
  assert.equal(doc.data.status, "wachtrij");
  assert.equal(doc.data.gegevens.hengst.naam, "Raad Hengst", "paardgegevens komen van de server");
  assert.equal(doc.data.gegevens.matching.score, 77);
  assert.equal((await put("/api/c/councilvragen/x", { status: "klaar" }, cl)).status, 403, "niet rechtstreeks schrijven");
  for (const id of ["cr-a", "cr-b", "cr-c"]) await put("/api/c/paarden/" + id, { naam: id, geslacht: "merrie" }, cb);
  assert.equal((await vraag({ hengst_id: "cr-h", merrie_id: "cr-a" }, cl)).status, 200);
  assert.equal((await vraag({ hengst_id: "cr-h", merrie_id: "cr-b" }, cl)).status, 200);
  assert.equal((await vraag({ hengst_id: "cr-h", merrie_id: "cr-c" }, cl)).status, 429, "daglimiet van 3 per dag");
});

test("fokkersprofiel: openbaar leesbaar, enkel de eigenaar schrijft", async () => {
  const cp = await login("bij@test.be", "Sterk-wachtwoord-456");
  const me = await (await fetch(base + "/api/me", { headers: { cookie: cp } })).json();
  const eigen = String(me.gebruiker.id);
  assert.equal((await put("/api/c/fokkers/" + eigen, { stalnaam: "Stal Test", plaats: "Gent" }, cp)).status, 200, "eigen profiel");
  const pub = await (await fetch(base + "/api/c/fokkers/" + eigen)).json();
  assert.equal(pub.data.stalnaam, "Stal Test", "anoniem leesbaar");
  assert.equal((await put("/api/c/fokkers/iemand-anders", { stalnaam: "X" }, cp)).status, 403, "niet voor een ander");
  const cl = await login("lees@test.be", "Sterk-wachtwoord-789");
  const ml = await (await fetch(base + "/api/me", { headers: { cookie: cl } })).json();
  assert.equal((await put("/api/c/fokkers/" + String(ml.gebruiker.id), { stalnaam: "Y" }, cl)).status, 403, "bijdrager heeft geen profiel");
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await put("/api/c/fokkers/" + eigen, { stalnaam: "Anders" }, cb)).status, 403, "beheerder past niet aan");
  assert.equal((await fetch(base + "/api/c/fokkers/" + eigen, { method: "DELETE", headers: Object.assign({ cookie: cb }, H) })).status, 200, "beheerder mag weghalen");
});

test("verslagen: enkel de eigenaar en beheerders", async () => {
  const cp = await login("bij@test.be", "Sterk-wachtwoord-456");
  const post = (body, c) => fetch(base + "/api/verslagen", { method: "POST", headers: Object.assign({}, H, { cookie: c }), body: JSON.stringify(body) });
  const pdf = "data:application/pdf;base64," + Buffer.from("%PDF-1.4 test").toString("base64");
  assert.equal((await post({ type: "text/html", data: "data:text/html;base64,PGI+" }, cp)).status, 400, "geen html");
  const r = await post({ type: "application/pdf", data: pdf, naam: "echo.pdf", merrie_id: "m1" }, cp);
  assert.equal(r.status, 200);
  const { id } = await r.json();
  const terug = await (await fetch(base + "/api/verslagen/" + id, { headers: { cookie: cp } })).json();
  assert.equal(terug.data.data, pdf);
  const cl = await login("lees@test.be", "Sterk-wachtwoord-789");
  assert.equal((await fetch(base + "/api/verslagen/" + id, { headers: { cookie: cl } })).status, 403, "bijdrager");
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await fetch(base + "/api/verslagen/" + id, { headers: { cookie: cb } })).status, 200, "beheerder kan openen");
  assert.equal((await fetch(base + "/api/c/verslagen/" + id)).status, 401, "niet via de algemene API");
  assert.equal((await fetch(base + "/api/verslagen/" + id, { method: "DELETE", headers: Object.assign({}, H, { cookie: cp }) })).status, 200);
  assert.equal((await fetch(base + "/api/verslagen/" + id, { headers: { cookie: cp } })).status, 404);
});

test("herinneringen per mail: bevestigen, versturen en ontvangst bevestigen", async () => {
  const mail = require("../server/mail");
  const her = require("../server/herinneringen");
  const cp = await login("bij@test.be", "Sterk-wachtwoord-456");
  const me = await (await fetch(base + "/api/me", { headers: { cookie: cp } })).json();
  const uid = String(me.gebruiker.id);
  const post = (url, body) => fetch(base + url, { method: "POST", headers: Object.assign({}, H, { cookie: cp }), body: JSON.stringify(body || {}) });
  assert.equal((await post("/api/mail/instellen", { email: "geen-adres" })).status, 400);
  const n0 = mail.verzonden.length;
  const r = await post("/api/mail/instellen", { email: "Fokker@Voorbeeld.be", vooraf: 1, dagzelf: true });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status.instelling.bevestigd, false);
  assert.equal(mail.verzonden.length, n0 + 1, "bevestigingsmail");
  const link = /\/mail\/ontvangen\/([a-f0-9]{48})/.exec(mail.verzonden[mail.verzonden.length - 1].text)[1];
  assert.equal((await post("/api/mail/test")).status, 400, "eerst bevestigen");
  const pagina = await fetch(base + "/mail/ontvangen/" + link);
  assert.match(await pagina.text(), /Ja, ik heb deze mail goed ontvangen/);
  let st = await (await fetch(base + "/api/mail/status", { headers: { cookie: cp } })).json();
  assert.equal(st.instelling.bevestigd, false, "openen alleen bevestigt niets");
  assert.equal((await fetch(base + "/mail/ontvangen/" + link, { method: "POST" })).status, 200);
  st = await (await fetch(base + "/api/mail/status", { headers: { cookie: cp } })).json();
  assert.equal(st.instelling.bevestigd, true);
  // planning in de stal en een ronde
  const vandaag = her.belgisch().dag;
  const morgen = new Date(Date.parse(vandaag + "T12:00:00Z") + 864e5).toISOString().slice(0, 10);
  await put("/api/c/mijnstal/" + uid, { hengsten: [], merries: [], veulens: [], planning: [{ k: "d1-echo1", datum: morgen, t: "Eerste drachtcontrole (echo)", merrie: "Delta" }, { k: "d1-veulen", datum: "2099-01-01", t: "Verwachte veulendatum", merrie: "Delta" }] }, cp);
  const n1 = mail.verzonden.length;
  const ronde = await her.ronde({ altijd: true });
  assert.equal(ronde.verstuurd >= 1, true);
  const laatste = mail.verzonden[mail.verzonden.length - 1];
  assert.equal(mail.verzonden.length, n1 + ronde.verstuurd);
  assert.match(laatste.text, /Eerste drachtcontrole/);
  assert.doesNotMatch(laatste.text, /Verwachte veulendatum/, "enkel wat eraan komt");
  assert.equal((await her.ronde({ altijd: true })).verstuurd, 0, "niet twee keer hetzelfde");
  st = await (await fetch(base + "/api/mail/status", { headers: { cookie: cp } })).json();
  const hm = st.mails.find((m) => m.soort === "herinnering");
  assert.equal(hm.ontvangen_op, null);
  const link2 = /\/mail\/ontvangen\/([a-f0-9]{48})/.exec(laatste.text)[1];
  await fetch(base + "/mail/ontvangen/" + link2, { method: "POST" });
  st = await (await fetch(base + "/api/mail/status", { headers: { cookie: cp } })).json();
  assert.notEqual(st.mails.find((m) => m.soort === "herinnering").ontvangen_op, null, "ontvangst bevestigd");
  assert.equal((await fetch(base + "/mail/ontvangen/" + "0".repeat(48))).status, 404);
  assert.equal((await fetch(base + "/api/c/maillog")).status, 401, "log niet via de algemene API");
});

test("bezoekers per uur", async () => {
  await fetch(base + "/api/stat", { method: "POST", headers: Object.assign({}, H, { "user-agent": "Mozilla/5.0 uurtest" }), body: JSON.stringify({ t: "load" }) });
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const r = await (await fetch(base + "/api/stats?uren=24", { headers: { cookie: cb } })).json();
  assert.equal(r.uren, 24);
  assert.ok(r.perUur.length >= 23 && r.perUur.length <= 25);
  assert.ok(r.ditUur.bezoekers >= 1, "bezoek van dit uur geteld");
  assert.equal(r.patroon.length, 24);
  const l = await fetch(base + "/api/stats?uren=24");
  assert.equal(l.status, 401);
});

test("app (PWA): manifest, service worker en offline-pagina", async () => {
  const sw = await fetch(base + "/sw.js");
  assert.equal(sw.status, 200);
  assert.equal(sw.headers.get("cache-control"), "no-cache", "sw.js niet lang cachen");
  assert.match(await sw.text(), /const VERSIE = "[0-9a-f]{12}"/);
  const m = await fetch(base + "/manifest.webmanifest");
  assert.equal(m.status, 200);
  assert.match(m.headers.get("content-type") || "", /manifest\+json|application\/json/);
  const man = await m.json();
  assert.equal(man.display, "standalone");
  assert.equal(man.icons.length, 3);
  for (const i of man.icons) assert.equal((await fetch(base + i.src)).status, 200, i.src);
  const csp = (await fetch(base + "/")).headers.get("content-security-policy") || "";
  assert.match(csp, /worker-src 'self'/);
  assert.match(csp, /manifest-src 'self'/);
  const off = await fetch(base + "/offline.html");
  assert.match(await off.text(), /Opnieuw proberen/);
  const st = await fetch(base + "/storing.html");
  assert.match(await st.text(), /We zijn zo terug/);
  assert.match(await (await fetch(base + "/sw.js")).text(), /VOORAF = \[[^\]]*"\/storing\.html"/, "storingspagina staat vooraf in de cache");
  const html = await (await fetch(base + "/")).text();
  assert.match(html, /<link rel="manifest" href="\/manifest.webmanifest">/);
  assert.match(html, /apple-touch-icon/);
});

test("de privépagina toont zonder sleutel niets en is niet indexeerbaar", async () => {
  const r = await fetch(base + "/voorstel/");
  assert.equal(r.status, 200);
  assert.match(await r.text(), /noindex/);
  const kort = await fetch(base + "/voorstel/een-naam");
  assert.equal(kort.status, 200);
  assert.match(kort.headers.get("x-robots-tag") || "", /noindex/);
  assert.equal((await fetch(base + "/voorstel/kort.json")).status, 200);
  const inhoud = Buffer.from(await (await fetch(base + "/voorstel/inhoud.bin")).arrayBuffer());
  assert.ok(inhoud.length > 1000);
  assert.ok(!inhoud.includes("<section"), "inhoud is versleuteld");
});

test("mail naar de aanvrager enkel als een paardaanvraag goedgekeurd is (één mail per gebruiker, niet bij afkeuren of eigen afhandeling)", async () => {
  const mail = require("../server/mail");
  const am = require("../server/aanvraagmail");
  await am.ronde({ direct: true }); // legt het startmoment vast
  await auth.createUser("aanvrager@test.be", "Aanvrager", "Sterk-wachtwoord-321", "gebruiker");
  const ca = await login("aanvrager@test.be", "Sterk-wachtwoord-321");
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const cbij = await login("bij@test.be", "Sterk-wachtwoord-456");
  const lim = await (await fetch(base + "/api/aanvraag/limiet", { headers: { cookie: ca } })).json();
  assert.equal(lim.mail, true);
  const r = await fetch(base + "/api/aanvraag", { method: "POST", headers: Object.assign({}, H, { cookie: ca }), body: JSON.stringify({ paarden: [{ naam: "Mailpaard Een" }, { naam: "Mailpaard Twee" }] }) });
  const { ids } = await r.json();
  const get = async (id) => (await (await fetch(base + "/api/c/aanvragen/" + id, { headers: { cookie: cb } })).json()).data;
  const a1 = await get(ids[0]), a2 = await get(ids[1]);
  // de beheerder keurt het eerste goed (met een iets andere officiële naam) en het tweede af
  assert.equal((await put("/api/c/aanvragen/" + ids[0], Object.assign({}, a1, { status: "goedgekeurd", afgehandeld_op: "2000-01-01T00:00:00Z", voorstel: { naam: "Mailpaard I" } }), cb)).status, 200);
  assert.equal((await put("/api/c/aanvragen/" + ids[1], Object.assign({}, a2, { status: "afgekeurd", reden: "Niet gevonden in de stamboeken" }), cb)).status, 200);
  const na = await get(ids[0]);
  assert.notEqual(na.afgehandeld_op, "2000-01-01T00:00:00Z", "de server legt het tijdstip vast");
  assert.equal(typeof na.afgehandeld_door, "number");
  assert.equal(am.teSturen().length, 0, "eerst de wachttijd afwachten, zodat een pakket in één mail komt");
  const n0 = mail.verzonden.length;
  const res = await fetch(base + "/api/mail/aanvragen", { method: "POST", headers: Object.assign({}, H, { cookie: cb }) });
  assert.equal((await res.json()).verstuurd, 1);
  assert.equal(mail.verzonden.length, n0 + 1);
  const m = mail.verzonden[mail.verzonden.length - 1];
  assert.equal(m.to, "aanvrager@test.be");
  assert.equal(m.bcc, "info@defokwijzer.be", "verborgen kopie naar de mailbox van De Fokwijzer");
  assert.match(m.text, /Mailpaard I \(aangevraagd als Mailpaard Een\)/);
  assert.doesNotMatch(m.text, /Mailpaard Twee/, "geen mail over een afgekeurde aanvraag");
  assert.match(m.subject, /Mailpaard I staat op De Fokwijzer/);
  assert.equal((await am.ronde({ direct: true })).verstuurd, 0, "niet twee keer");
  // wie zijn eigen aanvraag afhandelt, krijgt geen mail
  const r2 = await fetch(base + "/api/aanvraag", { method: "POST", headers: Object.assign({}, H, { cookie: cbij }), body: JSON.stringify({ paarden: [{ naam: "Eigen paard" }] }) });
  const id3 = (await r2.json()).ids[0];
  assert.equal((await put("/api/c/aanvragen/" + id3, Object.assign({}, await get(id3), { status: "goedgekeurd" }), cbij)).status, 200);
  assert.equal((await am.ronde({ direct: true })).verstuurd, 0, "geen mail bij eigen afhandeling");
  assert.equal((await fetch(base + "/api/mail/aanvragen", { method: "POST", headers: Object.assign({}, H, { cookie: ca }) })).status, 403);
});

test("beheerder vraagt per mail meer gegevens bij een niet gevonden paard", async () => {
  const mail = require("../server/mail");
  await auth.createUser("gegevens@test.be", "Gegevens", "Sterk-wachtwoord-654", "gebruiker");
  const ca = await login("gegevens@test.be", "Sterk-wachtwoord-654");
  const cb = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const cbij = await login("bij@test.be", "Sterk-wachtwoord-456");
  const r = await fetch(base + "/api/aanvraag", { method: "POST", headers: Object.assign({}, H, { cookie: ca }), body: JSON.stringify({ paarden: [{ naam: "Onvindbaar" }] }) });
  const id = (await r.json()).ids[0];
  const url = base + "/api/aanvragen/" + id + "/gegevens-vragen";
  const post = (c, b) => fetch(url, { method: "POST", headers: Object.assign({}, H, { cookie: c }), body: JSON.stringify(b || {}) });
  const get = async () => (await (await fetch(base + "/api/c/aanvragen/" + id, { headers: { cookie: cb } })).json()).data;
  assert.equal((await post(cb)).status, 400, "nog niet als niet gevonden gemarkeerd");
  assert.equal((await put("/api/c/aanvragen/" + id, Object.assign({}, await get(), { status: "niet_gevonden", agent_notitie: "Meerdere paarden" }), cb)).status, 200);
  assert.equal((await post(ca)).status, 403, "de aanvrager zelf mag dit niet");
  assert.equal((await post(cbij)).status, 403, "een paarden-beheerder ook niet");
  assert.equal((await fetch(base + "/api/aanvragen/bestaatniet/gegevens-vragen", { method: "POST", headers: Object.assign({}, H, { cookie: cb }), body: "{}" })).status, 404);
  const n0 = mail.verzonden.length;
  const ok = await post(cb, { notitie: "Er zijn drie merries met deze naam. <b>Welk jaar?</b>" });
  assert.equal(ok.status, 200);
  assert.equal(mail.verzonden.length, n0 + 1);
  const m = mail.verzonden[mail.verzonden.length - 1];
  assert.equal(m.to, "gegevens@test.be");
  assert.equal(m.replyTo, "info@defokwijzer.be");
  assert.match(m.subject, /meer gegevens nodig voor Onvindbaar/);
  assert.match(m.text, /Geboortejaar/);
  assert.match(m.text, /Vader en moedersvader/);
  assert.match(m.text, /UELN/);
  assert.match(m.text, /Er zijn drie merries met deze naam/);
  assert.ok(m.html.includes("&lt;b&gt;Welk jaar?&lt;/b&gt;"), "boodschap van de beheerder wordt ge-escaped");
  assert.doesNotMatch(m.text + m.html, /\u2014/, "geen em-dashes");
  const na = await get();
  assert.equal(na.status, "niet_gevonden", "de aanvraag blijft open");
  assert.equal(typeof na.gegevens_gevraagd_op, "string");
  assert.equal((await post(cb)).status, 409, "niet per ongeluk twee keer");
  assert.equal((await post(cb, { opnieuw: true })).status, 200, "bewust opnieuw mag");
  assert.equal(mail.verzonden.length, n0 + 2);
});

test("beheer-dashboard (/beheer) enkel voor beheerders", async () => {
  // Zonder account: geen pagina, geen script, geen cijfers.
  const anon = await fetch(base + "/beheer");
  assert.equal(anon.status, 401);
  assert.ok(!(await anon.text()).includes("beheer.js"));
  assert.equal((await fetch(base + "/beheer/beheer.js")).status, 404);
  assert.equal((await fetch(base + "/api/beheer/overzicht")).status, 401);
  // Paarden-beheerder en gebruiker: ook niet.
  for (const [e, p] of [["bij@test.be", "Sterk-wachtwoord-456"], ["lees@test.be", "Sterk-wachtwoord-789"]]) {
    const c = await login(e, p);
    assert.equal((await fetch(base + "/beheer", { headers: { cookie: c } })).status, 403);
    assert.equal((await fetch(base + "/beheer/beheer.css", { headers: { cookie: c } })).status, 404);
    assert.equal((await fetch(base + "/api/beheer/overzicht", { headers: { cookie: c } })).status, 403);
  }
  // Beheerder: pagina en cijfers, nooit in een cache.
  const c = await login("beheer@test.be", "Sterk-wachtwoord-123");
  const pagina = await fetch(base + "/beheer", { headers: { cookie: c } });
  assert.equal(pagina.status, 200);
  assert.match(pagina.headers.get("cache-control"), /no-store/);
  assert.ok((await pagina.text()).includes("/beheer/beheer.js?v="));
  assert.equal((await fetch(base + "/beheer/beheer.js", { headers: { cookie: c } })).status, 200);
  const r = await fetch(base + "/api/beheer/overzicht", { headers: { cookie: c } });
  assert.equal(r.status, 200);
  const d = await r.json();
  assert.equal(typeof d.database.paarden, "number");
  assert.equal(typeof d.gebruikers.totaal, "number");
  assert.ok(Array.isArray(d.bezoekers.perDag));
  assert.ok(d.github && (d.github.fout || Array.isArray(d.github.livePerWeek)));
});

test("proefpagina's van Jumping Mechelen staan op /jm/<proef>", async () => {
  for (const p of ["csij-yr-1m40", "belgisch-kampioenschap", "csij-yr-proef-c", "csij-yr-proef-d", "jonge-hengsten-6-jaar", "jonge-hengsten-7-jaar", "open-sires-of-the-world", "interprovinciaal-kampioenschap"]) {
    const r = await fetch(base + "/jm/" + p);
    assert.equal(r.status, 200, p);
    const t = await r.text();
    const d = JSON.parse(t.match(/id="jpData">(.*?)<\/script>/s)[1]);
    assert.ok(Object.keys(d.p).length > 5, "paarden met combinaties");
    for (const x of Object.values(d.p)) assert.equal(x.s.length, (x.g === "merrie" ? d.h : d.m).length, x.n);
  }
  assert.match(await (await fetch(base + "/jm/uitslagen")).text(), /\/jm\/uitslagen\.js/);
  assert.match(await (await fetch(base + "/jm.html")).text(), /\/jm\/dagen\.js/);
  const overzicht = await (await fetch(base + "/jm.html")).text();
  const lijsten = [...overzicht.matchAll(/<a href="(\/jm\/[a-z0-9-]+)"><time>/g)].map((m) => m[1]);
  assert.ok(lijsten.length >= 19, "alle proeven met een startlijst hebben een eigen pagina");
  for (const l of lijsten) assert.equal((await fetch(base + l)).status, 200, l);
  assert.doesNotMatch(overzicht, /hippodata|\.pdf/, "geen startlijsten buiten De Fokwijzer");
  const cc = JSON.parse((await (await fetch(base + "/jm/cavalor-cup")).text()).match(/id="jpData">(.*?)<\/script>/s)[1]);
  for (const x of Object.values(cc.p)) assert.equal(x.s.length, (x.g === "hengst" ? cc.m : cc.h).length, x.n);
  assert.equal((await fetch(base + "/jm/bestaat-niet")).status, 404);
  assert.equal((await fetch(base + "/jm/..%2f..%2fserver%2findex")).status, 404);
  assert.equal((await fetch(base + "/jm/jm.css")).status, 200);
});

test("uitslagen van Jumping Mechelen: iedereen leest, enkel de importtaak schrijft", async () => {
  const id = "jm-uitslag-2026-12-26", data = { datum: "2026-12-26", proeven: [{ code: "A", naam: "Proef A", rijen: [{ pl: "1", n: "Testpaard", g: "merrie" }] }] };
  const url = base + "/api/c/systeem/" + id;
  assert.equal((await (await fetch(url)).json()).data, null, "nog geen uitslag: leeg, geen fout");
  assert.equal((await put("/api/c/systeem/" + id, data)).status, 401);
  const r = await fetch(base + "/api/bulk", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) }, body: JSON.stringify({ docs: [{ coll: "systeem", id, data }] }) });
  assert.equal((await r.json()).resultaat[0].ok, true);
  assert.deepEqual((await (await fetch(url)).json()).data, data);
});

test("beveiligingsmelding: enkel beheerders lezen ze en zetten ze op gelezen", async () => {
  const data = { status: "opgelost", datum: "2027-01-03", tekst: "1 probleem opgelost." }, url = base + "/api/c/systeem/beveiliging";
  const r = await fetch(base + "/api/bulk", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + "t".repeat(40) }, body: JSON.stringify({ docs: [{ coll: "systeem", id: "beveiliging", data }] }) });
  assert.equal((await r.json()).resultaat[0].ok, true);
  assert.equal((await fetch(url)).status, 401);
  assert.ok(!(await (await fetch(base + "/api/c/systeem")).json()).some((d) => d.id === "beveiliging"), "niet in de openbare lijst");
  const pb = await login("bij@test.be", "Sterk-wachtwoord-456");
  assert.equal((await fetch(url, { headers: { cookie: pb } })).status, 403);
  assert.equal((await fetch(base + "/api/history/systeem/beveiliging", { headers: { cookie: pb } })).status, 403);
  const c = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.deepEqual((await (await fetch(url, { headers: { cookie: c } })).json()).data, data);
  const p = await fetch(url, { method: "PATCH", headers: Object.assign({ cookie: c }, H), body: JSON.stringify({ data: { gelezen_op: "2027-01-03T10:00:00Z" } }) });
  assert.equal(p.status, 200);
});

// ---------------------------------------------------------------- mails over het account
const wacht = async (fn) => { for (let i = 0; i < 100; i++) { const r = fn(); if (r) return r; await new Promise((k) => setTimeout(k, 20)); } return null; };
const post = (url, body, cookie) => fetch(base + url, { method: "POST", headers: Object.assign({}, H, cookie ? { cookie } : {}), body: JSON.stringify(body) });

test("welkomstmail: één keer na registratie, aangepast aan de rol, zonder kopie, en een fout houdt het account niet tegen", async () => {
  const mail = require("../server/mail");
  const am = require("../server/accountmail");
  const voor = (a) => mail.verzonden.filter((m) => m.to === a);
  assert.equal((await post("/api/auth/register", { email: "welkom1@test.be", name: "An & Co", password: "Lang-genoeg-woord-1", rol: "paardenbeheerder" })).status, 200);
  const m = await wacht(() => voor("welkom1@test.be")[0]);
  assert.equal(m.subject, "Welkom bij De Fokwijzer");
  assert.equal(m.bcc, undefined);
  assert.equal(m.replyTo, "info@defokwijzer.be");
  assert.match(m.html, /Dag An &amp; Co,/);
  assert.match(m.text, /Mijn stal/);
  assert.equal((await post("/api/auth/register", { email: "welkom2@test.be", name: "Bert", password: "Lang-genoeg-woord-2" })).status, 200);
  const m2 = await wacht(() => voor("welkom2@test.be")[0]);
  assert.doesNotMatch(m2.text, /Mijn stal/, "een Bijdrager heeft geen Mijn stal");
  const store = require("../server/store");
  const uid = store.db.prepare("SELECT id FROM users WHERE email = ?").get("welkom1@test.be").id;
  assert.equal(await am.stuurWelkom(uid), false, "nooit twee keer");
  assert.equal(voor("welkom1@test.be").length, 1);
  assert.equal(voor("bij@test.be").filter((x) => /Welkom/.test(x.subject)).length, 0, "niet naar bestaande accounts");
  const echt = mail.verstuur;
  mail.verstuur = async () => { throw new Error("mailstoring"); };
  try { assert.equal((await post("/api/auth/register", { email: "welkom3@test.be", name: "Carl", password: "Lang-genoeg-woord-3" })).status, 200); await new Promise((k) => setTimeout(k, 30)); } finally { mail.verstuur = echt; }
});

test("wachtwoord vergeten: zelfde antwoord, link werkt één keer en één uur, sessies vervallen, geen kopie", async () => {
  const mail = require("../server/mail");
  const store = require("../server/store");
  await auth.createUser("vergeten@test.be", "Vera", "Oud-wachtwoord-12345", "gebruiker");
  const oud = await loginNieuw("vergeten@test.be", "Oud-wachtwoord-12345");
  const n0 = mail.verzonden.length;
  const onbekend = await post("/api/auth/wachtwoord-vergeten", { email: "niemand@test.be" });
  const bekend = await post("/api/auth/wachtwoord-vergeten", { email: "Vergeten@test.be" });
  assert.equal(onbekend.status, 200); assert.equal(bekend.status, 200);
  assert.equal(await onbekend.text(), await bekend.text(), "het antwoord verraadt niets");
  const m = await wacht(() => mail.verzonden[n0]);
  assert.equal(mail.verzonden.length, n0 + 1, "geen mail naar een onbekend adres");
  assert.equal(m.to, "vergeten@test.be"); assert.equal(m.bcc, undefined, "nooit een kopie");
  const pad = (x) => "/wachtwoord/" + /\/wachtwoord\/([A-Za-z0-9_-]{43})/.exec(x.text)[1];
  const link1 = pad(m);
  assert.ok(!JSON.stringify(store.db.prepare("SELECT * FROM pw_reset").all()).includes(link1.split("/")[2]), "enkel de hash bewaard");
  // een nieuwe aanvraag maakt de oude link ongeldig
  await post("/api/auth/wachtwoord-vergeten", { email: "vergeten@test.be" });
  const link2 = pad(await wacht(() => mail.verzonden[n0 + 1]));
  assert.equal((await fetch(base + link1)).status, 404);
  const g = await fetch(base + link2);
  assert.equal(g.status, 200);
  assert.equal(g.headers.get("referrer-policy"), "no-referrer"); assert.equal(g.headers.get("cache-control"), "no-store");
  assert.equal((await fetch(base + link2)).status, 200, "openen verbruikt de link niet");
  const form = (l, nieuw, herhaal) => fetch(base + l, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ nieuw, herhaal: herhaal === undefined ? nieuw : herhaal }) });
  assert.equal((await form(link2, "Nieuw-wachtwoord-678", "anders-wachtwoord-1")).status, 400);
  assert.equal((await form(link2, "kort")).status, 400);
  const twee = await Promise.all([form(link2, "Nieuw-wachtwoord-678"), form(link2, "Nieuw-wachtwoord-999")]);
  assert.deepEqual(twee.map((r) => r.status).sort(), [200, 404], "twee tegelijk: maar één lukt");
  assert.equal((await form(link2, "Nieuw-wachtwoord-000")).status, 404, "maar één keer");
  assert.equal((await (await fetch(base + "/api/me", { headers: { cookie: oud } })).json()).gebruiker, null, "oude sessies afgemeld");
  assert.equal((await post("/api/auth/login", { email: "vergeten@test.be", password: "Oud-wachtwoord-12345" })).status, 401);
  assert.equal((await post("/api/auth/login", { email: "vergeten@test.be", password: twee[0].status === 200 ? "Nieuw-wachtwoord-678" : "Nieuw-wachtwoord-999" })).status, 200);
  // vervallen na een uur, en hoogstens 3 mails per uur per adres
  await post("/api/auth/wachtwoord-vergeten", { email: "vergeten@test.be" });
  const link3 = pad(await wacht(() => mail.verzonden[n0 + 2]));
  store.db.prepare("UPDATE pw_reset SET expires_at = ?").run(new Date(Date.now() - 1000).toISOString());
  assert.equal((await fetch(base + link3)).status, 404, "vervallen");
  assert.equal((await post("/api/auth/wachtwoord-vergeten", { email: "vergeten@test.be" })).status, 200);
  await new Promise((k) => setTimeout(k, 60));
  assert.equal(mail.verzonden.length, n0 + 3, "de vierde aanvraag stuurt geen mail");
});

test("elke mail heeft de handtekening en het antwoordadres, en de beelden zijn van buitenaf te laden", async () => {
  const mail = require("../server/mail");
  assert.ok(mail.verzonden.length > 5);
  for (const m of mail.verzonden) {
    assert.match(m.html, /Hoofdwijzer/, m.subject); assert.match(m.text, /Hoofdwijzer/, m.subject);
    assert.equal(m.replyTo, "info@defokwijzer.be", m.subject);
    assert.doesNotMatch(m.html, /data:image/); assert.doesNotMatch(m.html + m.text, /gmail/);
  }
  for (const f of ["logo.png", "instagram.png", "tiktok.png", "banner.jpg"]) {
    const r = await fetch(base + "/mail/" + f);
    assert.equal(r.status, 200, f); assert.equal(r.headers.get("cross-origin-resource-policy"), "cross-origin");
  }
});

test("voorbeeldmail: enkel voor beheerders, enkel naar het eigen adres", async () => {
  const mail = require("../server/mail");
  assert.equal((await post("/api/mail/voorbeeld", { soort: "welkom" }, await login("bij@test.be", "Sterk-wachtwoord-456"))).status, 403);
  const c = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await post("/api/mail/voorbeeld", { soort: "toString" }, c)).status, 400);
  for (const soort of ["welkom", "welkom_bijdrager", "wachtwoord", "aanvraag", "gegevens"]) assert.equal((await post("/api/mail/voorbeeld", { soort }, c)).status, 200, soort);
  const l = mail.verzonden.slice(-5);
  assert.ok(l.every((m) => m.to === "beheer@test.be" && m.subject.startsWith("[TEST] ") && !m.bcc));
});

test("overzicht van de mails (/beheer/mails) enkel voor beheerders, met elke mail", async () => {
  assert.equal((await fetch(base + "/beheer/mails")).status, 401);
  assert.equal((await fetch(base + "/beheer/mails.js")).status, 404);
  assert.equal((await fetch(base + "/beheer/mails", { headers: { cookie: await login("bij@test.be", "Sterk-wachtwoord-456") } })).status, 403);
  const r = await fetch(base + "/beheer/mails", { headers: { cookie: await login("beheer@test.be", "Sterk-wachtwoord-123") } });
  assert.equal(r.status, 200); assert.equal(r.headers.get("cache-control"), "no-store");
  const html = await r.text();
  const { LIJST } = require("../server/mailoverzicht");
  assert.equal((html.match(/<iframe /g) || []).length, LIJST.length);
  assert.doesNotMatch(html, /undefined|\[object/);
  for (const x of LIJST) { const m = x.maak("An <b>"); assert.ok(m.titel && /Hoofdwijzer/.test(m.html) && /Hoofdwijzer/.test(m.text), x.id); assert.doesNotMatch(m.html, /An <b>/); }
});

// ---------------------------------------------------------------- sitecontrole januari 2027
const appJs = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
const stuk = (van, tot) => { const i = appJs.indexOf(van), j = appJs.indexOf(tot, i); assert.ok(i >= 0 && j > i, van); return appJs.slice(i, j); };

test("Combineren: een rij met een goedgekeurde hengst tekent zonder fout", () => {
  const maak = new Function("state", "esc", "pct", "gkLijst", stuk("function combRij(", "function combKaart") + "return combRij;");
  const combRij = maak({ stal: { veulens: [] } }, String, (x) => x + "%", (h) => (h.id === "s1" ? [{ stb: "BWP" }] : []));
  const rij = (id) => combRij({ s: { id, naam: "Hengst " + id, geslacht: "hengst" }, coi: { F: 1 }, conf: "middel", warnings: [], total: 84.4, excluded: false }, { id: "m1", naam: "Merrie" }, 0, true);
  assert.match(rij("s1"), /goedgekeurd:<\/span> BWP/);
  assert.match(rij("s2"), /Hengst s2/); assert.doesNotMatch(rij("s2"), /goedgekeurd/);
});

test("aanvragen: wie een paard aanvroeg, ziet enkel de beheerder en de aanvrager zelf", async () => {
  const store = require("../server/store");
  store.writeDoc("aanvragen", "van-iemand", { naam: "Testpaard", status: "wachtrij", aanvrager_id: 987654 }, { label: "test", userId: null, ip: null });
  const lijst = async (c) => (await (await fetch(base + "/api/c/aanvragen", { headers: { cookie: c } })).json()).find((d) => d.id === "van-iemand").data;
  const bij = await login("bij@test.be", "Sterk-wachtwoord-456"), beheer = await login("beheer@test.be", "Sterk-wachtwoord-123");
  assert.equal((await lijst(bij)).aanvrager_id, undefined);
  assert.equal((await lijst(bij)).naam, "Testpaard");
  assert.equal((await lijst(beheer)).aanvrager_id, 987654);
  assert.equal((await (await fetch(base + "/api/c/aanvragen/van-iemand", { headers: { cookie: bij } })).json()).data.aanvrager_id, undefined);
  // Ook na een volledige wijziging door wie de aanvrager niet ziet, blijft die bewaard.
  const r = await fetch(base + "/api/c/aanvragen/van-iemand", { method: "PUT", headers: { cookie: bij, "content-type": "application/json", "x-fokwijzer": "1" }, body: JSON.stringify({ data: { naam: "Testpaard 2", status: "wachtrij" } }) });
  assert.equal(r.status, 200, await r.text());
  assert.equal(store.getDoc("aanvragen", "van-iemand").data.aanvrager_id, 987654);
  store.deleteDoc("aanvragen", "van-iemand", { label: "test", userId: null, ip: null });
});

test("bestanden met hun versie in het adres worden een jaar bewaard, andere niet", async () => {
  const html = await (await fetch(base + "/")).text();
  const adres = html.match(/\/app\.js\?v=[0-9a-f]+/)[0];
  assert.match((await fetch(base + adres)).headers.get("cache-control"), /max-age=31536000, immutable/);
  assert.equal((await fetch(base + "/app.js?v=0000000000")).headers.get("cache-control"), "public, max-age=300");
  assert.equal((await fetch(base + "/app.js")).headers.get("cache-control"), "public, max-age=300");
});
