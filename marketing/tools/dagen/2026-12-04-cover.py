# Eindbeeld en cover 4 december 2026 (1080x1920): 3 weken De Fokwijzer, de grote oproep
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232)
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
serif=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",s)
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
d.text((90,215),"D E   F O K W I J Z E R",font=sansb(36),fill=GO)
d.text((90,300),"3 weken.",font=serif(96),fill=C)
d.text((90,420),"Nu jij.",font=serif(96),fill=GO)
d.text((90,555),"Alles voor je fokkerij, op één plek.",font=sans(40),fill=C)
y=660
stappen=[("1","Wikigids","Afstamming en sport, met bron"),("2","Je stal en dossier","Merries, dekkingen, herinneringen"),("3","Combineer en deel","Score, inteelt, je fokkersprofiel")]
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
d.text((90,y+150),"Maak vandaag je eigen",font=sans(36),fill=C)
d.text((90,y+200),"Fokwijzer aan.",font=sans(36),fill=C)
im.save("marketing/2026-12-04/tiktok-cover.png")
