// Video 4 december 2026: "3 weken De Fokwijzer in 30 seconden" (slot lanceercampagne, grote oproep)
// node dagen/2026-12-04.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker")
// Echte paarden uit de database: Hachel (KWPN, 2012), Odina van Klapscheut (BWP, 2014), Nixon van 't Meulenhof (BWP, 2013).
// De dekking (20-05-2026) en het fokkersprofiel ("Stal Demo") zijn testgegevens, enkel om te tonen hoe het werkt.
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  await p.route('**/api/mail/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ingesteld: true, instelling: {}, mails: [] }) }));
  // Voorbereiding buiten beeld: Nixon van 't Meulenhof in de stal (voor Combineer)
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await p.click('#stalZoek-hengst'); await p.fill('#stalZoek-hengst', 'Nixon'); await p.waitForTimeout(400);
  await p.locator('[data-stalsug="hengst"] [data-staladd="nixon-van-t-meulenhof-2013"]').click(); await p.waitForTimeout(500);
  await o.tab('tab-info'); await o.springNaar(0); await p.waitForTimeout(300);

  // s1 (3 s): startpagina
  o.scene('s1'); await o.snap(90);

  // s2 (5,5 s): week 1, de wikigids: fiche met bronnen
  o.scene('s2');
  await o.tab('tab-zoeken'); await o.snap(6);
  await p.click('#q'); await o.typ('#q', 'Hachel'); await p.waitForTimeout(500); await o.snap(8);
  await p.locator('#results .item[data-id="hachel-2012"]').click(); await p.waitForTimeout(900);
  await o.springNaar(await o.top('#detail', 12)); await o.snap(45);
  await p.locator('[data-dtab="bronnen"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('#detail .dtabs', 12)); await o.vulTot(165);

  // s3 (5,5 s): week 2, Mijn stal en merriedossier
  o.scene('s3');
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  const yM = await o.top('#stalZoek-merrie', 170); await o.springNaar(yM);
  await p.click('#stalZoek-merrie'); await o.snap(4);
  await o.typ('#stalZoek-merrie', 'Odina'); await p.waitForTimeout(350); await o.snap(8);
  await p.locator('[data-stalsug="merrie"] [data-staladd="056002w00308068"]').click(); await p.waitForTimeout(450);
  await o.snap(25);
  await o.knop('Merriedossier'); await o.snap(6);
  const yN = await o.topTekst('Nieuwe ingave', 40); await o.springNaar(yN ?? 600);
  await o.knop('+ Dekking', 400);
  const yD = await o.top('#df-datum', 120); await o.springNaar(yD);
  await p.fill('#df-datum', '2026-05-20'); await p.fill('#df-hengst', "Nixon van 't Meulenhof"); await o.snap(10);
  await p.locator('#dosItemForm button[type=submit]').click(); await p.waitForTimeout(700);
  const yK = await o.topTekst('Komende herinneringen', 115); await o.springNaar(yK ?? 330); await o.vulTot(165);

  // s4 (5,5 s): Combinaties met score en inteelt
  o.scene('s4');
  await o.knop('Mijn stal'); await o.springNaar(0);
  const yS = await o.top('#stalZoek-merrie', 120); await o.springNaar(yS);
  await o.knop('Combineer', 800); await o.snap(55);
  const y4 = await o.Y(); await o.scrollNaar(y4 + 260, 35); await o.vulTot(165);

  // s5 (5,5 s): week 3, fokkersprofiel publiceren en je link delen
  o.scene('s5');
  await o.springNaar(0); await o.tab('tab-beheer'); await o.knop('Fokkersprofiel');
  await p.check('#pf-stal').catch(() => {});
  await p.fill('#pf-stalnaam', 'Stal Demo'); await p.fill('#pf-naam', 'Demo Fokker'); await p.fill('#pf-land', 'België');
  await p.fill('#pf-over', 'Voorbeeldprofiel met testgegevens.');
  const yP = await o.top('#pf-stalnaam', 60); await o.springNaar(yP); await o.snap(50);
  await p.locator('button:visible', { hasText: /^Profiel publiceren$/ }).click(); await p.waitForTimeout(900);
  await p.evaluate(() => { const a = [...document.querySelectorAll('#profOut a')].find(a => /\?fokker=/.test(a.href)); if (a) a.textContent = 'https://fokwijzer.onrender.com/?fokker=' + new URL(a.href).searchParams.get('fokker'); });
  await o.springNaar(yP); await o.snap(5);
  await o.scrollNaar(await o.top('#profOut a[href*="fokker="]', 380), 35); await o.vulTot(165);
  await o.einde();
})();
