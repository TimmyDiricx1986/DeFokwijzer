// Carrousel 12 december 2026: "Moederlijn van de week: Qerly Chin" (schermbeelden uit 2026-12-12-schermen.js). node dagen/2026-12-12-carrousel.js <map>
const { chromium } = require('playwright');const fs=require('fs');const u=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const D=process.argv[2]+'/';fs.mkdirSync(D+'out',{recursive:true});
const S=[
 {bg:'g',k:'MOEDERLIJN VAN DE WEEK',t:'De lijn van Qerly Chin.',s:'Een merrie uit 1993. In De Fokwijzer staan 49 paarden in haar stamlijn, met hengsten tot op Nations Cup-niveau. Swipe →',img:'d_stamlijn.png'},
 {bg:'c',k:'1 · DE FICHE',t:'Qerly Chin, merrie, 1993.',s:'Van Chin Chin uit Kerly (v. Pachat II). Zeven dochters in De Fokwijzer, elk met een eigen tak in de stamlijn.',img:'a_fiche.png'},
 {bg:'g',k:'2 · NARCOTIQUE DE MUZE II',t:'1m50 met Eric Lamaze.',s:'Narcotique de Muze II (1997, v. Darco) sprong in 2009 1m50 in Wellington (bron: FEI). Haar dochter Sauterelle de la Pomme is de moeder van hengst Vagabond de la Pomme (2005).',img:'e_stam0.png'},
 {bg:'c',k:'3 · NARCOTIQUE DE MUZE IV',t:'Moeder van drie hengsten.',s:'Iron Man van \'t Meulenhof (2008, v. Parco), Denzel van \'t Meulenhof (2009, v. Marius Claudius) en Jenson van \'t Meulenhof Z (2009), Nations Cup-paard met Niels Bruynseels (bron: Zangersheide).',img:'e_stam1.png'},
 {bg:'g',k:'4 · WERLY CHIN DE MUZE',t:'Grootmoeder van Kasanova de la Pomme.',s:'',html:`<div class="big"><ul><li><b>Werly Chin de Muze</b> (1999, v. Nabab de Rêve) › Everlychin de la Pomme › <b>Kasanova de la Pomme</b> (2010, v. Bamako de Muze).</li><li><b>Barcelona 2022:</b> foutloos met Koen Vereecke in de finale van de Nations Cup, die België won.</li></ul></div><div class="nx">Afstamming uit De Fokwijzer. Sport: equnews.com</div>`},
 {bg:'c',k:'5 · LET OP BIJ COMBINEREN',t:'Zit Qerly Chin al in je merrie?',s:'Odina van Klapscheut (v. I Am Moerhoeve\'s Star) en Nixon van \'t Meulenhof (v. Denzel): allebei uit haar lijn. Virtueel veulen: Qerly Chin 4 x 5, goed voor 0,39% van de 1,61% inteelt.',img:'v_inteelt.png'},
 {bg:'g',k:'JOUW BEURT',t:'Zoek de moederlijn van je merrie.',s:'',html:`<div class="big"><b>fokwijzer.onrender.com</b><br>1. Zoek je merrie op<br>2. Tabblad Afstamming: Moederlijn<br>3. Virtueel veulen: check de inteelt<br><b>Link in bio</b></div><div class="nx">Uit welke lijn komt jouw merrie? Zet het in de comments 👇</div>`},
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
