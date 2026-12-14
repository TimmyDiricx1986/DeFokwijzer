// Video 14 december 2026: "Je fokplannen voor 2027 bewaren" (Combinaties: bewaren met naam en notitie, fokadvies als PDF)
// Echte paarden uit de database: merrie Coriana van Klapscheut (BWP, 2002) met Emerald van 't Ruytershof en Kannan
// (twee hengsten uit de vergelijking van 11 december). Naam en notitie zijn testgegevens, enkel om te tonen hoe het werkt.
// De PDF is het echte fokadvies dat de site maakt (opgevangen als download en als beeld getoond).
// node dagen/2026-12-14.js <framesmap>   (mock.py moet draaien)
const { begin } = require('../opname');
const { execSync } = require('child_process');
const fs = require('fs');
(async () => {
  const OUT = process.argv[2];
  const o = await begin(OUT); const p = o.p;
  const kies = async (sel, v, k = 12) => { await p.selectOption(sel, v); await p.waitForTimeout(600); await o.snap(k); };
  const M = 'coriana-van-klapscheut', E = 'emerald-van-t-ruytershof-2004', K = 'nld003199204130';

  // s1 (3 s): startpagina, dan naar Virtueel veulen
  o.scene('s1'); await o.snap(45);
  await o.tab('tab-vergelijken'); const yS = await o.top('#cS', 120); await o.springNaar(yS); await o.vulTot(90);

  // s2 (6 s): Coriana x Emerald, score, tik op Bewaar in Combinaties
  o.scene('s2');
  await kies('#cM', M, 12); await kies('#cS', E, 12);
  const yC = await o.topTekst('Combinatie', 30); await o.scrollNaar(yC, 28); await o.snap(30);
  const yB = await o.top('#vvBewaar', 380); await o.scrollNaar(yB, 25); await o.snap(15);
  await p.click('#vvBewaar'); await p.waitForTimeout(700); await o.vulTot(180);

  // s3 (7 s): Mijn Fokwijzer, Combinaties: naam en notitie
  o.scene('s3');
  await o.tab('tab-beheer'); await o.knop('Combinaties', 900);
  const yV = await o.top('.vv-grid', 70); await o.springNaar(yV); await o.snap(25);
  await p.locator('[data-vvedit]').first().click(); await p.waitForTimeout(400);
  const vid = await p.locator('[data-vvedit]').first().getAttribute('data-vvedit');
  const yF = await o.top(`#vvn-${vid}`, 300); await o.scrollNaar(yF, 15);
  await p.fill(`#vvn-${vid}`, ''); await o.typ(`#vvn-${vid}`, 'Veulen 2027');
  await p.fill(`#vvt-${vid}`, 'Testnotitie: dekgeld en station nog navragen.'); await o.snap(12);
  await p.locator(`[data-vvform="${vid}"] button[type=submit]`).click(); await p.waitForTimeout(800);
  const yV2 = await o.top('.vv-grid', 70); await o.scrollNaar(yV2, 20); await o.vulTot(210);

  // s4 (6 s): plan B ernaast: Kannan x Coriana via Nieuw virtueel veulen
  o.scene('s4');
  const yN = await o.topTekst('Nieuw virtueel veulen', 60); await o.springNaar(yN ?? 0); await o.snap(15);
  await p.selectOption('#vvS', K); await p.selectOption('#vvM', M); await o.snap(10);
  await p.click('#vvNaam'); await o.typ('#vvNaam', 'Plan B');
  await p.click('#vvMaak'); await p.waitForTimeout(900); await o.snap(6);
  const yV3 = await o.top('.vv-grid', 70); await o.scrollNaar(yV3, 25); await o.snap(40);
  await o.scrollNaar(yV3 + 210, 40); await o.vulTot(180);

  // s5 (6 s): Fokadvies als PDF: tik, dan de echte PDF
  o.scene('s5');
  const pdfKnop = p.locator('[data-vvpdf]').last();
  await pdfKnop.scrollIntoViewIfNeeded(); const yP = await o.Y(); await o.springNaar(yP + 160); await o.snap(20);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), pdfKnop.click()]);
  const pdf = `${OUT}/fokadvies.pdf`; await dl.saveAs(pdf); await o.snap(10);
  execSync(`pdftoppm -png -r 200 "${pdf}" "${OUT}/pdf"`);
  const toon = async (png, pad) => { const b64 = fs.readFileSync(png).toString('base64');
    await p.setContent(`<html><body style="margin:0;background:#F6F1E8;"><div style="padding:${pad}px 6px 0"><img src="data:image/png;base64,${b64}" style="width:100%;background:#fff;box-shadow:0 4px 18px rgba(0,0,0,.18);border-radius:4px"></div></body></html>`);
    await p.waitForTimeout(300); };
  await toon(`${OUT}/pdf-1.png`, 60); await o.snap(82);
  await toon(`${OUT}/pdf-3.png`, 200); await o.vulTot(180);
  await o.einde();
})();
