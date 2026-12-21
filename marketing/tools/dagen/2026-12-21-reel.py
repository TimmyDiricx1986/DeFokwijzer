# Reel 21/12/2026 "Zie je deze trui op Jumping Mechelen?" en story met het antwoord op de zondagsquiz.
# Trui: fokwijzer-render/public/jm/prijs-trui.jpg (main). Scherm: /jm op de nabouw (jm-scherm.png, 1080x1920).
# Feit van de site (/jm): "Op dinsdag 29 december lopen we rond in de trui van De Fokwijzer, met een QR-code op de rug."
# Versie 3 (op vraag van Timmy): digitale versie van de echte trui, zonder achtergrond (trui-digitaal.png,
# gemaakt met marketing/tools/trui-digitaal.py uit Timmy's foto trui-echt.jpg).
# Gebruik: python3 marketing/tools/dagen/2026-12-21-reel.py
import subprocess, os, sys, qrcode
from PIL import Image, ImageDraw, ImageFont
OUT="marketing/2026-12-21"; os.makedirs(OUT,exist_ok=True)
W,H=1080,1920
G=(19,48,42);G2=(28,66,58);GO=(176,138,90);C=(246,241,232);MUTE=(150,170,160)
def lora(s,w=700):
    f=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf",s)
    try:f.set_variation_by_axes([w])
    except Exception:pass
    return f
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
URL="https://fokwijzer.onrender.com/jm?bron=jm"
def qr(size):
    q=qrcode.QRCode(border=2,box_size=10,error_correction=qrcode.constants.ERROR_CORRECT_M);q.add_data(URL);q.make()
    return q.make_image(fill_color=(19,48,42),back_color=(246,241,232)).convert("RGB").resize((size,size),Image.NEAREST)
subprocess.run(["python3","marketing/tools/trui-digitaal.py",f"{OUT}/trui-echt.jpg",f"{OUT}/trui-digitaal.png"],check=True)
dig=Image.open(f"{OUT}/trui-digitaal.png").convert("RGB")
trui=dig.crop((20,40,1180,1240))
rug=dig.crop((280,200,920,1000))
def base(kop):
    im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
    d.text((90,230),kop,font=sansb(36),fill=GO); d.line((90,290,330,290),fill=GO,width=4)
    d.text((W//2,H-230),"fokwijzer.onrender.com/jm",font=lora(44,600),fill=GO,anchor="mm")
    return im,d
def truikaart(im,y,w=900):
    t=trui.resize((w,int(w*trui.height/trui.width)),Image.LANCZOS)
    m=Image.new("L",t.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,*t.size),radius=30,fill=255)
    im.paste(t,((W-w)//2,y),m); return y+t.height
# 1: haak
im,d=base("JUMPING MECHELEN · NEKKERHAL")
y=360
for t in ["Zie je deze trui","op Jumping","Mechelen?"]:
    d.text((90,y),t,font=lora(104),fill=C); y+=125
y=truikaart(im,y+30,690)
d.text((W//2,y+70),"Dinsdag 29 december",font=lora(60,600),fill=GO,anchor="mm")
im.save(f"{OUT}/reel-1.png")
# 2: QR op de rug
im,d=base("DINSDAG 29 DECEMBER")
y=360
for t in ["Op de rug:","een QR-code."]:
    d.text((90,y),t,font=lora(104),fill=C); y+=125
y+=40
for t in ["Scan en zoek elk paard op","dat je ziet springen."]:
    d.text((90,y),t,font=sans(46),fill=GO); y+=64
r=rug.resize((600,int(600*rug.height/rug.width)),Image.LANCZOS)
m=Image.new("L",r.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,*r.size),radius=30,fill=255)
im.paste(r,(240,y+40),m)
im.save(f"{OUT}/reel-2.png")
# 3: het scherm van /jm
im,d=base("ZO ZIE JE HET OP JE GSM")
y=360
for t in ["Zet een hengst","uit Mechelen naast","je merrie."]:
    d.text((90,y),t,font=lora(88),fill=C); y+=105
s=Image.open(f"{OUT}/jm-scherm.png").convert("RGB").crop((0,225,1080,1530))  # zonder taalknop en link bovenaan
sw=760; s=s.resize((sw,int(sw*s.height/s.width)),Image.LANCZOS)
x=(W-sw)//2; d.rounded_rectangle((x-18,y+22,x+sw+18,y+40+s.height+18),radius=40,fill=(10,30,26),outline=GO,width=4)
m=Image.new("L",s.size,0);ImageDraw.Draw(m).rounded_rectangle((0,0,*s.size),radius=26,fill=255)
im.paste(s,(x,y+40),m)
im.save(f"{OUT}/reel-3.png")
# 4: eindbeeld
im,d=base("DINSDAG 29 DECEMBER · NEKKERHAL")
y=380
for t in ["Spot de trui.","Scan.","Spreek ons aan."]:
    d.text((90,y),t,font=lora(110),fill=C); y+=135
y+=30
for t in ["Doe mee met #droomveulen,","van 26/12 tot en met 3/1."]:
    d.text((90,y),t,font=sans(46),fill=GO); y+=64
d.text((W//2,y+30),"Of scan hier al:",font=sans(34),fill=MUTE,anchor="mm"); y+=20
q=qr(420); d.rounded_rectangle((320,y+50,760,y+490),radius=24,fill=C); im.paste(q,(330,y+60))
d.text((W//2,y+580),"De Fokwijzer",font=lora(76),fill=C,anchor="mm")
d.text((W//2,y+655),"Gratis wikigids voor fokkers",font=sans(36),fill=MUTE,anchor="mm")
im.save(f"{OUT}/reel-cover.png")
# story: antwoord op de zondagsquiz van 20/12 (Vigo d'Arsouilles, v. Nabab de Reve, wachtrij/paarden.json)
im,d=base("ZONDAGSQUIZ · HET ANTWOORD")
d.text((W//2,H-230),"fokwijzer.onrender.com",font=lora(44,600),fill=GO,anchor="mm")
d.rectangle((0,H-290,W,H-170),fill=G); d.text((W//2,H-230),"fokwijzer.onrender.com",font=lora(44,600),fill=GO,anchor="mm")
y=360
d.text((90,y),"Het was B:",font=lora(100),fill=C); y+=125
d.text((90,y),"Nabab de Rêve.",font=lora(100),fill=GO); y+=170
d.rounded_rectangle((90,y,990,y+150),radius=22,fill=C)
d.text((130,y+28),"Vigo d'Arsouilles",font=lora(62),fill=G)
d.text((132,y+104),"hengst · 1998",font=sans(30),fill=(90,110,100)); y+=190
for k,v,hl in [("Vader","Nabab de Rêve",True),("Moeder","Illico d'Arsouilles",False),("Moedersvader","Fleuri du Manoir",False)]:
    d.rounded_rectangle((90,y,990,y+110),radius=18,fill=G2,outline=GO if hl else None,width=4)
    d.text((125,y+38),k.upper(),font=sansb(28),fill=GO)
    d.text((430,y+55),v,font=lora(52 if hl else 44,700),fill=GO if hl else C,anchor="lm"); y+=130
y+=30
d.text((90,y),"Had jij het juist? Volgende zondag: nieuwe quiz.",font=sans(36),fill=C)
d.rounded_rectangle((90,y+90,990,y+360),radius=28,outline=GO,width=3)
d.text((W//2,y+225),"plaats hier de link-sticker",font=sans(32),fill=MUTE,anchor="mm")
im.save(f"{OUT}/antwoord-story.png")
# video: 0-3,5 haak, 3,5-7,5 QR, 7,5-11 scherm, 11-14,5 eindbeeld; deuntje 20 s afgekapt met uitfade
dur=[3.5,4.0,3.5,3.5]; tot=sum(dur)
fr=["reel-1","reel-2","reel-3","reel-cover"]
cmd=["ffmpeg","-y","-loglevel","error"]
for f,t in zip(fr,dur): cmd+=["-loop","1","-t",str(t+0.5),"-i",f"{OUT}/{f}.png"]
cmd+=["-i","marketing/huisstijl/fokwijzer-deuntje-20s.m4a"]
fc="".join(f"[{i}:v]scale=1080:1920,setsar=1,fps=30[s{i}];" for i in range(4))
off=dur[0]; fc+=f"[s0][s1]xfade=transition=fade:duration=0.5:offset={off}[x1];"
off+=dur[1]; fc+=f"[x1][s2]xfade=transition=fade:duration=0.5:offset={off}[x2];"
off+=dur[2]; fc+=f"[x2][s3]xfade=transition=fade:duration=0.5:offset={off}[v];"
fc+=f"[4:a]atrim=0:{tot},afade=t=out:st={tot-1.5}:d=1.5[au]"
cmd+=["-filter_complex",fc,"-map","[v]","-map","[au]","-t",str(tot),"-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-movflags","+faststart",f"{OUT}/fokwijzer-reel-2026-12-21.mp4"]
subprocess.run(cmd,check=True)
