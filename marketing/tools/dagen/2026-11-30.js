// Video 30 november 2026: "Je eigen Fokwijzer: van account tot eerste merrie in je stal"
// node dagen/2026-11-30.js <framesmap>   (mock.py moet draaien; Account maken is nagebootst, testaccount "Demo Fokker")
const { begin } = require('../opname');
const BASIS = 'http://127.0.0.1:8080';
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const stijl = () => p.addStyleTag({ content: '::-webkit-scrollbar{display:none} *{caret-color:transparent}' });
  await fetch(BASIS + '/__uitloggen', { method: 'POST' });
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(800); await stijl();

  // s1 (3,5 s): startpagina zonder account, tik op Mijn Fokwijzer
  o.scene('s1'); await o.snap(55);
  await o.tab('tab-beheer'); await o.vulTot(105);

  // s2 (6 s): uitleg en de knop Account maken met een Fokwijzer-profiel
  o.scene('s2');
  const yU = await o.top('.werk-uitleg, .pb-cta', 150); await o.scrollNaar(yU, 30); await o.snap(30);
  const yC = await o.top('[data-acct="registreren-pb"]', 200); await o.scrollNaar(yC, 25); await o.snap(25);
  await p.click('[data-acct="registreren-pb"]'); await p.waitForTimeout(500); await o.vulTot(180);

  // s3 (6,5 s): gegevens invullen, Fokwijzer-profiel staat aangevinkt, Account maken
  o.scene('s3');
  const dlg = 'dialog[open]';
  await o.typ(`${dlg} input[name=naam]`, 'Demo Fokker');
  await o.typ(`${dlg} input[name=email]`, 'demo@fokwijzer.test');
  await p.fill(`${dlg} input[name=password]`, 'voorbeeldwachtwoord'); await o.snap(10);
  const body = `${dlg} .fw-dlg-body`, mx = await p.$eval(body, e => e.scrollHeight - e.clientHeight);
  for (let i = 1; i <= 30; i++) { const t = i / 30, e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; await p.$eval(body, (el, v) => { el.scrollTop = v; }, Math.round(mx * e)); await o.snap(1); }
  await o.snap(30);
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle' }), p.click(`${dlg} button[type=submit]`)]);
  await p.waitForTimeout(600); await stijl();
  await o.tab('tab-beheer'); await o.knop('Mijn stal'); await o.vulTot(200);

  // s4 (7 s): eerste merrie in Mijn stal (Odina van Klapscheut)
  o.scene('s4');
  const yM = await o.top('#stalZoek-merrie', 170); await o.scrollNaar(yM, 25);
  await p.click('#stalZoek-merrie'); await o.snap(4);
  await o.typ('#stalZoek-merrie', 'Odina'); await p.waitForTimeout(350); await o.snap(16);
  await p.locator('[data-stalsug="merrie"] [data-staladd="056002w00308068"]').click(); await p.waitForTimeout(450);
  await o.snap(30); await o.vulTot(210);

  // s5 (6 s): tik op Combineer: de best passende hengsten uit de hele database voor Odina
  o.scene('s5');
  await o.knop('Combineer', 800); await o.snap(45);
  const y5 = await o.Y(); await o.scrollNaar(y5 + 300, 45); await o.vulTot(180);
  await o.einde();
})();
