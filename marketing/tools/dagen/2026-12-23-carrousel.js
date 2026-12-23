// Carrousel 23 december 2026: "Ga je naar Jumping Mechelen? Zo volg je het als fokker" (schermbeelden uit 2026-12-23-schermen.js,
// trui-digitaal.png uit marketing/2026-12-21, prijs-stamboomkaart.jpg uit public/jm van main). node dagen/2026-12-23-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:'+(f.endsWith('.jpg')?'image/jpeg':'image/png')+';base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const V=['Diamant de Semilly','Chacco-Blue','Cornet Obolensky','Heartbreaker','For Pleasure','Aganix du Seigneur Z','Nabab de Rêve',"Emerald van 't Ruytershof",'Kannan'];
const S=[
 {bg:'g',k:'JUMPING MECHELEN · 26 TOT 30 DECEMBER',t:'Ga je naar Jumping Mechelen? Zo volg je het als fokker.',s:'Vier dingen die je in de Nekkerhal met De Fokwijzer doet. Swipe →',img:'a_jm.png'},
 {bg:'c',k:'VOORAF · OP JE GSM',t:'Zet De Fokwijzer op je beginscherm.',s:'',html:`<div class="big"><ul><li><b>Android:</b> tik bovenaan op "Installeer de app".</li><li><b>iPhone:</b> tik in Safari op Deel en kies "Zet op beginscherm".</li><li>Paarden die je al bekeek, openen ook bij zwak bereik in de hal.</li></ul></div><div class="nx">Gratis, zonder App Store of Play Store.</div>`},
 {bg:'g',k:'IN DE PISTE',t:'Hoor je een naam? Zoek het paard op.',s:'Vader, moeder, moedersvader, stokmaat en bronnen. Hier Cornet Obolensky (BWP, 1999). Hengsten en merries staan erin, ruinen niet.',img:'b_fiche.png'},
 {bg:'c',k:'VADERBINGO',t:'Welke vader zie jij het vaakst?',s:'Zie je een zoon of dochter van een van deze vaders springen? Kruis aan.',html:`<div class="bingo">${V.map(v=>`<div>${v}</div>`).join('')}</div><div class="nx">De 9 vaders met de meeste nakomelingen in De Fokwijzer. Kaart vol? Deel ze in je story en tag @fokwijzer.</div>`},
 {bg:'g',k:'ZAG JE EEN HENGST DIE JE BEVALT?',t:'Zet hem naast je merrie.',s:'Virtueel veulen, zonder account: score, inteelt en stamboom van het veulen. Hier Cornet Obolensky x Odina van Klapscheut: 88, inteelt 0,96%.',img:'c_comb.png'},
 {bg:'c',k:'WEDSTRIJD · 26/12 TOT EN MET 3/1',t:'Doe mee met #droomveulen.',s:'',html:`<div class="rij"><ol><li>Maak een virtueel veulen met een hengst die in Mechelen aan de start kwam.</li><li>Maak een schermafbeelding met score en inteelt.</li><li>Deel ze met <b>#droomveulen</b> en tag <b>@fokwijzer</b>, met één zin waarom.</li></ol><figure><img src="${u(D+'prijs-stamboomkaart.jpg')}"><figcaption>1e prijs: je droomveulen ingekaderd, plus een trui</figcaption></figure></div><div class="nx">Een jury kiest, geen loting. Reglement op fokwijzer.onrender.com/jm</div>`},
 {bg:'g',k:'WOENSDAG 30 DECEMBER',t:'Spot de trui. Scan. Spreek ons aan.',s:'',html:`<div class="trui"><img src="${u(D+'trui-digitaal.png')}"></div><div class="lk"><div class="url">fokwijzer.onrender.com<span>/jm</span> · link in bio</div></div><div class="nx" style="text-align:center">Ga jij? Tag wie met je meegaat 👇</div>`},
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
.mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:60px}
.ft{position:absolute;left:84px;right:84px;bottom:34px;display:flex;justify-content:space-between;font-size:22px;letter-spacing:3px;color:#B08A5A;font-weight:600}
.big{border:3px solid #B08A5A;border-radius:24px;padding:40px 44px}
li{margin:0 0 22px}.big ul{margin:0;padding-left:34px;font-size:37px;line-height:1.45}
b{font-family:'Bitter',serif;color:#B08A5A}
.nx{margin-top:40px;font-size:31px;opacity:.88}
.bingo{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.bingo div{border:3px solid #B08A5A;border-radius:18px;height:170px;display:flex;align-items:center;justify-content:center;text-align:center;padding:10px 16px;font-family:'Bitter',serif;font-size:33px;font-weight:700;line-height:1.15;background:#fff}
.rij{display:flex;gap:40px;align-items:center}.rij ol{flex:1;margin:0;padding-left:44px;font-size:34px;line-height:1.4}
.rij figure{margin:0;width:400px;text-align:center}.rij img{width:400px;border-radius:12px;box-shadow:0 14px 34px rgba(0,0,0,.25)}
figcaption{font-size:24px;margin-top:14px;opacity:.85}
.trui{display:flex;justify-content:center;flex:1;min-height:0}.trui img{max-height:640px;max-width:900px;object-fit:contain}
.lk{display:flex;flex-direction:column;align-items:center;margin-top:20px}
.url{background:#F6F1E8;color:#13302A;border:4px solid #B08A5A;border-radius:60px;padding:24px 40px;font-size:36px;font-weight:600}
.url span{color:#B08A5A}`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350},deviceScaleFactor:1});
for(let i=0;i<S.length;i++){const s=S[i];
 const inner=s.img?`<div class="ph"><img src="${u(D+s.img)}"></div>`:`<div class="mid">${s.html}</div>`;
 await p.setContent(`<style>${css}</style><div class="w ${s.bg}"><div class="k">${s.k}</div><h1>${s.t}</h1>${s.s?`<p>${s.s}</p>`:''}${inner}<div class="ft"><span>DE FOKWIJZER${s.img?' · echte gegevens uit de database':''}</span><span>${i+1} / ${S.length}</span></div></div>`,{waitUntil:'load'});
 await p.waitForTimeout(300);await p.screenshot({path:`${D}out/slide${i+1}.png`});}
await b.close();})();
