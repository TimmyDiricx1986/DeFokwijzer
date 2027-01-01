// Reel 1 januari 2027: "Start 2027 met je eigen Fokwijzer" (herwerking van 4/12, kort, resultaat eerst)
// node dagen/2027-01-01.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker", niets bewaard)
// Echte merrie: Katanga V/h Dingeshof (BWP, 2010, Cardento 933 x Tabelle Dingeshof Z, mv. Tornado FCS).
// Volgorde opname: s2 (stal), s3 (merriedossier), daarna s1 (Combineer: de haak vooraan in de video).
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await p.waitForTimeout(400);

  // s2 (3,5 s): de merrie in Mijn stal
  o.scene('s2');
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 8);
  await p.click('#stalZoek-merrie'); await o.snap(2);
  await o.typ('#stalZoek-merrie', 'Katanga'); await p.waitForTimeout(350); await o.snap(8);
  await p.locator('[data-stalsug="merrie"] [data-staladd="katanga-v-h-dingeshof-2010"]').click(); await p.waitForTimeout(450);
  await o.snap(20); await o.vulTot(105);

  // s3 (3,5 s): haar merriedossier, met alles wat je kan registreren
  o.scene('s3');
  await o.knop('Merriedossier'); await p.waitForTimeout(500); await o.snap(20);
  const yN = await o.topTekst('Nieuwe ingave', 40); await o.scrollNaar(yN ?? 500, 30); await o.vulTot(105);

  // s1 (4 s, haak): Combineer, de best passende hengsten voor Katanga
  o.scene('s1');
  await o.knop('Mijn stal'); await p.waitForTimeout(400);
  await o.knop('Combineer', 900); await o.snap(50);
  const y5 = await o.Y(); await o.scrollNaar(y5 + 240, 40); await o.vulTot(120);
  await o.einde();
})();
