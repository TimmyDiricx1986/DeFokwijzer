# Eindbeeld en cover 9 december 2026 (1080x1920): je merrie klaar voor het dekseizoen
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232)
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
serif=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",s)
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
d.text((90,215),"F O K K E R S T I P",font=sansb(36),fill=GO)
d.text((90,300),"Dekseizoen?",font=serif(96),fill=C)
d.text((90,420),"Begin nu.",font=serif(96),fill=GO)
d.text((90,555),"Je merrie klaar in het merriedossier.",font=sans(38),fill=C)
y=660
stappen=[("1","Controle","Zet een afspraak klaar"),("2","Conditie","Volg haar conditiescore op"),("3","Zorg op schema","Vaccins en ontworming")]
for n,t,s in stappen:
    d.rounded_rectangle((90,y,990,y+176),radius=22,fill=C)
    d.text((140,y+88),n,font=serif(66),fill=GO,anchor="lm")
    d.text((230,y+40),t,font=serif(52),fill=G)
    d.text((230,y+112),s,font=sans(34),fill=(80,90,85))
    y+=208
y+=40
d.line((90,y,990,y),fill=GO,width=3)
d.text((90,y+50),"Gratis",font=serif(56),fill=C)
d.text((990,y+56),"link in bio →",font=sansb(46),fill=GO,anchor="ra")
d.text((90,y+150),"Je dierenarts beslist.",font=sans(36),fill=C)
d.text((90,y+200),"Bewaar deze voor later.",font=sans(36),fill=C)
im.save("marketing/2026-12-09/tiktok-cover.png")
