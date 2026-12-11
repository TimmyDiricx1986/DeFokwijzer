# Eindbeeld en cover 11 december 2026 (1080x1920): drie hengsten van je shortlist, één merrie
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232)
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
serif=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",s)
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
d.text((90,200),"V I R T U E E L   V E U L E N",font=sansb(36),fill=GO)
d.text((90,285),"3 hengsten.",font=serif(96),fill=C)
d.text((90,405),"1 merrie.",font=serif(96),fill=GO)
d.text((90,540),"Met Coriana van Klapscheut (BWP, 2002):",font=sans(36),fill=C)
y=630
rij=[("Emerald van 't Ruytershof","89","inteelt 0,1%"),("Kannan","87","inteelt 1,66%"),("Chacco-Blue","86","inteelt 0,12%")]
for n,s,i in rij:
    d.rounded_rectangle((90,y,990,y+170),radius=22,fill=C)
    d.text((135,y+42),n,font=serif(46),fill=G)
    d.text((135,y+112),i,font=sans(34),fill=(80,90,85))
    d.text((945,y+85),s,font=serif(80),fill=GO,anchor="rm")
    y+=200
d.text((90,y+10),"Score op 100 zoals De Fokwijzer ze berekent.",font=sans(30),fill=C)
y+=90
d.line((90,y,990,y),fill=GO,width=3)
d.text((90,y+50),"Jouw shortlist?",font=serif(56),fill=C)
d.text((990,y+56),"link in bio →",font=sansb(46),fill=GO,anchor="ra")
d.text((90,y+150),"De score is een hulpmiddel:",font=sans(36),fill=C)
d.text((90,y+200),"de keuze blijft de jouwe.",font=sans(36),fill=C)
im.save("marketing/2026-12-11/tiktok-cover.png")
