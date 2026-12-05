// Carrousel 5 december 2026: "Moederlijn van de week: Ratina Z" (schermbeelden uit 2026-12-05-schermen.js). node dagen/2026-12-05-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'MOEDERLIJN VAN DE WEEK',t:'De lijn van Ratina Z.',s:'Olympisch goud in 1992 en 1996. Maar uit welke lijn komt ze? We zochten het op in De Fokwijzer. Swipe →',img:'a_fiche.png'},
 {bg:'c',k:'1 · DE FICHE',t:'Ratina Z, merrie, 1982.',s:'Hannoveraner, van Ramiro Z uit Argentina Z (v. Alme). Niveau 1m60. Tabblad Afstamming toont haar moederlijn.',img:'c_moederlijn.png'},
 {bg:'g',k:'2 · TERUG TOT DE STAMMOEDER',t:'Zes generaties terug: Vorr 211.',s:'Argentina Z › Heureka Z › Nobida › Fulmiane › Vorr 3157 › Vorr 211. In De Fokwijzer een van de grootste stamlijnen (34 paarden).',img:'d_stamlijn.png'},
 {bg:'c',k:'3 · DE STAMLIJN',t:'Argentina Z: moeder van Ratina Z én Rebel Z I.',s:'De stamlijn volgt de dochters. Onder Ratina Z: Calipa Z, Rex Z, Clever Z, Crown Z, Treasure Z, Carlos Z, Ambiance Z en Comme Il Faut 5.',img:'g_boom_argentina.png'},
 {bg:'g',k:'4 · IN DE SPORT',t:'Een merrie voor de geschiedenisboeken.',s:'',html:`<div class="big"><ul><li><b>Barcelona 1992:</b> olympisch goud met het team en individueel zilver, met Piet Raijmakers.</li><li><b>Atlanta 1996:</b> opnieuw olympisch goud met het team.</li></ul></div><div class="nx">Bron: sporthorse-data.com en equnews.com</div>`},
 {bg:'c',k:'5 · DE LIJN LEEFT VERDER',t:'Caesar Z komt uit een kloon van Ratina Z.',s:'',html:`<div class="big"><ul><li><b>Ratina Gamma Z</b> (2009), kloon van Ratina Z: moeder van Caesar Z (2013, v. Chacco-Blue), Claritino Z en Call Me de Muze Z.</li><li><b>Ratina Alpha Z</b> (2009), ook een kloon: moeder van Taltina Z (v. Taloubet Z).</li></ul></div><div class="nx">Afstamming uit De Fokwijzer. Klonen: equnews.com</div>`},
 {bg:'g',k:'JOUW BEURT',t:'Zoek de moederlijn van je merrie.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Zoek je merrie op<br>2. Tabblad Afstamming: Moederlijn<br>3. Menu ▾ Stamlijnen: de hele familie<br><b>Link in bio</b></div><div class="nx">Uit welke lijn komt jouw merrie? Zet het in de comments 👇</div>`},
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
