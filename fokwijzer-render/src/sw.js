/* Service worker van De Fokwijzer.
   - Statische bestanden (CSS, JS, iconen, lettertypes): eerst de cache.
   - Pagina's: eerst het netwerk, anders de cache, anders de offline-pagina.
   - Pagina's terwijl de server onbereikbaar is (502, 503 of 504 van Render, bv. tijdens een nieuwe versie): de storingspagina.
   - Openbare lijsten (paarden, veilingen, adviezen, fokkersprofielen): eerst het netwerk, anders de cache,
     zodat eerder bekeken paarden offline te zien zijn. Deze lijsten zijn voor iedereen gelijk.
   - Nooit gecachet: al de rest van /api (inloggen, account, Beheer, Mijn Fokwijzer, aanvragen, mail,
     verslagen, ...), links uit mails, en alle verzoeken die geen GET zijn.
   Een nieuwe versie wacht tot de gebruiker op "Vernieuwen" klikt. */
const VERSIE = "__VERSIE__";
const STATISCH = "fw-statisch-" + VERSIE;
const PAGINAS = "fw-paginas-" + VERSIE;
const DATA = "fw-data-" + VERSIE;
const VOORAF = __VOORAF__;
const PAGINA_PADEN = ["/", "/index.html", "/over.html", "/privacy.html", "/jm.html", "/veiling.html"].concat(__PROEVEN__);
const OPENBARE_LIJSTEN = ["/api/c/paarden", "/api/c/veilingen", "/api/c/council", "/api/c/fokkers"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATISCH).then((c) => c.addAll(VOORAF)));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const houden = new Set([STATISCH, PAGINAS, DATA]);
    for (const k of await caches.keys()) if (k.startsWith("fw-") && !houden.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "VERNIEUWEN") self.skipWaiting();
});

const statisch = (p) => /^\/(fonts|icons)\//.test(p) || /\.(css|js|woff2?|png|svg|webp|ico|webmanifest)$/.test(p);

async function cacheEerst(req) {
  const c = await caches.open(STATISCH);
  const hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.type === "basic") c.put(req, res.clone());
  return res;
}

// Render antwoordt zelf met deze codes als de server niet draait.
const onbereikbaar = (res) => res.status === 502 || res.status === 503 || res.status === 504;

async function storing(res) {
  const p = await caches.match("/storing.html", { ignoreSearch: true });
  if (!p) return res;
  const h = new Headers(p.headers);
  h.set("Cache-Control", "no-store");
  return new Response(p.body, { status: 503, statusText: "Service Unavailable", headers: h });
}

async function netwerkEerst(req, naam, offline) {
  const c = await caches.open(naam);
  try {
    const res = await fetch(req);
    if (onbereikbaar(res)) {
      if (offline) return storing(res);
      return (await c.match(req)) || res;
    }
    if (res.ok && res.status === 200 && res.type === "basic") c.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = (await c.match(req)) || (await c.match(req, { ignoreSearch: true }));
    if (hit) return hit;
    if (offline) return (await caches.match("/offline.html", { ignoreSearch: true })) || Response.error();
    throw err;
  }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (p === "/sw.js") return;
  if (p.startsWith("/api/")) {
    if (OPENBARE_LIJSTEN.includes(p) && !url.search) e.respondWith(netwerkEerst(req, DATA, false));
    return;
  }
  if (req.mode === "navigate") {
    if (PAGINA_PADEN.includes(p)) e.respondWith(netwerkEerst(req, PAGINAS, true));
    else e.respondWith(fetch(req).then((res) => (onbereikbaar(res) ? storing(res) : res)).catch(async () => (await caches.match("/offline.html", { ignoreSearch: true })) || Response.error()));
    return;
  }
  if (statisch(p)) e.respondWith(cacheEerst(req));
});
