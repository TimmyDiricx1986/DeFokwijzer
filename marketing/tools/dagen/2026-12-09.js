// Video 9 december 2026: fokkerstip "Je merrie klaar voor het dekseizoen" (merriedossier)
// node dagen/2026-12-09.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker")
// Echte merrie: Odina van Klapscheut. De eigen herinnering, de conditiescore en de vaccinatie zijn testgegevens, enkel om te tonen hoe het dossier werkt.
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  await p.route('**/api/mail/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ingesteld: true, instelling: {}, mails: [] }) }));
  // Voorbereiding buiten beeld: merrie Odina van Klapscheut in de stal, merriedossier open
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await p.click('#stalZoek-merrie'); await p.fill('#stalZoek-merrie', 'Odina'); await p.waitForTimeout(400);
  await p.locator('[data-stalsug="merrie"] [data-staladd="056002w00308068"]').click(); await p.waitForTimeout(500);
  await o.knop('Merriedossier'); await p.waitForTimeout(400);
  const yDos = await o.topTekst('Merriedossier', 20) ?? 0;
  const yKop = await p.evaluate(() => { const e = [...document.querySelectorAll('.label,span,div,p')].find(e => e.children.length === 0 && /^merriedossier$/i.test(e.textContent.trim()) && e.offsetParent && e.getBoundingClientRect().top + scrollY > 900); return e ? Math.round(e.getBoundingClientRect().top + scrollY - 30) : 1500; });
  await o.springNaar(yKop);

  const nieuw = async (soort) => { const y = await o.top(`[data-dosnieuw="${soort}"]`, 200); await o.scrollNaar(y, 14); await p.locator(`[data-dosnieuw="${soort}"]`).click(); await p.waitForTimeout(500); await o.snap(4); const yF = await o.top('#dosItemForm', 60); await o.scrollNaar(yF, 14); };
  const bewaar = async () => { const y = await o.top('#dosItemForm button[type=submit]', 420); await o.scrollNaar(y, 12); await o.snap(8); await p.locator('#dosItemForm button[type=submit]').click(); await p.waitForTimeout(700); };

  // s1 (3 s): het dossier van Odina, nog leeg (status Gust)
  o.scene('s1'); await o.snap(90);

  // s2 (6,5 s): eigen herinnering: merrie laten nakijken vóór het dekseizoen
  o.scene('s2');
  await nieuw('herinnering');
  await p.fill('#df-datum', '2027-01-15'); await o.snap(8);
  await p.click('#df-tekst'); await o.typ('#df-tekst', 'Merrie laten nakijken');
  await bewaar(); await o.vulTot(195);

  // s3 (5 s): gewicht en conditie
  o.scene('s3');
  await nieuw('conditie');
  await p.selectOption('#df-bcs', '5'); await o.snap(20);
  await bewaar(); await o.vulTot(150);

  // s4 (6 s): vaccinatie met volgende datum
  o.scene('s4');
  await nieuw('vaccinatie');
  await p.selectOption('#df-type', 'influenza-tetanus'); await o.snap(10);
  const yV = await o.top('#df-volgende', 200); await o.scrollNaar(yV, 10);
  await p.fill('#df-volgende', '2027-01-20'); await o.snap(16);
  await bewaar(); await o.vulTot(180);

  // s5 (5 s): komende herinneringen bovenaan
  o.scene('s5');
  const yK = await o.topTekst('Komende herinneringen', 60); await o.scrollNaar(yK ?? 300, 30);
  await o.vulTot(150);
  await o.einde();
})();
