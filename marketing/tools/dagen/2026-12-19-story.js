// Story 19 december 2026 (bij de carrousel "Gratis. En zo begin je, in 4 stappen."), 1080x1920 met lege zone voor de poll. node dagen/2026-12-19-story.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';
const html=`<style>body{margin:0;width:1080px;height:1920px;background:#13302A;color:#F6F1E8;font-family:'Source Sans 3',sans-serif;overflow:hidden}
.w{padding:150px 90px 0}.k{font-size:30px;letter-spacing:6px;font-weight:700;color:#B08A5A}
h1{font-family:'Bitter',serif;font-size:84px;line-height:1.08;margin:26px 0 30px}
.st{font-size:42px;line-height:1.75}.st b{font-family:'Bitter',serif;color:#B08A5A;margin-right:14px}
.zone{position:absolute;left:90px;right:90px;top:1060px;height:430px;display:flex;align-items:center;justify-content:center;color:rgba(246,241,232,.35);font-size:32px}
.ft{position:absolute;left:90px;right:90px;bottom:130px;font-size:38px;text-align:center}.ft span{color:#B08A5A;font-weight:700}</style>
<div class="w"><div class="k">GRATIS · IN 4 STAPPEN</div><h1>Zo begin je met je eigen Fokwijzer.</h1>
<div class="st"><b>1</b>Gratis account<br><b>2</b>Je merrie in Mijn stal<br><b>3</b>Merriedossier<br><b>4</b>Combinaties</div></div>
<div class="zone"></div>
<div class="ft"><span>fokwijzer.onrender.com</span> · link in bio</div>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
await p.setContent(html,{waitUntil:'load'});await p.waitForTimeout(300);await p.screenshot({path:D+'story.png'});await b.close();})();
