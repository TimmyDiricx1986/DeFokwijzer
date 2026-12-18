// Video 18 december 2026 (herlancering week 1, dag 3): "Allebei van Diamant de Semilly. Mag dat?"
// Herwerking van 27/11 (virtueel veulen en inteelt), korter, nieuwe haak, opnieuw opgenomen op de site van 18/12.
// Echte combinaties: Emerald van 't Ruytershof x Hachel (allebei van Diamant de Semilly) en Caesar Z x Hachel.
// node dagen/2026-12-18.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker", er wordt niets bewaard)
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const kies = async (sel, v, k = 8) => { await p.selectOption(sel, v); await p.waitForTimeout(600); await o.snap(k); };

  // s1 (4 s): meteen Virtueel veulen met hengst en merrie gekozen: twee keer Diamant de Semilly als vader
  await o.tab('tab-vergelijken'); const yS = await o.top('#cS', 120);
  await p.selectOption('#cS', 'emerald-van-t-ruytershof-2004'); await p.selectOption('#cM', 'hachel-2012'); await p.waitForTimeout(800);
  await o.springNaar(yS);
  o.scene('s1'); await o.snap(30);
  await o.scrollNaar(yS + 170, 30); await o.vulTot(120);

  // s2 (5 s): uitgesloten, inteelt van het veulen 12,5%
  o.scene('s2');
  const yC = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC, 25); await o.snap(45);
  const yI = await o.topTekst('Inteelt van het veulen', 40); await o.scrollNaar(yI, 25); await o.vulTot(150);

  // s3 (5,5 s): andere hengst, Caesar Z x Hachel
  o.scene('s3');
  await o.scrollNaar(yS, 20); await kies('#cS', 'caesar-z-2013', 10);
  const yC2 = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC2, 25); await o.snap(35);
  const yI2 = await o.topTekst('Inteelt van het veulen', 40); await o.scrollNaar(yI2, 25); await o.vulTot(165);
  await o.einde();
})();
