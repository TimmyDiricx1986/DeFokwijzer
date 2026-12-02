// Video 2 december 2026: "Wat je schrift of Excel niet kan" (tag een fokker die dit moet zien)
// node dagen/2026-12-02.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker")
// De dekking in het merriedossier (20-05-2026 met Nixon van 't Meulenhof) is een testgegeven, enkel om te tonen hoe de herinneringen werken.
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  await p.route('**/api/mail/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ingesteld: true, instelling: {}, mails: [] }) }));
  // Voorbereiding buiten beeld: hengst Nixon van 't Meulenhof in de stal (voor Combineer)
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await p.click('#stalZoek-hengst'); await p.fill('#stalZoek-hengst', 'Nixon'); await p.waitForTimeout(400);
  await p.locator('[data-stalsug="hengst"] [data-staladd]').first().click(); await p.waitForTimeout(500);
  await o.tab('tab-info'); await o.springNaar(0); await p.waitForTimeout(300);

  // s1 (3 s): startpagina, tik op Mijn Fokwijzer
  o.scene('s1'); await o.snap(60);
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await o.vulTot(90);

  // s2 (6,5 s): merrie typen, afstamming en stokmaat komen vanzelf
  o.scene('s2');
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 20);
  await p.click('#stalZoek-merrie'); await o.snap(4);
  await o.typ('#stalZoek-merrie', 'Odina'); await p.waitForTimeout(350); await o.snap(14);
  await p.locator('[data-stalsug="merrie"] [data-staladd="056002w00308068"]').click(); await p.waitForTimeout(450);
  await o.snap(40); await o.vulTot(195);

  // s3 (6,5 s): merriedossier, dekking registreren, de volgende stappen staan klaar
  o.scene('s3');
  await o.knop('Merriedossier'); await o.snap(10);
  const yN = await o.topTekst('Nieuwe ingave', 40); await o.scrollNaar(yN ?? 600, 18);
  await o.knop('+ Dekking', 400); await o.snap(4);
  const yD = await o.top('#df-datum', 120); await o.scrollNaar(yD, 12);
  await p.fill('#df-datum', '2026-05-20'); await p.fill('#df-hengst', "Nixon van 't Meulenhof"); await o.snap(14);
  await p.locator('#dosItemForm button[type=submit]').click(); await p.waitForTimeout(700);
  const yK = await o.topTekst('Komende herinneringen', 115); await o.springNaar(yK ?? 330); await o.vulTot(195);

  // s4 (6,5 s): Combinaties: hengst met score en inteelt
  o.scene('s4');
  await o.knop('Mijn stal'); await o.springNaar(0);
  const yS = await o.top('#stalZoek-merrie', 120); await o.springNaar(yS);
  await o.knop('Combineer', 800); await o.snap(60);
  const y4 = await o.Y(); await o.scrollNaar(y4 + 280, 40); await o.vulTot(195);
  await o.einde();
})();
