// Carrousel 19 december 2026: "Gratis. En zo begin je, in 4 stappen." (herwerking van 17/11 en 21/11, schermbeelden uit 2026-12-19-schermen.js). node dagen/2026-12-19-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'GRATIS · VOOR ELKE FOKKER',t:'Gratis. En zo begin je, in 4 stappen.',s:'Een wikigids voor en door fokkers, en je eigen Fokwijzer erbij. Geen addertje. Swipe →',img:'a_start.png'},
 {bg:'c',k:'WAAROM GRATIS?',t:'Elke fokker weet een stukje.',s:'',html:`<div class="big"><ul><li>De ene kent de <b>moederlijn</b>, de andere volgt de <b>sport</b>.</li><li>Samen maken we de gids compleet, met de <b>stamboeken</b> als bron.</li><li>Hoe meer fokkers meedoen, hoe beter hij wordt. Daarom is hij gratis.</li></ul></div><div class="nx">Lezen kan zonder account. Je eigen Fokwijzer is ook gratis.</div>`},
 {bg:'g',k:'STAP 1 · ACCOUNT',t:'Maak een gratis account.',s:'Tik op Mijn Fokwijzer, kies Fokwijzer-profiel en je kan meteen aan de slag.',img:'c_account.png',ft:'voorbeeld met testaccount'},
 {bg:'c',k:'STAP 2 · MIJN STAL',t:'Typ de naam van je merrie. Tik erop.',s:'De afstamming komt mee uit de wikigids. Staat ze er niet in? Laat het automatisch opzoeken.',img:'d_stal.png'},
 {bg:'g',k:'STAP 3 · MERRIEDOSSIER',t:'Een dossier per merrie.',s:'Hengstigheid, dekking, drachtcontrole, geboorte, vaccins. Met herinneringen per mail. Je dierenarts beslist.',img:'e_dossier2.png'},
 {bg:'c',k:'STAP 4 · COMBINATIES',t:'Welke hengst past bij je merrie?',s:'Score en inteelt van het veulen, nog vóór je dekt. Hier Emerald van \'t Ruytershof x Odina van Klapscheut: 88.',img:'f_comb.png'},
 {bg:'g',k:'JOUW BEURT',t:'Werkt iemand nog in een schrift?',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Gratis account<br>2. Je merrie in Mijn stal<br>3. Merriedossier<br>4. Combinaties<br><b>Link in bio</b></div><div class="nx">Stuur dit naar een fokker die nog in een schrift werkt 👇</div>`},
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
 await p.setContent(`<style>${css}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.ft?' · '+s.ft:(s.img?' · echte gegevens uit de database':'')}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/slide${i+1}.png`});}
await b.close();})();
