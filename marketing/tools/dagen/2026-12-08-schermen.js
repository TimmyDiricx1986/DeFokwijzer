// Schermbeelden 8 december 2026 (carrousel "Hengst van de week: Diamant de Semilly"). node dagen/2026-12-08-schermen.js <map>
// Echte fiche uit de database. Er wordt niets bewaard.
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  await o.tab('tab-zoeken');
  await p.fill('#q', 'Diamant de Semilly'); await p.waitForTimeout(700);
  const ids = await p.locator('#results .item').evaluateAll(e => e.map(x => x.dataset.id + ':' + x.textContent.trim().slice(0,60)));
  console.log(ids.length);
  await o.springNaar(await o.top('#results', 12)); await shot('z_zoek'); await p.mouse.wheel(0, 700); await shot('z_zoek2');
  await p.fill('#q', 'Diamant de Semilly'); await p.waitForTimeout(700);
  await p.locator('#results .item[data-id="diamant-de-semilly-1991"]').click(); await p.waitForTimeout(900);
  await o.springNaar(await o.top('#detail', 12)); await shot('a_fiche');
  const tabs = await p.locator('#detail [data-dtab]').evaluateAll(e => e.map(x => x.dataset.dtab + ':' + x.textContent.trim()));
  console.log(tabs.join(' | '));
  for (const t of ['gegevens','afstamming','nakomelingen','sport','bronnen']) { const l = p.locator(`#detail [data-dtab="${t}"]`); if (await l.count()) { await l.click(); await p.waitForTimeout(700); await o.springNaar(await o.top('#detail .dtabs', 12)); await shot('b_'+t); await p.mouse.wheel(0, 900); await p.waitForTimeout(500); await shot('c_'+t); console.log(t, (await p.locator('#detail').innerText()).slice(0,1500).replace(/\n+/g,' | ')); } }
  await o.einde();
})();
