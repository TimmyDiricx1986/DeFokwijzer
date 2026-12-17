// Video 17 december 2026 (herlancering week 1, dag 2): "Staat jouw paard erin?" In 3 tikken je paard opzoeken en de stamboomkaart delen.
// Herwerking van 7/12 (Paard toevoegen, Automatisch laten opzoeken) voor de laatste scène.
// node dagen/2026-12-17.js <framesmap>   (mock.py moet draaien; testaccount "Demo Fokker", er wordt niets bewaard)
// Echte paarden: Emerald van 't Ruytershof (hengst, BWP, 2004, Diamant de Semilly x Carthina Z).
// Accolade (merrie, v. Chacco-Blue) staat in de wachtrij van de data-agent maar nog niet in de wikigids van main: daarom "niet gevonden".
const { begin } = require('../opname');
(async () => {
  const o = await begin(process.argv[2]); const p = o.p;
  const opruimen = () => p.evaluate(() => { const r = document.getElementById('runBtn'); if (r && r.parentElement) r.parentElement.style.display = 'none'; const l = document.getElementById('aLists'); if (l) l.style.visibility = 'hidden'; });
  await o.springNaar(0); await p.waitForTimeout(300);

  // s1 (2,5 s): startpagina
  o.scene('s1'); await o.snap(45);
  await o.scrollNaar(await o.top('#tab-info', 300), 20); await o.vulTot(75);

  // s2 (4,5 s): tik 1, typ de naam
  o.scene('s2');
  await o.tab('tab-zoeken'); await o.snap(6);
  await p.click('#q'); await o.typ('#q', 'Emerald'); await p.waitForTimeout(600);
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await o.scrollNaar(await o.top('#results', 140), 20); await o.vulTot(135);

  // s3 (5 s): tik 2, de fiche met de stamboom
  o.scene('s3');
  await p.locator('#results .item[data-id="emerald-van-t-ruytershof-2004"]').click(); await p.waitForTimeout(1200);
  await o.springNaar(await o.top('#detail', 12)); await o.snap(40);
  await o.scrollNaar(await o.top('.ov-ped', 70), 25); await o.snap(15);
  await o.veegOpzij('.ov-ped', .35, 35); await o.vulTot(150);

  // s4 (5 s): tik 3, de stamboomkaart: downloaden en delen
  o.scene('s4');
  await p.evaluate(() => { const e = document.querySelector('.ov-ped'); if (e) e.scrollLeft = 0; });
  await p.locator('.pc-dl:visible').first().click(); await p.waitForTimeout(2200); await o.snap(55);
  for (let i = 1; i <= 30; i++) { await p.evaluate(t => { const d = document.querySelector('dialog[open], .dlg[open], [role=dialog]'); const els = d ? [d, ...d.querySelectorAll('.dlg-body')] : []; for (const e of els) e.scrollTop = Math.round(400 * t); }, (1 - Math.cos(Math.PI * i / 30)) / 2); await o.snap(1); }
  await o.vulTot(150);

  // s5 (5 s): niet gevonden? laat het opzoeken
  o.scene('s5');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelectorAll('[data-close]').forEach(b => b.offsetParent && b.click()));
  await o.tab('tab-beheer'); await o.knop('Mijn stal');
  await o.springNaar(await o.top('#stalZoek-merrie', 170));
  await p.click('#stalZoek-merrie'); await o.snap(3);
  await o.typ('#stalZoek-merrie', 'Accolade'); await p.waitForTimeout(500); await o.snap(20);
  await p.locator('[data-stalvraag]').first().click(); await p.waitForTimeout(800); await opruimen();
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await o.springNaar(await o.top('.subtabs.sub2', 40)); await o.vulTot(150);
  await o.einde();
})();
