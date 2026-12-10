// Schermbeelden 10 december 2026 (carrousel "Welke hengst staat op jouw shortlist?", Hengsten vergelijken). node dagen/2026-12-10-schermen.js <map>
// Echte paarden uit de database. Er wordt niets bewaard.
const { begin } = require('../opname');
(async () => {
  const D = process.argv[2]; const o = await begin(D); const p = o.p;
  const shot = async n => { await p.waitForTimeout(500); await p.screenshot({ path: `${D}/${n}.png` }); };
  await o.tab('tab-hengsten'); await p.waitForTimeout(600);
  const yS = await o.top('#hc0', 120); await o.springNaar(yS); await shot('a_leeg');
  for (const [sel,v] of [['#hc0','chacco-blue-1998'],['#hc1','emerald-van-t-ruytershof-2004'],['#hc2','nld003199204130'],['#hcM','056002w00308068']]) { await p.selectOption(sel, v); await p.waitForTimeout(700); }
  await o.springNaar(yS); await shot('b_gekozen');
  const out = p.locator('#hOut, #hengstOut, #hcOut').first();
  console.log(await p.evaluate(() => { const e=document.querySelector('#hc0').closest('section,.page,.card,div[id^=tab]'); return e? e.id+' '+e.className:''; }));
  const txt = await p.evaluate(() => { const r=document.querySelector('#hc0').closest('section,.page,div[id^=tab]'); const c=r.cloneNode(true); c.querySelectorAll('select').forEach(x=>x.remove()); return c.innerText; });
  for (let i=1;i<=6;i++){ await o.springNaar(yS + i*600); await shot('c_'+i); }
  for (const [t,n] of [['Combinatie met','d_comb'],['Dekinfo','d_dek'],['Bloedpercentage','d_bloed']]) { const y = await o.topTekst(t, 40); if (y!=null) { await o.springNaar(y); await shot(n); } else console.log('niet gevonden', t); }
  await o.einde();
})();
