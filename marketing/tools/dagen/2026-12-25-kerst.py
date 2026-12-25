# Kerststory 25/12/2026 (variant van 24/12): "Welk droomveulen ligt onder jouw kerstboom?"
# Gebruik: python3 marketing/tools/dagen/2026-12-25-kerst.py <pad naar icon-512.png van main>
# Gegevens uit wachtrij/paarden.json; score 88 en inteelt 0,96% zoals de site ze berekende (pakket 23/12).
import sys, random
from PIL import Image, ImageDraw, ImageFont
W,H=1080,1920
G=(19,48,42);GO=(176,138,90);C=(246,241,232);G2=(28,66,58);GR=(120,140,130)
OUT="marketing/2026-12-25"
im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
def lora(s,w=700):
    f=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf",s)
    try:f.set_variation_by_axes([w])
    except Exception:pass
    return f
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
random.seed(25)
for _ in range(80):
    x,y=random.randint(0,W),random.randint(0,H);r=random.choice([2,3,3,4,5])
    a=random.randint(60,150);col=tuple(int(G[i]+(GO[i]-G[i])*a/255) for i in range(3))
    d.ellipse((x-r,y-r,x+r,y+r),fill=col)
ic=Image.open(sys.argv[1]).convert("RGB").resize((130,130),Image.LANCZOS)
m=Image.new("L",(130,130),0);ImageDraw.Draw(m).rounded_rectangle((0,0,129,129),radius=28,fill=255)
im.paste(ic,(90,120),m)
d.text((245,148),"DE FOKWIJZER",font=sansb(32),fill=GO)
d.text((245,195),"Zalig kerstfeest",font=sans(32),fill=C)
y=300
for t in ["Welk droomveulen","ligt onder jouw","kerstboom?"]:
    d.text((90,y),t,font=lora(90),fill=C);y+=104
d.line((90,y+16,330,y+16),fill=GO,width=4);y+=50
# stamboomkaart (creme kaart)
cx0,cy0,cx1=70,y+10,W-70
cy1=cy0+600
d.rounded_rectangle((cx0,cy0,cx1,cy1),radius=30,fill=C)
d.text((cx0+50,cy0+40),"VIRTUEEL VEULEN",font=sansb(28),fill=GO)
d.text((cx0+50,cy0+82),"Ons kerstveulen",font=lora(56),fill=G)
def box(x,y,w,h,lab,naam,sub):
    d.rounded_rectangle((x,y,x+w,y+h),radius=18,fill=(236,228,214))
    d.text((x+26,y+20),lab,font=sansb(24),fill=GO)
    d.text((x+26,y+56),naam,font=lora(38,700),fill=G)
    d.text((x+26,y+108),sub,font=sans(24),fill=(70,90,84))
bx=cx0+40;bw=cx1-cx0-80
box(bx,cy0+175,bw,160,"VADER","Cornet Obolensky","hengst, 1999 · Clinton x Heartbreaker")
box(bx,cy0+355,bw,160,"MOEDER","Odina van Klapscheut","merrie, 2014 · I am Moerhoeve's Star x Landor S")
d.text((bx+10,cy0+528),"Score 88/100",font=lora(40,700),fill=G)
d.text((cx1-50,cy0+535),"inteelt veulen 0,96%",font=sans(30),fill=(70,90,84),anchor="ra")
y=cy1+40
d.text((90,y),"Morgen start #droomveulen.",font=lora(50),fill=GO);y+=80
for t in ["Zet een hengst uit Jumping Mechelen naast","je merrie en deel je droomveulen.","Van 26 december tot en met 3 januari."]:
    d.text((90,y),t,font=sans(32),fill=C);y+=46
y+=30
d.rounded_rectangle((90,y,990,y+150),radius=28,outline=GO,width=3)
d.text((W//2,y+75),"plaats hier je link-sticker",font=sans(30),fill=GR,anchor="mm")
d.text((W//2,H-140),"Zet De Fokwijzer op je gsm vóór woensdag 30/12",font=sans(31),fill=C,anchor="mm")
d.text((W//2,H-85),"fokwijzer.onrender.com/jm",font=lora(46,600),fill=GO,anchor="mm")
im.save(f"{OUT}/kerst-story.png");print("ok",y)
