// Reel 22 december 2026: "Je stal op één plek, in 15 seconden" (herwerking van 23/11, kort, resultaat eerst)
// node dagen/2026-12-22.js <framesmap>   (mock.py moet draaien)
// Volgorde opname: s2 (hengst), s3 (merrie), daarna s1 (de volle stal, wordt de haak vooraan in de video).
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const voegToe = async (k, q, id) => {
    await p.click('#stalZoek-' + k); await o.snap(3);
    await o.typ('#stalZoek-' + k, q); await p.waitForTimeout(350); await o.snap(12);
    await p.locator(`[data-stalsug="${k}"] .stal-sug-i`).filter({ has: p.locator('b', { hasText: id }) }).first().click(); await p.waitForTimeout(450);
  };
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await p.waitForTimeout(600);

  // s2 (4 s): hengst toevoegen (Kannan)
  o.scene('s2');
  const y0 = await o.top('#stalZoek-hengst', 170); await o.scrollNaar(y0, 12);
  await voegToe('hengst', 'Kannan', /^Kannan$/);
  await o.snap(20); await o.vulTot(120);

  // s3 (4 s): merrie toevoegen (Odina van Klapscheut)
  o.scene('s3');
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 15);
  await voegToe('merrie', 'Odina', /^Odina van Klapscheut$/i);
  await o.snap(20); await o.vulTot(120);

  // s1 (3,5 s, haak): de volle stal
  o.scene('s1');
  const yS = await o.top('#stalZoek-hengst', 120); await o.scrollNaar(yS, 1);
  await o.snap(40); await o.scrollNaar(yS + 260, 30); await o.vulTot(105);
  await o.einde();
})();
