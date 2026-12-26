// Reel 26 december 2026: "Van account tot eerste merrie" (herwerking van 30/11, kort, resultaat eerst)
// node dagen/2026-12-26.js <framesmap>   (mock.py moet draaien; Account maken is nagebootst, testaccount "Demo Fokker")
// Volgorde opname: s2 (account), s3 (merrie), daarna s1 (Combineer: de haak vooraan in de video).
const { begin } = require('../opname');
const BASIS = 'http://127.0.0.1:8080';
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const stijl = () => p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{caret-color:transparent}' });
  await fetch(BASIS + '/__uitloggen', { method: 'POST' });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800); await stijl();
  await o.tab('tab-beheer'); await p.waitForTimeout(400);

  // s2 (4,5 s): Account maken met een Fokwijzer-profiel, gegevens, Account maken
  o.scene('s2');
  const yC = await o.top('[data-acct="registreren-pb"]', 260); await o.scrollNaar(yC, 12); await o.snap(8);
  await p.click('[data-acct="registreren-pb"]'); await p.waitForTimeout(400); await o.snap(6);
  const dlg = 'dialog[open]';
  await o.typ(`${dlg} input[name=naam]`, 'Demo Fokker');
  await o.typ(`${dlg} input[name=email]`, 'demo@fokwijzer.test');
  await p.fill(`${dlg} input[name=password]`, 'voorbeeldwachtwoord'); await o.snap(6);
  const body = `${dlg} .fw-dlg-body`, mx = await p.$eval(body, e => e.scrollHeight - e.clientHeight);
  for (let i = 1; i <= 15; i++) { const t = i / 15, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await p.$eval(body, (el, v) => { el.scrollTop = v; }, Math.round(mx * e)); await o.snap(1); }
  await o.snap(12); await o.vulTot(135);
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle' }), p.click(`${dlg} button[type=submit]`)]);
  await p.waitForTimeout(600); await stijl();
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await p.waitForTimeout(500);

  // s3 (4 s): eerste merrie in Mijn stal (Nikka vd Bisschop)
  o.scene('s3');
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 10);
  await p.click('#stalZoek-merrie'); await o.snap(3);
  await o.typ('#stalZoek-merrie', 'Nikka'); await p.waitForTimeout(350); await o.snap(12);
  await p.locator('[data-stalsug="merrie"] [data-staladd="nikka-vd-bisschop-2013"]').click(); await p.waitForTimeout(450);
  await o.snap(25); await o.vulTot(120);

  // s1 (4 s, haak): Combineer: de best passende hengsten voor Nikka
  o.scene('s1');
  await o.knop('Combineer', 800); await o.snap(50);
  const y5 = await o.Y(); await o.scrollNaar(y5 + 260, 40); await o.vulTot(120);
  await o.einde();
})();
