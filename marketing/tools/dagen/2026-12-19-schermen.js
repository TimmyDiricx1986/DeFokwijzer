// Schermbeelden 19 december 2026 (carrousel "Gratis. En zo begin je, in 4 stappen.", herwerking van 17/11 en 21/11). node dagen/2026-12-19-schermen.js <map>
// Testaccount "Demo Fokker" (Account maken is nagebootst in de nabouw), echte paarden uit de database. Er wordt niets bewaard op de echte site.
const { begin } = require('../opname');
const BASIS = 'http://127.0.0.1:8080';
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const stijl = () => p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{caret-color:transparent}' });
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  const voegToe = async (k, q, id) => { await p.click('#stalZoek-' + k); await p.fill('#stalZoek-' + k, q); await p.waitForTimeout(500); await p.locator(`[data-stalsug="${k}"] [data-staladd="${id}"]`).click(); await p.waitForTimeout(500); };
  await fetch(BASIS + '/__uitloggen', { method: 'POST' });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800); await stijl();
  await shot('a_start');
  await o.tab('tab-beheer'); await o.springNaar(await o.top('[data-acct="registreren-pb"]', 330)); await shot('b_uitleg');
  await p.click('[data-acct="registreren-pb"]'); await p.waitForTimeout(600);
  const dlg = 'dialog[open]';
  await p.fill(`${dlg} input[name=naam]`, 'Demo Fokker'); await p.fill(`${dlg} input[name=email]`, 'demo@fokwijzer.test'); await p.fill(`${dlg} input[name=password]`, 'voorbeeldwachtwoord');
  await shot('c_account');
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle' }), p.click(`${dlg} button[type=submit]`)]);
  await p.waitForTimeout(600); await stijl();
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await voegToe('hengst', 'Emerald', 'emerald-van-t-ruytershof-2004');
  await voegToe('merrie', 'Odina', '056002w00308068');
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await o.springNaar(await o.top('#stalZoek-merrie', 300)); await shot('d_stal');
  await o.springNaar(0); await o.knop('Merriedossier'); await p.locator('button:visible', { hasText: 'Odina van Klapscheut' }).first().click().catch(() => {}); await p.waitForTimeout(600);
  const yK = await o.topTekst('Komende herinneringen', 60); await o.springNaar(yK ?? 300); await shot('e_dossier');
  const yN = await o.topTekst('Nieuwe ingave', 40); if (yN != null) { await o.springNaar(yN); await shot('e_dossier2'); }
  await o.springNaar(0); await o.knop('Combinaties'); await p.selectOption('#stalM', '056002w00308068').catch(() => {}); await p.waitForTimeout(800);
  const yC = await o.topTekst('Combineren', 40); await o.springNaar(yC ?? 400); await shot('f_comb');
  await p.mouse.wheel(0, 500); await shot('f_comb2');
  await o.einde();
})();
