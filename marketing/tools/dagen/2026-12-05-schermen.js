// Schermbeelden 5 december 2026 (carrousel "Moederlijn van de week: Argentina Z en Ratina Z"). node dagen/2026-12-05-schermen.js <map>
// Echte fiches uit de database. Er wordt niets bewaard.
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  await o.tab('tab-zoeken');
  await p.fill('#q', 'Ratina Z'); await p.waitForTimeout(700);
  await p.screenshot({ path: `${D}/zoek.png` });
  await p.locator('#results .item[data-id="ratina-z-1982"]').click(); await p.waitForTimeout(900);
  await o.springNaar(await o.top('#detail', 12)); await shot('a_fiche');
  const tabs = await p.locator('#detail [data-dtab]').evaluateAll(e => e.map(x => x.dataset.dtab + ':' + x.textContent.trim()));
  console.log(tabs.join(' | '));
  for (const t of ['afstamming','nakomelingen']) { const l = p.locator(`[data-dtab="${t}"]`); if (await l.count()) { await l.click(); await p.waitForTimeout(600); await o.springNaar(await o.top('#detail .dtabs', 12)); await shot('b_'+t); } }
  await p.locator('#detail [data-dtab="afstamming"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('text=Moederlijn', 40)); await shot('c_moederlijn');
  // De knop op de fiche heeft (nog) geen klikfunctie; open de stamlijnpagina zoals de knop op Vergelijken het doet.
  const sid = await p.locator('#detail [data-stamvan]').getAttribute('data-stamvan'); console.log('stam', sid);
  await p.evaluate(id => { const b=document.createElement('button'); b.dataset.stamvan=id; document.getElementById('cmpOut').appendChild(b); b.click(); b.remove(); }, sid); await p.waitForTimeout(1500);
  await p.evaluate(()=>window.scrollTo(0,0)); await o.springNaar(await o.top('#p-stam', 12)); await shot('d_stamlijn');
  await p.mouse.wheel(0, 1100); await p.waitForTimeout(600); await shot('e_stamlijn2');
  await p.mouse.wheel(0, 1100); await p.waitForTimeout(600); await shot('f_stamlijn3');
  await p.selectOption('#stDiepte','8'); await p.waitForTimeout(1500);
  const ys = await p.evaluate(()=>{const r={};for(const e of document.querySelectorAll('#p-stam *')){if(e.children.length===0){const t=e.textContent.trim();if(['Argentina Z','Ratina Z','Calipa Z','Stammoeder: Vorr 211'].includes(t)&&!(t in r))r[t]=Math.round(e.getBoundingClientRect().top+scrollY)}}return r});
  console.log(JSON.stringify(ys));
  if (ys['Argentina Z']) { await o.springNaar(ys['Argentina Z']-90); await shot('g_boom_argentina'); }
  if (ys['Ratina Z']) { await o.springNaar(ys['Ratina Z']-90); await shot('h_boom_ratina'); }
  if (ys['Calipa Z']) { await o.springNaar(ys['Calipa Z']-90); await shot('i_boom_calipa'); }
  await o.einde();
})();
