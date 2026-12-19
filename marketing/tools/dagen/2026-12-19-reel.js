// Extra reel 19 december 2026 (op vraag van Timmy, voor meer bereik op zaterdag): "Top 5 vaders in De Fokwijzer. Raad jij nummer 1?"
// Echte fiches uit de database; aantal nakomelingen = paarden in de gegevens van main met deze hengst als vader (geteld op 19/12).
// node dagen/2026-12-19-reel.js <framesmap>   (mock.py moet draaien; er wordt niets bewaard)
const { begin } = require('../opname');
const TOP = [['for-pleasure-1986', 'For Pleasure'], ['heartbreaker-1989', 'Heartbreaker'], ['bel002w00184083', 'Cornet Obolensky'], ['chacco-blue-1998', 'Chacco-Blue'], ['diamant-de-semilly-1991', 'Diamant de Semilly']];
const DUUR = [150, 75, 75, 90, 105]; // beelden per scène (30/s); s1 bevat de haak en nummer 5
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  await o.tab('tab-zoeken');
  for (let i = 0; i < TOP.length; i++) {
    const [id, naam] = TOP[i];
    await p.fill('#q', naam); await p.waitForTimeout(700);
    await p.locator(`#results .item[data-id="${id}"]`).click(); await p.waitForTimeout(1100);
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    const y0 = await o.top('#detail', 12); await o.springNaar(y0);
    o.scene('s' + (i + 1)); await o.snap(Math.round(DUUR[i] * 0.4));
    const yP = await o.top('#detail .ov-ped, #detail .dtabs', 160).catch(() => y0 + 200);
    await o.scrollNaar(Math.min(yP, y0 + 420), 25); await o.vulTot(DUUR[i]);
    await o.springNaar(0);
  }
  await o.einde();
})();
