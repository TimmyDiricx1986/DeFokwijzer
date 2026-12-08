// Carrousel 8 december 2026: "Hengst van de week: Diamant de Semilly" (schermbeelden uit 2026-12-08-schermen.js). node dagen/2026-12-08-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'HENGST VAN DE WEEK',t:'Diamant de Semilly.',s:'De hengst met de meeste nakomelingen in De Fokwijzer. Wat weet de wikigids over hem? Swipe →',img:'a_fiche.png'},
 {bg:'c',k:'1 · DE FICHE',t:'Selle Français, 1991, 173 cm.',s:'Van Le Tot de Semilly uit Venise des Cresles (v. Elf III). WFFS N/N. Tabblad Afstamming: 28,1% volbloed en de vader- en moederlijn.',img:'b_afstamming.png'},
 {bg:'g',k:'2 · IN DE SPORT',t:'Wereldkampioen met het team.',s:'',html:`<div class="big"><ul><li><b>Jerez 2002:</b> teamgoud op de Wereldruiterspelen, met Eric Levallois.</li><li><b>2002:</b> kampioen van Frankrijk.</li><li><b>2003:</b> teamzilver op het EK.</li></ul></div><div class="nx">Bron: equnews.com en horsemagazine.com</div>`},
 {bg:'c',k:'3 · IN DE FOKKERIJ',t:'Nummer 1 op de WBFSH-ranglijst.',s:'',html:`<div class="big"><ul><li><b>2015:</b> eerste bij de springhengsten van de WBFSH.</li><li><b>2016 en 2019 tot 2021:</b> tweede, in 2021 achter Chacco-Blue.</li><li>Hij stierf in februari 2022, bijna 31 jaar oud.</li></ul></div><div class="nx">Bron: horsemagazine.com en equnews.com</div>`},
 {bg:'g',k:'4 · ZIJN NAKOMELINGEN',t:'40 zonen en dochters in De Fokwijzer.',s:'Waaronder 19 hengsten: Emerald van \'t Ruytershof, Diarado, Dominator 2000 Z, Don VHP Z, Bond Jamesbond de Hay en Utamaro d\'Ecaussines Z.',img:'z_zoek.png'},
 {bg:'c',k:'5 · LET OP DE INTEELT',t:'Diamant zit vaak al in je merrie.',s:'',html:`<div class="big"><ul><li><b>35 paarden</b> in De Fokwijzer hebben hem als moedersvader, <b>29</b> als grootvader via een zoon.</li><li>Merrie én hengst van Diamant de Semilly? Dan krijgt het veulen <b>12,5%</b> inteelt.</li></ul></div><div class="nx">Check het vóór je dekt, bij Virtueel veulen.</div>`},
 {bg:'g',k:'JOUW BEURT',t:'Zit Diamant in jouw merrie?',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Zoek je merrie op<br>2. Tabblad Afstamming<br>3. Virtueel veulen: check de inteelt<br><b>Link in bio</b></div><div class="nx">Welke hengst moet volgende week aan bod komen? Zet het in de comments 👇</div>`},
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
