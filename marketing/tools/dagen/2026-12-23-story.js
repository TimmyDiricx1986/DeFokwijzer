// Story 23 december 2026: vaderbingo (de 9 vaders met de meeste nakomelingen in De Fokwijzer, zoals op /jm), met lege zone voor een vraagsticker en een link-sticker. node dagen/2026-12-23-story.js <map>
const { chromium } = require('playwright');const fs=require('fs');const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const V=['Diamant de Semilly','Chacco-Blue','Cornet Obolensky','Heartbreaker','For Pleasure','Aganix du Seigneur Z','Nabab de Rêve',"Emerald van 't Ruytershof",'Kannan'];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.setContent(`<style>body{margin:0;width:1080px;height:1920px;background:#13302A;color:#F6F1E8;font-family:'Source Sans 3',sans-serif}
.w{padding:230px 80px 0}.k{font-size:28px;letter-spacing:5px;font-weight:700;color:#B08A5A}h1{font-family:'Bitter',serif;font-size:76px;line-height:1.08;margin:24px 0 20px}
p{font-size:34px;line-height:1.4;margin:0 0 44px;opacity:.92}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.g div{background:#F6F1E8;color:#13302A;border:3px solid #B08A5A;border-radius:18px;height:175px;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 14px;font-family:'Bitter',serif;font-size:34px;font-weight:700;line-height:1.15}
.zone{margin-top:56px;height:380px;border:3px dashed rgba(176,138,90,.6);border-radius:26px}
.ft{position:absolute;bottom:150px;left:80px;font-size:26px;letter-spacing:4px;color:#B08A5A;font-weight:600}</style>
<div class="w"><div class="k">VADERBINGO · JUMPING MECHELEN</div><h1>Welke vader zie jij het vaakst?</h1><p>Zie je een zoon of dochter springen? Kruis aan. Kaart vol? Deel ze en tag @fokwijzer.</p>
<div class="g">${V.map(v=>`<div>${v}</div>`).join('')}</div><div class="zone"></div></div><div class="ft">DE FOKWIJZER · fokwijzer.onrender.com/jm</div>`,{waitUntil:'load'});
await p.waitForTimeout(300);await p.screenshot({path:D+'out/story.png'});await b.close();})();
