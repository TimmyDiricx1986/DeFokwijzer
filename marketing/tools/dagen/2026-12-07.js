// Video 7 december 2026: "Staat je merrie er niet in? Laat ze opzoeken." (feature: Paard toevoegen, Automatisch laten opzoeken)
// node dagen/2026-12-07.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker")
// Kandy van het Venushof (merrie, 2010, Nabab de Rêve x Romeo) staat in de wachtrij van de data-agent (branch wachtrij)
// en nog niet in de wikigids van main: daarom "niet gevonden". De aanvraag zelf is in de nabouw nagebootst (niets wordt bewaard).
const { begin } = require('../opname');
const NAAM = 'Kandy van het Venushof';
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const opruimen = () => p.evaluate(() => { const r = document.getElementById('runBtn'); if (r && r.parentElement) r.parentElement.style.display = 'none'; const l = document.getElementById('aLists'); if (l) l.style.visibility = 'hidden'; });
  await o.springNaar(0); await p.waitForTimeout(300);

  // s1 (3 s): startpagina
  o.scene('s1'); await o.snap(90);

  // s2 (6 s): Mijn stal, naam typen: niet gevonden
  o.scene('s2');
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await o.snap(8);
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 18);
  await p.click('#stalZoek-merrie'); await o.snap(4);
  await o.typ('#stalZoek-merrie', NAAM); await p.waitForTimeout(400); await o.vulTot(180);

  // s3 (6 s): Laat het automatisch opzoeken: naam staat al ingevuld
  o.scene('s3');
  await p.locator('[data-stalvraag]').first().click(); await p.waitForTimeout(800); await opruimen();
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await o.springNaar(await o.top('.subtabs.sub2', 40)); await o.snap(70);
  await o.scrollNaar(await o.top('#aRows', 150), 30); await o.vulTot(180);

  // s4 (6 s): Laat opzoeken: bedankt, de data-agent zoekt het op
  o.scene('s4');
  await o.scrollNaar(await o.top('#aBtn', 360), 20); await o.snap(12);
  await p.click('#aBtn'); await p.waitForTimeout(900); await opruimen();
  await o.scrollNaar(await o.top('#aStatus', 50), 28); await o.vulTot(180);

  // s5 (4,5 s): liever zelf? Zelf invullen
  o.scene('s5');
  await o.scrollNaar(await o.top('.subtabs.sub2', 40), 18);
  await o.knop('Zelf invullen', 700); await o.snap(35);
  await o.scrollNaar(await o.top('#hForm', 40), 25); await o.vulTot(135);
  await o.einde();
})();
