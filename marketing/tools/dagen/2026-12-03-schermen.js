// Schermbeelden 3 december 2026 (carrousel "Vul een paard aan, met bron"). node dagen/2026-12-03-schermen.js <map>
// Echte fiche uit de database: Hachel (KWPN, 2012). Er wordt niets bewaard: de formulieren blijven leeg.
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  await o.tab('tab-zoeken');
  await p.fill('#q', 'Hachel'); await p.waitForTimeout(600);
  await p.locator('#results .item[data-id="hachel-2012"]').click(); await p.waitForTimeout(900);
  await o.springNaar(await o.top('#detail', 12)); await shot('a_fiche');
  await p.locator('[data-dtab="gegevens"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('#detail', 12)); await shot('b_gegevens');
  await p.locator('[data-dtab="bronnen"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('#detail .dtabs', 12)); await shot('c_bronnen');
  await p.locator('[data-dtab="opmerkingen"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('#detail .dtabs', 12)); await shot('d_opm');
  await o.tab('tab-beheer'); await o.knop(/^Paard toevoegen/); await o.knop('Automatisch laten opzoeken');
  await o.springNaar(await o.top('.sub2', 150)); await shot('e_toevoegen');
  await o.einde();
})();
