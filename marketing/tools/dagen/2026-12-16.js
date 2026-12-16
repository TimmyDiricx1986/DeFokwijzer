// Video 16 december 2026: "De Fokwijzer is nu een app" (PWA: installeren op Android en iPhone, offline bekeken paarden).
// Opgenomen op de nabouw met de echte site-bestanden van main:
// - Android: de echte knop "Installeer de app" (de browsergebeurtenis beforeinstallprompt wordt nagebootst; het systeemvenster zelf is niet te filmen).
// - iPhone: de echte tip die de site in Safari toont (iPhone-useragent).
// - Beginscherm: eigen beeld in de huisstijl met het echte icoon (icons/icon-512.png), geen echt gsm-scherm.
// - Offline: echt offline (service worker van de site), de fiche van Emerald van 't Ruytershof opent zonder verbinding.
// node dagen/2026-12-16.js <framesmap> <public-map>   (mock.py moet draaien)
const { begin } = require('../opname');
const fs = require('fs');
(async () => {
  const OUT = process.argv[2], PUB = process.argv[3] || '/home/claude/site-main/fokwijzer-render/public';
  const U = 'http://127.0.0.1:8080/?lang=nl';
  const o = await begin(OUT); const p = o.p; const br = p.context().browser();
  let cur = '', cnt = 0;
  const scene = s => { cur = s; cnt = 0; fs.rmSync(`${OUT}/${s}`, { recursive: true, force: true }); fs.mkdirSync(`${OUT}/${s}`, { recursive: true }); };
  const snap = async (pg, k = 1) => { const buf = await pg.screenshot({ type: 'jpeg', quality: 92 }); for (let i = 0; i < k; i++) fs.writeFileSync(`${OUT}/${cur}/${String(cnt++).padStart(4, '0')}.jpg`, buf); };
  const vul = async (pg, n) => { if (n > cnt) await snap(pg, n - cnt); };
  const css = '::-webkit-scrollbar{display:none} *{caret-color:transparent} #fwTik{position:fixed;z-index:999;border-radius:50%;pointer-events:none;background:rgba(255,255,255,.45);border:3px solid #B08A5A;transform:translate(-50%,-50%)}';
  const tik = async (pg, x, y, frames = 14) => { // tikcirkel (enkel in de video)
    for (let i = 0; i <= frames; i++) { const t = i / frames, r = 26 + 30 * t, a = 1 - t;
      await pg.evaluate(([x, y, r, a]) => { let d = document.getElementById('fwTik'); if (!d) { d = document.createElement('div'); d.id = 'fwTik'; document.body.appendChild(d); }
        Object.assign(d.style, { left: x + 'px', top: y + 'px', width: 2 * r + 'px', height: 2 * r + 'px', opacity: a }); }, [x, y, r, a]); await snap(pg, 1); }
    await pg.evaluate(() => document.getElementById('fwTik')?.remove());
  };
  await p.addStyleTag({ content: css });

  // s1 (3 s): startpagina (Android/Chrome): de echte knop "Installeer de app" verschijnt bij het account
  scene('s1');
  await p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => {}; e.userChoice = new Promise(() => {}); window.dispatchEvent(e); });
  await p.waitForTimeout(1200);
  await snap(p, 30);
  for (let i = 0; i < 60; i++) { const s = 2 + 4 * Math.abs(Math.sin(i / 60 * Math.PI * 2));
    await p.evaluate(s => { const b = document.getElementById('fwInstall'); if (b) { b.style.boxShadow = `0 0 0 ${s}px rgba(176,138,90,.55)`; b.style.borderRadius = '6px'; } }, s); await snap(p, 1); }
  await vul(p, 90);

  // s2 (4 s): tik op "Installeer de app"
  scene('s2');
  await p.evaluate(() => { const b = document.getElementById('fwInstall'); b.style.boxShadow = '0 0 0 4px rgba(176,138,90,.55)'; });
  await snap(p, 25);
  const bb = await p.locator('#fwInstall').boundingBox();
  await tik(p, bb.x + bb.width / 2, bb.y + bb.height / 2, 16);
  await p.evaluate(() => { const b = document.getElementById('fwInstall'); b.style.boxShadow = ''; });
  await vul(p, 120);

  // s3 (5 s): iPhone (Safari): de echte tip van de site
  scene('s3');
  const ictx = await br.newContext({ locale: 'nl-BE', viewport: { width: 360, height: 640 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
  const q = await ictx.newPage(); await q.goto(U, { waitUntil: 'networkidle' });
  await q.addStyleTag({ content: css + ' .fw-ios-tip{bottom:64px !important}' }); // hoger, boven de knoppen van TikTok en Instagram
  await q.evaluate(() => { try { localStorage.removeItem('fw-ios-tip'); } catch (_) {} });
  for (let i = 0; i < 70 && !(await q.locator('#fwIosTip').count()); i++) await snap(q, 1);
  await snap(q, 30);
  const tb = await q.locator('#fwIosTip').boundingBox();
  for (let i = 0; i < 40; i++) { const s = 2 + 4 * Math.abs(Math.sin(i / 40 * Math.PI * 2));
    await q.evaluate(s => { document.getElementById('fwIosTip').style.boxShadow = `0 0 0 ${s}px rgba(176,138,90,.6), 0 6px 24px rgba(0,0,0,.18)`; }, s); await snap(q, 1); }
  await vul(q, 150); await ictx.close();

  // s4 (4 s): beginscherm (eigen beeld in de huisstijl met het echte icoon), tik, De Fokwijzer opent als app
  scene('s4');
  const ico = fs.readFileSync(`${PUB}/icons/icon-512.png`).toString('base64');
  const hp = await (await br.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 })).newPage();
  const vak = (n, extra = '') => Array.from({ length: n }, () => `<div class="a"><i></i><b></b></div>`).join('') + extra;
  await hp.setContent(`<html><head><style>${css}
    body{margin:0;width:360px;height:640px;background:radial-gradient(120% 80% at 30% 10%,#2a5a4c,#13302A 55%,#0c201c);font-family:sans-serif;overflow:hidden}
    .bar{height:34px}.g{display:grid;grid-template-columns:repeat(4,1fr);gap:22px 0;padding:18px 14px}
    .a{display:flex;flex-direction:column;align-items:center;gap:7px}.a i{width:58px;height:58px;border-radius:15px;background:rgba(246,241,232,.13)}
    .a b{width:40px;height:7px;border-radius:4px;background:rgba(246,241,232,.16)}
    .fw img{width:58px;height:58px;border-radius:15px;box-shadow:0 0 0 3px #B08A5A,0 4px 14px rgba(0,0,0,.35)}.fw span{color:#F6F1E8;font-size:12.5px;font-weight:600}
    .dock{position:absolute;left:14px;right:14px;bottom:18px;height:86px;border-radius:26px;background:rgba(246,241,232,.10);display:grid;grid-template-columns:repeat(4,1fr);align-items:center;justify-items:center}
    .dock i{width:58px;height:58px;border-radius:15px;background:rgba(246,241,232,.13)}</style></head><body>
    <div class="bar"></div><div class="g">${vak(9)}<div class="a fw" id="fw"><img src="data:image/png;base64,${ico}"><span>Fokwijzer</span></div>${vak(10)}</div>
    <div class="dock"><i></i><i></i><i></i><i></i></div></body></html>`);
  await hp.waitForTimeout(300); await snap(hp, 30);
  const ib = await hp.locator('#fw img').boundingBox();
  await tik(hp, ib.x + ib.width / 2, ib.y + ib.height / 2, 14);
  // de app opent (volledig scherm, zonder adresbalk): startpagina
  await p.evaluate(() => { window.scrollTo(0, 0); const b = document.getElementById('fwInstall'); if (b) b.hidden = true; }); await vul(p, 120); // geïnstalleerd: de knop verdwijnt, zoals op de site (appinstalled)
  await hp.context().close();

  // s5 (3,5 s): echt offline: service worker actief, verbinding uit, fiche van Emerald van 't Ruytershof opent
  scene('s5');
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  await p.context().setOffline(true); await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(2000);
  await p.addStyleTag({ content: css });
  await o.tab('tab-zoeken'); await p.fill('#q', "Emerald van 't Ruytershof"); await p.waitForTimeout(700);
    await p.locator('#results .item[data-id="emerald-van-t-ruytershof-2004"]').click(); await p.waitForTimeout(900);
  await p.evaluate(y => window.scrollTo(0, y), await o.top('#detail', 12)); await snap(p, 1);
  await vul(p, 105);
  await o.einde();
})();
