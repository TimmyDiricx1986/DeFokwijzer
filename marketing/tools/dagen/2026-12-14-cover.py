# Eindbeeld en cover 14 december 2026 (1080x1920): je fokplannen voor 2027 bewaren
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232)
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
serif=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",s)
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
d.text((90,190),"C O M B I N A T I E S",font=sansb(36),fill=GO)
d.text((90,275),"Je fokplannen",font=serif(92),fill=C)
d.text((90,390),"voor 2027.",font=serif(92),fill=GO)
d.text((90,520),"Bewaard, met naam, notitie en PDF.",font=sans(38),fill=C)
y=610
rij=[("Veulen 2027","Emerald van 't Ruytershof x Coriana","89"),("Plan B","Kannan x Coriana van Klapscheut","87")]
for n,s,sc in rij:
    d.rounded_rectangle((90,y,990,y+180),radius=22,fill=C)
    d.text((135,y+38),n,font=serif(50),fill=G)
    d.text((135,y+115),s,font=sans(32),fill=(80,90,85))
    d.text((945,y+90),sc,font=serif(80),fill=GO,anchor="rm")
    y+=210
d.text((90,y+5),"Score op 100 zoals De Fokwijzer ze berekent.",font=sans(30),fill=C)
y+=80
for i,t in enumerate(["1. Bewaar je combinatie","2. Geef ze een naam en notitie","3. Fokadvies als PDF"]):
    d.text((90,y+i*62),t,font=sansb(40),fill=C)
y+=220
d.line((90,y,990,y),fill=GO,width=3)
d.text((90,y+45),"Jouw plannen?",font=serif(56),fill=C)
d.text((990,y+51),"link in bio →",font=sansb(46),fill=GO,anchor="ra")
d.text((90,y+140),"Gratis in je eigen Fokwijzer.",font=sans(36),fill=C)
im.save("marketing/2026-12-14/tiktok-cover.png")
