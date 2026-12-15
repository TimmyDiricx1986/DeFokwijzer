// Carrousel 15 december 2026: "Hengst van de week: Chacco-Blue" (schermbeelden uit 2026-12-15-schermen.js). node dagen/2026-12-15-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'HENGST VAN DE WEEK',t:'Chacco-Blue.',s:'Van 2017 tot 2021 elk jaar de nummer 1 van de WBFSH bij de springhengsten. Wat weet de wikigids over hem? Swipe →',img:'a_fiche.png'},
 {bg:'c',k:'1 · DE FICHE',t:'Mecklenburger, 1998.',s:'Van Chambertin uit Contara (v. Contender). Tabblad Afstamming: 41% volbloed, vaderlijn via Cambridge en Caletto I tot Foxhunter xx.',img:'b_afstamming.png'},
 {bg:'g',k:'2 · IN DE SPORT',t:'Een Grand Prix-paard, te vroeg weg.',s:'',html:`<div class="big"><ul><li><b>2007 tot 2010:</b> gereden door Alois Pollmann-Schweckhorst, voor Paul Schockemöhle.</li><li><b>2012:</b> winst in de Grand Prix van Neumünster, met Andreas Kreuzer.</li><li>Hij stierf in 2012, amper 14 jaar oud.</li></ul></div><div class="nx">Bron: horsemagazine.com en de fiche in De Fokwijzer (FN)</div>`},
 {bg:'c',k:'3 · IN DE FOKKERIJ',t:'Vijf jaar op rij de nummer 1.',s:'',html:`<div class="big"><ul><li><b>2017 tot 2020:</b> eerste op de WBFSH-ranglijst van de springhengsten.</li><li><b>2021:</b> opnieuw eerste, vóór Diamant de Semilly.</li><li><b>Explosion W</b>, een zoon, won olympisch teamgoud in Tokio met Ben Maher.</li></ul></div><div class="nx">Bron: worldofshowjumping.com en horsemagazine.com</div>`},
 {bg:'g',k:'4 · ZIJN NAKOMELINGEN',t:'39 zonen en dochters in De Fokwijzer.',s:'',html:`<div class="big"><ul><li>Waaronder <b>26 hengsten</b>: Chacco Blue II, Chaclot, Chacoon Blue, Christian's Chacco, Caesar Z en Toèmme de Regor Z.</li><li>Na Diamant de Semilly (40) de vader met de meeste nakomelingen in de wikigids.</li></ul></div><div class="nx">Explosion W staat er nog niet in. Ken je een bron? Vul aan.</div>`},
 {bg:'c',k:'5 · LET OP DE INTEELT',t:'Chacco-Blue zit vaak al in je merrie.',s:'10 paarden in De Fokwijzer hebben hem als moedersvader, 11 als grootvader via een zoon. Merrie én hengst van Chacco-Blue? Dan krijgt het veulen 12,5% inteelt.',img:'z_zoek.png'},
 {bg:'g',k:'JOUW BEURT',t:'Zit Chacco-Blue in jouw merrie?',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Zoek je merrie op<br>2. Tabblad Afstamming<br>3. Virtueel veulen: check de inteelt<br><b>Link in bio</b></div><div class="nx">Welke hengst moet volgende keer aan bod komen? Zet het in de comments 👇</div>`},
];
const css=`
body{margin:0;width:1080px;height:1350px;font-family:'Source Sans 3',sans-serif;overflow:hidden}
.w{width:1080px;height:1350px;box-sizing:border-box;padding:84px 84px 70px;position:relative;display:flex;flex-direction:column}
.g{background:#13302A;color:#F6F1E8}.c{background:#F6F1E8;color:#13302A}
.k{font-size:26px;letter-spacing:5px;font-weight:700;color:#B08A5A}
h1{font-family:'Bitter',serif;font-weight:700;font-size:64px;line-height:1.08;margin:22px 0 18px}
p{font-size:31px;line-height:1.38;margin:0;opacity:.92;max-width:910px}
.ph{margin-top:38px;flex:1;overflow:hidden;border-radius:36px 36px 0 0;border:6px solid #B08A5A;border-bottom:none;background:#fff;align-self:center;width:620px;box-shadow:0 20px 50px rgba(0,0,0,.25)}
.ph img{width:100%;display:block}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:60px}.mid>.big,.mid>.lk{margin-top:0}
.ft{position:absolute;left:84px;right:84px;bottom:34px;display:flex;justify-content:space-between;font-size:22px;letter-spacing:3px;color:#B08A5A;font-weight:600}
.big{margin-top:40px;border:3px solid #B08A5A;border-radius:24px;padding:40px 44px;font-size:40px;line-height:1.7}
li{margin:0 0 22px}.big ul{margin:0;padding-left:34px;font-size:35px;line-height:1.45}
.big b{font-family:'Bitter',serif;color:#B08A5A}
.nx{margin-top:44px;font-size:32px;opacity:.88}
.lk{margin-top:90px;display:flex;flex-direction:column;align-items:center}
.url{background:#F6F1E8;color:#13302A;border:4px solid #B08A5A;border-radius:60px;padding:30px 44px;font-size:38px;font-weight:600}
.url span{color:#B08A5A}
.pijl{font-size:90px;color:#B08A5A;margin:26px 0}
.ch{display:flex;gap:26px}.ch b{font-family:'Bitter',serif;font-size:38px;border:3px solid #B08A5A;border-radius:22px;padding:22px 30px;color:#F6F1E8}`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
for(let i=0;i<S.length;i++){const s=S[i];
 const inner=s.img?`<div class="ph"><img src="${u(D+s.img)}"></div>`:`<div class="mid">${s.html}</div>`;
 await p.setContent(`<style>${css}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.img?' · echte gegevens uit de database':''}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/slide${i+1}.png`});}
await b.close();})();
