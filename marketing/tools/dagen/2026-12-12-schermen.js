// Schermbeelden 12 december 2026 (carrousel "Moederlijn van de week: Qerly Chin"). node dagen/2026-12-12-schermen.js <map>
// Echte fiches uit de database. Er wordt niets bewaard.
const { begin } = require('../opname');
if (process.argv[3] !== 'vv') (async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const shot = async n => { await p.waitForTimeout(400); await p.screenshot({ path: `${D}/${n}.png` }); };
  const open = async (q, id) => { await o.tab('tab-zoeken'); await p.fill('#q', q); await p.waitForTimeout(700); await p.locator(`#results .item[data-id="${id}"]`).click(); await p.waitForTimeout(900); };
  await open('Qerly Chin', 'qerly-chin-1993');
  await o.springNaar(await o.top('#detail', 12)); await shot('a_fiche');
  const tabs = await p.locator('#detail [data-dtab]').evaluateAll(e => e.map(x => x.dataset.dtab + ':' + x.textContent.trim())); console.log(tabs.join(' | '));
  for (const t of ['afstamming','nakomelingen']) { const l = p.locator(`#detail [data-dtab="${t}"]`); if (await l.count()) { await l.click(); await p.waitForTimeout(600); await o.springNaar(await o.top('#detail .dtabs', 12)); await shot('b_'+t); await p.mouse.wheel(0,500); await shot('b2_'+t); } }
  await p.locator('#detail [data-dtab="afstamming"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('text=Moederlijn', 40)); await shot('c_moederlijn');
  console.log('ML', await p.evaluate(()=>{const e=[...document.querySelectorAll('#detail .label')].find(x=>x.textContent.trim()==='Moederlijn');return e?e.parentElement.innerText:''}));
  // Kasanova de la Pomme: moederlijn tot Qerly Chin
  await open('Kasanova', '056002w00297452');
  await o.springNaar(await o.top('#detail', 12)); await shot('k_fiche');
  await p.locator('#detail [data-dtab="afstamming"]').click(); await p.waitForTimeout(500);
  await o.springNaar(await o.top('text=Moederlijn', 40)); await shot('k_moederlijn');
  console.log('KML', await p.evaluate(()=>{const e=[...document.querySelectorAll('#detail .label')].find(x=>x.textContent.trim()==='Moederlijn');return e?e.parentElement.innerText:''}));
  // Stamlijnpagina, met Qerly Chin als vertrekpunt (zoals een knop bij 'Grootste stamlijnen' het doet)
  await o.tab('tab-stam'); await p.waitForTimeout(1200);
  await p.selectOption('#stPaard', 'qerly-chin-1993').catch(()=>{}); await p.waitForTimeout(1200);
  await p.evaluate(()=>{const b=document.createElement('button');b.dataset.stroot='qerlychin';document.getElementById('stTop').appendChild(b);b.click();b.remove()}); await p.waitForTimeout(1500);
  console.log('HEAD', await p.locator('#p-stam .stam-head').innerText().catch(()=>'?'));
  await o.springNaar(await o.top('#stOut', 12)); await shot('d_stamlijn');
  for (let i=0;i<6;i++){ await p.mouse.wheel(0, 560); await p.waitForTimeout(400); await shot('e_stam'+i); }
  await o.einde();
})();
// Deel 2: Virtueel veulen Odina van Klapscheut x Nixon van 't Meulenhof (allebei uit de lijn van Qerly Chin)
if (process.argv[3] === 'vv') (async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  await o.tab('tab-vergelijken'); await p.selectOption('#cM', process.argv[4]); await p.waitForTimeout(600); await p.selectOption('#cS', process.argv[5]); await p.waitForTimeout(900);
  const y = await o.topTekst('Inteelt van het veulen', 20); await o.springNaar(y); await p.waitForTimeout(400); await p.screenshot({ path: `${D}/v_inteelt.png` });
  console.log(await p.evaluate(()=>{const e=[...document.querySelectorAll('h1,h2,h3,h4,div,span')].find(x=>x.children.length===0&&x.textContent.trim()==='Inteelt van het veulen');return e?e.parentElement.parentElement.innerText.slice(0,1500):''}));
  await p.mouse.wheel(0,450); await p.waitForTimeout(400); await p.screenshot({ path: `${D}/v_inteelt2.png` });
  await o.einde();
})();
