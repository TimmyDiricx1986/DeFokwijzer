// Carrousel 10 december 2026: "Welke hengst staat op jouw shortlist?" (schermbeelden uit 2026-12-10-schermen.js). node dagen/2026-12-10-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'COMMUNITY · HENGSTENKEUZE',t:'Welke hengst staat op jouw shortlist?',s:'De hengstenkeuringen lopen, het dekseizoen komt eraan. Zet je favorieten naast elkaar. Swipe →',img:'b_gekozen.png'},
 {bg:'c',k:'1 · NAAST ELKAAR',t:'Tot vier hengsten, rij per rij.',s:'Tik op Hengsten vergelijken. Stamboek, stokmaat, niveau, bloed, WFFS en hoe volledig de fiche is. Groen is de beste waarde.',img:'c_1.png'},
 {bg:'g',k:'2 · MET JE MERRIE',t:'Kies je merrie erbij.',s:'Per hengst de score van de combinatie en de inteelt van het veulen. Hier met Odina van Klapscheut: Emerald en Kannan 88, Chacco-Blue 85.',img:'d_comb.png'},
 {bg:'c',k:'3 · ZIE JE \'ONBEKEND\'?',t:'Daar heeft de wiki jou nodig.',s:'Dekgeld, station, fokwaarden: bij deze drie nog onbekend. Ken je een bron, zoals het stamboek of de hengstenhouder? Voeg ze toe op de fiche.',img:'c_2.png'},
 {bg:'g',k:'JOUW SHORTLIST',t:'Zet je top 3 in de comments.',s:'',html:`<div class="big"><b>1.</b> ...<br><b>2.</b> ...<br><b>3.</b> ...</div><div class="nx">De hengsten die het vaakst genoemd worden, zetten we in een volgende post naast elkaar. Staat er een nog niet in De Fokwijzer? Dan laten we hem opzoeken.</div>`},
 {bg:'c',k:'HENGSTENHOUDER?',t:'Staat jouw hengst er volledig in?',s:'',html:`<div class="big"><ul><li>Dekgeld, station en beschikbaarheid, <b>met bron</b>.</li><li>Prestaties, fokwaarden en gezondheid op één fiche.</li><li>Zo vinden fokkers hem bij het vergelijken.</li></ul></div><div class="nx">Vul aan op de fiche of stuur ons een DM.</div>`},
 {bg:'g',k:'JOUW BEURT',t:'Vergelijk je shortlist vandaag.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Tik op Hengsten vergelijken<br>2. Kies tot 4 hengsten en je merrie<br>3. Bewaar je favoriet in je eigen Fokwijzer<br><b>Link in bio</b></div><div class="nx">Tag een fokker die nog twijfelt 👇</div>`},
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
