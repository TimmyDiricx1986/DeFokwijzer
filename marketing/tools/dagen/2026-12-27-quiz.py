# Zondagsquiz "Raad de vader" (27/12/2026). Gegevens uit wachtrij/paarden.json:
# Jolanda, merrie, 1991, v. Nimmerdor, m. Elysette, mv. Ramiro Z.
# Big Star (hengst, 2003, v. Quick Star, m. Jolanda) als haak.
# Sport Big Star: individueel olympisch goud Rio 2016 met Nick Skelton (britishshowjumping.co.uk).
# Feedback 22/12: start met een bekend paard groot in beeld en de vraag in een regel.
import subprocess, os
from PIL import Image, ImageDraw, ImageFont
OUT="marketing/2026-12-27"; os.makedirs(OUT,exist_ok=True)
W,H=1080,1920
G=(19,48,42);G2=(28,66,58);GO=(176,138,90);C=(246,241,232);MUTE=(150,170,160)
def lora(s,w=700):
    f=ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf",s)
    try:f.set_variation_by_axes([w])
    except Exception:pass
    return f
sans=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",s)
sansb=lambda s:ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",s)
def base(kop):
    im=Image.new("RGB",(W,H),G);d=ImageDraw.Draw(im)
    d.text((90,260),kop,font=sansb(36),fill=GO); d.line((90,320,330,320),fill=GO,width=4)
    d.text((W//2,H-260),"fokwijzer.onrender.com",font=lora(44,600),fill=GO,anchor="mm")
    return im,d
def stamboom(d,y,vader="?"):
    d.rounded_rectangle((90,y,990,y+150),radius=22,fill=C)
    d.text((130,y+28),"Jolanda",font=lora(62),fill=G)
    d.text((132,y+104),"merrie · 1991 · moeder van Big Star",font=sans(30),fill=(90,110,100))
    y+=190
    for k,v in [("Vader",vader),("Moeder","Elysette"),("Moedersvader","Ramiro Z")]:
        hl = v=="?"
        d.rounded_rectangle((90,y,990,y+110),radius=18,fill=G2,outline=GO if hl else None,width=4)
        d.text((125,y+38),k.upper(),font=sansb(28),fill=GO)
        d.text((430,y+55),v,font=lora(72 if hl else 44,700),fill=GO if hl else C,anchor="lm")
        y+=130
    return y
# 1: haak: bekend paard groot, vraag in een regel
im,d=base("ZONDAGSQUIZ")
d.text((90,420),"Big Star.",font=lora(170),fill=C)
d.text((90,640),"Olympisch goud, Rio 2016.",font=sans(44),fill=GO)
d.text((90,800),"Zijn moeder:",font=lora(80,600),fill=C)
d.text((90,900),"Jolanda.",font=lora(130),fill=GO)
d.rounded_rectangle((90,1130,990,1330),radius=30,fill=C)
d.text((W//2,1230),"Wie is haar vader?",font=lora(76),fill=G,anchor="mm")
im.save(f"{OUT}/quiz-1.png")
# 2: vraag met opties (antwoord C, staat niet in beeld)
im,d=base("ZONDAGSQUIZ · RAAD DE VADER")
y=stamboom(d,400)+40
d.text((90,y),"Wie is haar vader?",font=lora(70),fill=C); y+=120
for l,o in [("A","Voltaire"),("B","Heartbreaker"),("C","Nimmerdor")]:
    d.rounded_rectangle((90,y,990,y+110),radius=55,outline=GO,width=4)
    d.text((150,y+55),l,font=sansb(46),fill=GO,anchor="lm")
    d.text((240,y+55),o,font=lora(52,600),fill=C,anchor="lm"); y+=135
im.save(f"{OUT}/quiz-2.png"); im.save(f"{OUT}/quiz-cover.png")
# 3: eindbeeld
im,d=base("ZONDAGSQUIZ")
y=480
d.text((90,y),"A, B of C?",font=lora(130),fill=C); y+=180
for t in ["Zet je antwoord","in de comments."]:
    d.text((90,y),t,font=lora(80,600),fill=GO); y+=100
y+=60
for t in ["Niet spieken in De Fokwijzer!","Het antwoord: maandag in onze story."]:
    d.text((90,y),t,font=sans(40),fill=C); y+=64
d.text((W//2,1420),"De Fokwijzer",font=lora(76),fill=C,anchor="mm")
d.text((W//2,1500),"Gratis wikigids voor fokkers",font=sans(36),fill=MUTE,anchor="mm")
im.save(f"{OUT}/quiz-3.png")
# story met lege zone voor de quizsticker
im,d=base("ZONDAGSQUIZ")
d.text((90,380),"De moeder van",font=lora(80,600),fill=C)
d.text((90,470),"Big Star.",font=lora(110),fill=GO)
stamboom(d,640)
d.rounded_rectangle((90,1260,990,1600),radius=28,outline=GO,width=3)
d.text((W//2,1430),"plaats hier de quizsticker (A, B, C)",font=sans(32),fill=MUTE,anchor="mm")
im.save(f"{OUT}/quiz-story.png")
# video: 0-3 haak, 3-10 vraag, 10-13,5 eindbeeld; deuntje 20s afgekapt met uitfade
dur=[3.0,7.0,3.5]; tot=sum(dur)
cmd=["ffmpeg","-y","-loglevel","error"]
for i,t in enumerate(dur): cmd+=["-loop","1","-t",str(t+0.5),"-i",f"{OUT}/quiz-{i+1}.png"]
cmd+=["-i","marketing/huisstijl/fokwijzer-deuntje-20s.m4a"]
fc=("[0:v]scale=1080:1920,setsar=1,fps=30[a];[1:v]scale=1080:1920,setsar=1,fps=30[b];[2:v]scale=1080:1920,setsar=1,fps=30[c];"
    f"[a][b]xfade=transition=fade:duration=0.4:offset={dur[0]}[ab];[ab][c]xfade=transition=fade:duration=0.4:offset={dur[0]+dur[1]}[v];"
    f"[3:a]atrim=0:{tot},afade=t=out:st={tot-1.5}:d=1.5[au]")
cmd+=["-filter_complex",fc,"-map","[v]","-map","[au]","-t",str(tot),"-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-movflags","+faststart",f"{OUT}/fokwijzer-reel-2026-12-27.mp4"]
subprocess.run(cmd,check=True)
