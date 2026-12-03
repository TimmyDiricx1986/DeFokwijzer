// Carrousel 3 december 2026: "Vul een paard aan, met bron" (schermbeelden uit 2026-12-03-schermen.js). node dagen/2026-12-03-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const LINK=`<div class="lk"><div class="url">fokwijzer.onrender.com/?fokker=<span>jouwstal</span></div><div class="pijl">↓</div><div class="ch"><b>Je bio</b><b>WhatsApp</b><b>Je website</b></div></div>`;
const S=[
 {bg:'g',k:'WIKI · PAARDEN AANVULLEN',t:'Weet jij meer over dit paard?',s:'De Fokwijzer is een wiki voor en door fokkers, met een bron bij elk gegeven. Zo vul je aan wat ontbreekt. Swipe →',img:'a_fiche.png'},
 {bg:'c',k:'1 · ZOEK HET PAARD',t:'Kijk wat er nog ontbreekt.',s:'Bovenaan zie je hoe volledig de fiche is. Bij Gegevens staat eerlijk \'onbekend\' wat nog niemand aanvulde.',img:'b_gegevens.png'},
 {bg:'g',k:'2 · BRON TOEVOEGEN',t:'Zet er een bron bij.',s:'Tabblad Bronnen: de naam van de bron en een link. Het stamboek, de FEI, een veilingcatalogus. De datum komt er vanzelf bij.',img:'c_bronnen.png'},
 {bg:'c',k:'3 · OPMERKINGEN',t:'Klopt er iets niet? Zeg het.',s:'Bij Opmerkingen vul je aan of verbeter je wat er over het paard staat. Vermeld je bron bij Bronnen.',img:'d_opm.png'},
 {bg:'g',k:'4 · NIET GEVONDEN?',t:'Laat het paard opzoeken.',s:'Mijn Fokwijzer, Paard toevoegen: geef de naam, en eventueel een link of printscreen. De data-agent zoekt het op en zet alles klaar om na te kijken.',img:'e_toevoegen.png'},
 {bg:'c',k:'WAAROM MET BRON',t:'Zo kan elke fokker het nakijken.',s:'',html:`<div class="big"><ul><li>Elk gegeven met naam, link en datum van de bron.</li><li>Wat niemand weet, blijft <b>onbekend</b>. Geen gokwerk.</li><li>Hoe meer fokkers aanvullen, hoe vollediger elke fiche.</li></ul></div>`},
 {bg:'g',k:'JOUW BEURT',t:'Zoek vandaag je merrie op.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Zoek je merrie of hengst<br>2. Kijk wat er ontbreekt<br>3. Voeg een bron toe<br><b>Link in bio</b></div><div class="nx">Gratis account nodig. Tag een fokker die zijn moederlijn door en door kent 👇</div>`},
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
.big{margin-top:60px;border:3px solid #B08A5A;border-radius:24px;padding:40px 44px;font-size:40px;line-height:1.7}
li{margin:0 0 22px}.big ul{margin:0;padding-left:34px;font-size:36px;line-height:1.45}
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
 await p.setContent(`<style>${css}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.img?' · echte fiche uit de database':''}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/slide${i+1}.png`});}
await b.close();})();
