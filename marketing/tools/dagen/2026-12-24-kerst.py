# Kerstgroet als Instagram-story (1080x1920), 24/12/2026. Gebruik: python3 marketing/tools/dagen/2026-12-24-kerst.py <pad naar icon-512.png van main>
# Icoon: fokwijzer-render/public/icons/icon-512.png (main), onveranderd geschaald. Trui: marketing/2026-12-24/trui-digitaal.png.
import sys, random
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232);G2=(28,66,58)
OUT="marketing/2026-12-24"
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
def lora(s,w=700):
    f=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf",s)
    try:f.set_variation_by_axes([w])
    except Exception:pass
    return f
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
# zachte gouden sneeuw
random.seed(24)
for _ in range(90):
    x,y=random.randint(0,W),random.randint(0,H);r=random.choice([2,3,3,4,5])
    a=random.randint(60,160);col=tuple(int(G[i]+(GO[i]-G[i])*a/255) for i in range(3))
    d.ellipse((x-r,y-r,x+r,y+r),fill=col)
# icoon
ic=Image.open(sys.argv[1]).convert("RGB").resize((150,150),Image.LANCZOS)
m=Image.new("L",(150,150),0);ImageDraw.Draw(m).rounded_rectangle((0,0,149,149),radius=32,fill=255)
im.paste(ic,(90,130),m)
d.text((270,165),"DE FOKWIJZER",font=sansb(34),fill=GO)
d.text((270,215),"wenst je",font=sans(32),fill=C)
y=380
for t in ["Zalige","kerstdagen."]:
    d.text((90,y),t,font=lora(118),fill=C);y+=140
d.line((90,y+20,330,y+20),fill=GO,width=4);y+=60
for t in ["Bedankt dat je mee De Fokwijzer bouwt,","de gratis wikigids voor en door fokkers."]:
    d.text((90,y),t,font=sans(36),fill=C);y+=52
# trui
tr=Image.open(f"{OUT}/trui-digitaal.png").convert("RGBA")
tw=520;tr=tr.resize((tw,int(tr.height*tw/tr.width)),Image.LANCZOS)
ty=y+40
tm=Image.new("L",tr.size,0);ImageDraw.Draw(tm).rounded_rectangle((0,0,tr.width-1,tr.height-1),radius=28,fill=255)
im.paste(tr.convert("RGB"),(W-tw-60,ty),tm)  # trui op cremekaart, afgeronde hoeken
bx=90
d.text((bx,ty+40),"Tot woensdag",font=lora(54),fill=GO)
d.text((bx,ty+105),"30 december",font=lora(54),fill=GO)
d.text((bx,ty+180),"in Mechelen.",font=lora(54),fill=GO)
d.text((bx,ty+270),"Spot de trui,",font=sans(34),fill=C)
d.text((bx,ty+316),"scan de QR-code.",font=sans(34),fill=C)
y=max(ty+tr.height,ty+380)+40
# zone voor de link-sticker
d.rounded_rectangle((90,y,990,y+230),radius=28,outline=GO,width=3)
d.text((W//2,y+115),"plaats hier je link-sticker",font=sans(32),fill=(120,140,130),anchor="mm")
d.text((W//2,H-140),"Zet De Fokwijzer op je gsm vóór Mechelen",font=sans(32),fill=C,anchor="mm")
d.text((W//2,H-85),"fokwijzer.onrender.com/jm",font=lora(46,600),fill=GO,anchor="mm")
im.save(f"{OUT}/kerst-story.png");print("ok",y)
