// Carrousel 2 januari 2027: "Eén link naar je hele stal" (herwerking van 28/11 en 1/12; schermbeelden uit 2027-01-02-schermen.js).
// node dagen/2027-01-02-carrousel.js <map> [hoogte: 1350 voor Instagram, 1920 voor TikTok] [voorvoegsel]
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const LINK=`<div class="lk"><div class="url">fokwijzer.onrender.com/?fokker=<span>jouwstal</span></div><div class="pijl">↓</div><div class="ch"><b>Je bio</b><b>WhatsApp</b><b>Je website</b></div></div>`;
const S=[
 {bg:'g',k:'FOKKERSPROFIEL · NIEUW IN 2027?',t:'Eén link naar je hele stal.',s:'Je paarden met afstamming, je verhaal en hoe ze je bereiken. Gratis. Swipe →',html:LINK},
 {bg:'c',k:'1 · PUBLICEER',t:'Zet je profiel online.',s:'Mijn Fokwijzer, Fokkersprofiel. Enkel de naam van je stal is verplicht, de rest kies je zelf.',img:'a_form.png'},
 {bg:'g',k:'2 · KOPIEER',t:'Je eigen link staat klaar.',s:'Na het publiceren staat onder je profiel \'Link naar je profiel\'. Houd hem ingedrukt en kopieer.',img:'c_link.png'},
 {bg:'c',k:'3 · DEEL',t:'Plak hem waar fokkers kijken.',s:'',html:`<div class="big"><ul><li><b>Je bio</b> op Instagram of Facebook.</li><li><b>WhatsApp</b> naar een koper, een hengstenhouder of je fokkersgroep.</li><li><b>Je website</b> bij je contactgegevens.</li></ul></div><div class="nx">Geen tien foto's en lange uitleg meer: één link.</div>`},
 {bg:'g',k:'4 · ZO ZIEN ZE HET',t:'Eén tik en ze zien je stal.',s:'Mijn stal en je merriedossier blijven privé. Op je profiel komt enkel wat jij invult en aanvinkt.',img:'d_vialink.png'},
 {bg:'c',k:'JOUW BEURT',t:'Deel je stal vandaag.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Tik op Mijn Fokwijzer<br>2. Open Fokkersprofiel en publiceer<br>3. Kopieer je link en deel hem<br><b>Link in bio</b></div><div class="nx">Tag een fokker die zijn stal wil laten zien 👇</div>`},
];
const H=+(process.argv[3]||1350), PF=process.argv[4]||'slide';
const css=()=>`
body{margin:0;width:1080px;height:${H}px;font-family:'Source Sans 3',sans-serif;overflow:hidden}
.w{width:1080px;height:${H}px;box-sizing:border-box;padding:${H>1500?'170px 84px 150px':'84px 84px 70px'};position:relative;display:flex;flex-direction:column}
.g{background:#13302A;color:#F6F1E8}.c{background:#F6F1E8;color:#13302A}
.k{font-size:26px;letter-spacing:5px;font-weight:700;color:#B08A5A}
h1{font-family:'Bitter',serif;font-weight:700;font-size:64px;line-height:1.08;margin:22px 0 18px}
p{font-size:31px;line-height:1.38;margin:0;opacity:.92;max-width:910px}
.ph{margin-top:38px;flex:1;overflow:hidden;border-radius:36px 36px 0 0;border:6px solid #B08A5A;border-bottom:none;background:#fff;align-self:center;width:${H>1500?740:620}px;box-shadow:0 20px 50px rgba(0,0,0,.25)}
.ph img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:60px}.mid>.big,.mid>.lk{margin-top:0}
.ft{position:absolute;left:84px;right:84px;bottom:${H>1500?120:34}px;display:flex;justify-content:space-between;font-size:22px;letter-spacing:3px;color:#B08A5A;font-weight:600}
.big{margin-top:60px;border:3px solid #B08A5A;border-radius:24px;padding:40px 44px;font-size:40px;line-height:1.7}
li{margin:0 0 22px}.big ul{margin:0;padding-left:34px;font-size:36px;line-height:1.45}
.big b{font-family:'Bitter',serif;color:#B08A5A}
.nx{margin-top:44px;font-size:32px;opacity:.88}
.lk{margin-top:90px;display:flex;flex-direction:column;align-items:center}
.url{background:#F6F1E8;color:#13302A;border:4px solid #B08A5A;border-radius:60px;padding:30px 44px;font-size:38px;font-weight:600}
.url span{color:#B08A5A}
.pijl{font-size:90px;color:#B08A5A;margin:26px 0}
.ch{display:flex;gap:26px}.ch b{font-family:'Bitter',serif;font-size:38px;border:3px solid #B08A5A;border-radius:22px;padding:22px 30px;color:#F6F1E8}`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:H},deviceScaleFactor:1});
for(let i=0;i<S.length;i++){const s=S[i];
 const inner=s.img?`<div class="ph"><img src="${u(D+s.img)}"></div>`:`<div class="mid">${s.html}</div>`;
 await p.setContent(`<style>${css()}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.img?' · echte paarden · profiel met testgegevens':''}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/${PF}${i+1}.png`});}
await b.close();})();
