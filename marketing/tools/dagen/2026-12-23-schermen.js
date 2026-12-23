// Schermbeelden 23 december 2026 (carrousel "Ga je naar Jumping Mechelen? Zo volg je het als fokker"). node dagen/2026-12-23-schermen.js <map>
// Nabouw van main (mock.py), testaccount "Demo Fokker", er wordt niets bewaard. Echte paarden: Cornet Obolensky (bel002w00184083) en Odina van Klapscheut (056002w00308068).
// De nabouw (mock.py) kent de korte link /jm niet: daarom /jm.html (zelfde pagina).
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const stijl = () => p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{caret-color:transparent}' });
  const shot = async n => { await p.waitForTimeout(500); await p.screenshot({ path: `${D}/${n}.png` }); };
  // pagina /jm
  await p.goto('http://127.0.0.1:8080/jm.html', { waitUntil: 'networkidle' }); await stijl(); await shot('a_jm');
  const yb = await p.evaluate(() => document.getElementById('bingo').getBoundingClientRect().top + scrollY - 10);
  await p.evaluate(y => scrollTo(0, y), yb); await shot('a_bingo');
  // fiche Cornet Obolensky
  await p.goto('http://127.0.0.1:8080/?lang=nl', { waitUntil: 'networkidle' }); await stijl(); await p.waitForTimeout(600);
  await o.tab('tab-zoeken'); await p.click('#q'); await p.fill('#q', 'Cornet Obolensky'); await p.waitForTimeout(700);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.locator('#results .item[data-id="bel002w00184083"]').click(); await p.waitForTimeout(1200);
  await o.springNaar(await o.top('#detail', 12)); await shot('b_fiche');
  await o.springNaar(await o.top('.ov-ped', 70)); await shot('b_ped');
  // virtueel veulen
  await o.tab('tab-vergelijken'); const yS = await o.top('#cS', 120);
  await p.selectOption('#cS', 'bel002w00184083'); await p.selectOption('#cM', '056002w00308068'); await p.waitForTimeout(1000);
  await o.springNaar(yS); await shot('c_vv');
  const yC = await o.topTekst('Combinatie', 30); if (yC != null) { await o.springNaar(yC); await shot('c_comb'); }
  const yI = await o.topTekst('Inteelt van het veulen', 40); if (yI != null) { await o.springNaar(yI); await shot('c_inteelt'); }
  await o.einde();
})();
