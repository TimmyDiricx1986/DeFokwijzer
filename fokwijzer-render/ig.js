const {chromium}=require("playwright");
(async()=>{const b=await chromium.launch();
const UA={android:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 Instagram 360.0.0.0 Android",ios:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 360.0.0.0 (iPhone15,2; iOS 18_1)",gewoon:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36"};
for(const [k,ua] of Object.entries(UA)){for(const loc of ["nl-BE","en-GB"]){if(k==="gewoon"&&loc==="en-GB")continue;
const ctx=await b.newContext({viewport:{width:390,height:800},userAgent:ua,locale:loc});const pg=await ctx.newPage();
await pg.goto("http://localhost:8811/jm.html?bron=instagram",{waitUntil:"load"});await pg.waitForTimeout(2500);
const r=await pg.evaluate(()=>{const x=document.getElementById("fwInApp");return x?{tekst:x.innerText.slice(0,170),link:(x.querySelector("a")||{}).href}:null});
console.log(k,loc,JSON.stringify(r));if(k!=="gewoon"&&loc==="nl-BE")await pg.screenshot({path:`/tmp/ig-${k}.png`});await ctx.close()}}
await b.close()})();
