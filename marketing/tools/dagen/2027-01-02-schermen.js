// Schermbeelden 2 januari 2027 (carrousel "Eén link naar je hele stal", herwerking van 28/11 en 1/12 op de huidige site).
// node dagen/2027-01-02-schermen.js <map>. Testaccount "Demo Fokker" met echte paarden uit de database; de profielgegevens zijn testgegevens.
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const voegToe = async (k, q, id) => { await p.click('#stalZoek-' + k); await p.fill('#stalZoek-' + k, q); await p.waitForTimeout(500); const l = p.locator(`[data-stalsug="${k}"] [data-staladd="${id}"]`); if (await l.count()) { await l.click(); } else console.log('niet gevonden', id); await p.waitForTimeout(450); };
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  const yVan = async (bron, marge) => { const y = await p.evaluate(s => { const r = new RegExp(s, 'i'); const e = [...document.querySelectorAll('h1,h2,h3,h4,button,label,p,div,span,a')].find(e => e.children.length === 0 && r.test(e.textContent.trim()) && e.offsetParent); return e ? e.getBoundingClientRect().top + scrollY : null; }, bron); if (y == null) console.log('niet gevonden', bron); return Math.max(0, Math.round((y ?? 0) - marge)); };
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await voegToe('hengst', 'Vigo', 'bel002w00178884');
  await voegToe('merrie', 'Qerly', 'qerly-chin-1993');
  await voegToe('merrie', 'Air Ratina', 'air-ratina-z-2014');
  await o.springNaar(0); await o.tab('tab-beheer'); await o.knop('Fokkersprofiel');
  await p.fill('#pf-stalnaam', 'Stal Demo'); await p.fill('#pf-naam', 'Demo Fokker'); await p.fill('#pf-land', 'België');
  await p.fill('#pf-email', 'demo@fokwijzer.test'); await p.fill('#pf-website', 'www.fokwijzer.test');
  await p.fill('#pf-over', 'Voorbeeldprofiel met testgegevens. Hier vertel je waar je op fokt, je bekendste paarden en of je veulens verkoopt.');
  await p.check('#pf-stal');
  await o.springNaar(await yVan('^Fokkersprofiel$', 16)); await shot('a_form');
  await p.locator('button:visible', { hasText: /^Profiel publiceren$/i }).click(); await p.waitForTimeout(900);
  const id = await p.evaluate(() => { const a = [...document.querySelectorAll('#profOut a')].find(a => /\?fokker=/.test(a.href)); if (!a) return null; const id = new URL(a.href).searchParams.get('fokker'); a.textContent = 'https://fokwijzer.onrender.com/?fokker=' + id; return id; });
  console.log('profiel-id', id);
  await o.springNaar(await o.top('#profOut a[href*="fokker="]', 420)); await shot('c_link');
  // Zelfde venster als wie de link opent (in de nabouw geeft herladen het profiel zonder paarden terug): via 'Bekijk je profiel'.
  await p.locator('[data-profbekijk]').first().click(); await p.waitForTimeout(900); await shot('d_vialink');
  await p.evaluate(() => { const b = document.querySelector('dialog[open] .dlg-body'); if (b) b.scrollTop = 400; const d = document.querySelector('dialog[open]'); if (d) d.scrollTop = 400; }); await shot('e_vialink2');
  await o.einde();
})();
