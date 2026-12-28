// Reel 28 december 2026: "Nooit meer een echo of vaccin vergeten" (herwerking van 25/11, kort, resultaat eerst)
// node dagen/2026-12-28.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker")
// Echte merrie: Portobella van de Fruitkorf (BWP, 2015). De dekking (15-06-2026, Cornet Obolensky) en het mailadres
// demo@fokwijzer.test zijn testgegevens, enkel om te tonen hoe het werkt; de mail-API is nagebootst.
// Volgorde opname: s2 (dekking), s3 (mail), daarna s1 (de komende herinneringen: de haak vooraan in de video).
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  let fase = 'leeg'; const nu = new Date();
  const status = () => {
    const iso = new Date(nu.getTime() - 5 * 60e3).toISOString();
    if (fase === 'leeg') return { ingesteld: true, instelling: {}, mails: [] };
    return { ingesteld: true, instelling: { email: 'demo@fokwijzer.test', vooraf: 1, dagzelf: true, bevestigd: true, actief: true }, mails: [{ soort: 'bevestiging', verzonden_op: iso, ontvangen_op: nu.toISOString() }] };
  };
  await p.route('**/api/mail/**', async r => {
    if (r.request().url().includes('/instellen')) fase = 'ok';
    const s = status(); await r.fulfill({ contentType: 'application/json', body: JSON.stringify(r.request().method() === 'GET' ? s : { ok: true, status: s }) });
  });
  // Voorbereiding buiten beeld: merrie in de stal
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await p.click('#stalZoek-merrie'); await p.fill('#stalZoek-merrie', 'Portobella'); await p.waitForTimeout(400);
  await p.locator('[data-stalsug="merrie"] [data-staladd="portobella-van-de-fruitkorf-2015"]').click(); await p.waitForTimeout(500);
  await o.knop('Merriedossier'); await p.waitForTimeout(400);

  // s2 (4 s): een dekking registreren
  o.scene('s2');
  const yN = await o.topTekst('Nieuwe ingave', 40); await o.springNaar(yN ?? 600);
  await o.knop('+ Dekking', 350); await o.snap(4);
  const yD = await o.top('#df-datum', 120); await o.scrollNaar(yD, 10);
  await p.fill('#df-datum', '2026-06-15'); await o.snap(6);
  await p.click('#df-hengst'); await o.typ('#df-hengst', 'Cornet Obolensky'); await o.snap(8);
  await p.locator('#dosItemForm button[type=submit]').scrollIntoViewIfNeeded();
  const yB = await o.top('#dosItemForm button[type=submit]', 330); await o.scrollNaar(yB, 10); await o.snap(6);
  await p.locator('#dosItemForm button[type=submit]').click(); await p.waitForTimeout(700); await o.vulTot(120);

  // s3 (3,5 s): herinneringen per mail aanzetten
  o.scene('s3');
  const yM = await o.top('#mailAdres', 260); await o.springNaar(yM);
  await p.click('#mailAdres'); await o.typ('#mailAdres', 'demo@fokwijzer.test'); await o.snap(6);
  await p.locator('#mailForm button[type=submit]').click(); await p.waitForTimeout(800);
  const yW = await o.topTekst('Herinneringen per mail', 40); await o.springNaar(yW ?? yM); await o.vulTot(105);

  // s1 (4 s, haak): de komende herinneringen staan klaar
  o.scene('s1');
  const yK = await o.topTekst('Komende herinneringen', 60); await o.springNaar(yK ?? 330); await o.snap(55);
  await o.scrollNaar((yK ?? 330) + 160, 30); await o.vulTot(120);
  await o.einde();
})();
