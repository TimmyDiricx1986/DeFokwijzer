// Video 11 december 2026: "Drie hengsten van je shortlist, één merrie, 30 seconden" (Virtueel veulen: score en inteelt)
// Echte paarden uit de database: merrie Coriana van Klapscheut (BWP, 2002, Darco x Heartbreaker) met
// Chacco-Blue, Kannan en Emerald van 't Ruytershof (de shortlist uit de post van 10 december).
// node dagen/2026-12-11.js <framesmap>   (mock.py moet draaien)
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const kies = async (sel, v, k = 12) => { await p.selectOption(sel, v); await p.waitForTimeout(600); await o.snap(k); };
  const M = 'coriana-van-klapscheut';

  // s1 (3 s): startpagina, dan naar Virtueel veulen
  o.scene('s1'); await o.snap(42);
  await o.tab('tab-vergelijken'); const yS = await o.top('#cS', 120); await o.springNaar(yS); await o.vulTot(90);

  // s2 (6 s): merrie Coriana, hengst Chacco-Blue: score en inteelt
  o.scene('s2');
  await kies('#cM', M, 14); await kies('#cS', 'chacco-blue-1998', 14);
  const yC = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC, 30); await o.snap(40);
  const yI = await o.topTekst('Inteelt van het veulen', 40); await o.scrollNaar(yI, 30); await o.vulTot(180);

  // s3 (6 s): wissel naar Kannan
  o.scene('s3');
  await o.scrollNaar(yS, 22); await kies('#cS', 'nld003199204130', 14);
  const yC2 = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC2, 28); await o.snap(40);
  const yI2 = await o.topTekst('Inteelt van het veulen', 40); await o.scrollNaar(yI2, 28); await o.vulTot(180);

  // s4 (6,5 s): wissel naar Emerald van 't Ruytershof, sterke punten
  o.scene('s4');
  await o.scrollNaar(yS, 22); await kies('#cS', 'emerald-van-t-ruytershof-2004', 14);
  const yC3 = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC3, 28); await o.snap(45);
  const yP = await o.topTekst('Sterke punten', 160); await o.scrollNaar(yP ?? yC3 + 450, 32); await o.vulTot(195);

  // s5 (5 s): inteelt en stamboom van het veulen
  o.scene('s5');
  const yI3 = await o.topTekst('Inteelt van het veulen', 40); await o.scrollNaar(yI3, 25); await o.snap(45);
  const yB = await o.topTekst('Stamboom van het veulen', 40); await o.scrollNaar(yB, 35); await o.vulTot(150);
  await o.einde();
})();
