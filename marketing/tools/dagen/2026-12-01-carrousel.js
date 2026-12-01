// Carrousel 1 december 2026: "Deel je fokkersprofiel" (schermbeelden uit 2026-12-01-schermen.js). node dagen/2026-12-01-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const LINK=`<div class="lk"><div class="url">fokwijzer.onrender.com/?fokker=<span>jouwstal</span></div><div class="pijl">↓</div><div class="ch"><b>Je bio</b><b>WhatsApp</b><b>Je website</b></div></div>`;
const S=[
 {bg:'g',k:'MIJN FOKWIJZER · FOKKERSPROFIEL DELEN',t:'Eén link naar je hele stal.',s:'Zet je fokkersprofiel in je bio, in WhatsApp of op je website. Gratis. Swipe →',html:LINK},
 {bg:'c',k:'1 · PUBLICEER',t:'Eerst je profiel online.',s:'Mijn Fokwijzer, Fokkersprofiel: vul de naam van je stal in en tik op Profiel publiceren. De rest kies je zelf.',img:'a_form.png'},
 {bg:'g',k:'2 · JE LINK',t:'Je eigen link staat klaar.',s:'Onder je profiel staat \'Link naar je profiel\'. Houd hem ingedrukt en kopieer het adres.',img:'c_link.png'},
 {bg:'c',k:'3 · IN JE BIO',t:'Plak hem in je bio.',s:'',html:`<div class="big"><ul><li><b>Instagram:</b> Profiel bewerken, bij Links.</li><li><b>Facebookpagina of website:</b> bij je contactgegevens.</li><li>Zo vindt iedereen die je stal bekijkt meteen je paarden.</li></ul></div>`},
 {bg:'g',k:'4 · IN WHATSAPP',t:'Stuur hem mee in een bericht.',s:'',html:`<div class="big"><ul><li>Naar een koper die een veulen zoekt.</li><li>Naar een hengstenhouder of een andere fokker.</li><li>In je status of in je fokkersgroep.</li></ul></div><div class="nx">Geen tien foto's en lange uitleg meer: één link.</div>`},
 {bg:'c',k:'5 · ZO ZIEN ZE HET',t:'Eén tik en ze zien je stal.',s:'Je verhaal, hoe ze je bereiken en je paarden met afstamming. Alles op je profiel is openbaar: vul enkel in wat je wil delen.',img:'d_vialink.png'},
 {bg:'g',k:'JOUW BEURT',t:'Deel je stal vandaag.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Tik op Mijn Fokwijzer<br>2. Open Fokkersprofiel en publiceer<br>3. Kopieer je link en deel hem<br><b>Link in bio</b></div><div class="nx">Tag een fokker die zijn stal wil laten zien 👇</div>`},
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
 await p.setContent(`<style>${css}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.img?' · echte paarden · profiel met testgegevens':''}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/slide${i+1}.png`});}
await b.close();})();
