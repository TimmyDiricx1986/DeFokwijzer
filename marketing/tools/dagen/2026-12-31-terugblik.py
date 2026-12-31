# Donderdag 31 december 2026: terugblik op Jumping Mechelen (reel) en story "Je fokjaar 2026 op een rij".
# Gegevens: uitslagen 30/12 (imports/2026-12-30-jm-uitslagen-2352.json, Longines Timing via hippodata) en
# afstamming uit wachtrij/paarden.json. Enkel merries en hengsten die in De Fokwijzer staan.
# Gebruik (vanuit de root van de branch marketing): python3 marketing/tools/dagen/2026-12-31-terugblik.py
import os, subprocess, qrcode
from PIL import Image, ImageDraw, ImageFont
UIT = "marketing/2026-12-31"; os.makedirs(UIT, exist_ok=True)
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); GR = (150, 160, 150); GRIJS = (90, 100, 95); MUTE = (150, 170, 160)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
def lora(s, w=700):
    f = ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf", s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
W, H = 1080, 1920
URL = "https://fokwijzer.onrender.com/jm?bron=jm"
trui = Image.open("marketing/2026-12-24/trui-digitaal.png").convert("RGB").crop((20, 40, 1180, 1240))
def plak(im, src, x, y, w, r=30):
    t = src.resize((w, int(w * src.height / src.width)), Image.LANCZOS)
    m = Image.new("L", t.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, *t.size), radius=r, fill=255)
    im.paste(t, (x, y), m); return y + t.height
def qr(size):
    q = qrcode.QRCode(border=2, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make()
    return q.make_image(fill_color=G, back_color=C).convert("RGB").resize((size, size), Image.NEAREST)
def lijst(d, x, y, rijen, w, nm=38, af=25, stap=150):
    for pl, naam, afst in rijen:
        d.rounded_rectangle((x, y, x + w, y + stap - 18), radius=18, fill=C)
        d.text((x + 40, y + (stap - 18) // 2), pl, font=serif(44), fill=GO, anchor="lm")
        d.text((x + 140, y + 22), naam, font=sansb(nm), fill=G)
        d.text((x + 140, y + 22 + nm + 10), afst, font=sans(af), fill=GRIJS)
        y += stap
    return y
def base(k):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 230), k, font=sansb(36), fill=GO); d.line((90, 290, 330, 290), fill=GO, width=4)
    d.text((W // 2, H - 230), "fokwijzer.onrender.com/jm", font=lora(44, 600), fill=GO, anchor="mm")
    return im, d

# 1. haak
im, d = base("JUMPING MECHELEN · TERUGBLIK")
d.text((90, 340), "Zoon van", font=lora(130), fill=C); d.text((90, 490), "Big Star.", font=lora(130), fill=C)
d.text((90, 660), "3e in de Grote Prijs.", font=lora(76), fill=GO)
d.rounded_rectangle((90, 820, 990, 1250), radius=28, fill=C)
d.text((140, 870), "Super Star van 't Keikelhof", font=sansb(46), fill=G)
d.text((140, 940), "hengst · 2018", font=sans(34), fill=GRIJS)
for i, (k, v) in enumerate([("Vader", "Big Star"), ("Moeder", "Olympia van 't Keikelhof"), ("Moedersvader", "For Pleasure")]):
    d.text((140, 1020 + i * 66), k, font=sans(32), fill=GRIJS); d.text((420, 1020 + i * 66), v, font=sansb(34), fill=G)
d.text((90, 1310), "Grote Prijs 1m45 CSI2*, woensdag 30/12.", font=sans(36), fill=C)
d.text((90, 1370), "Big Star? Die kende je van onze zondagsquiz.", font=sans(36), fill=MUTE)
im.save(f"{UIT}/reel-1.png")

# 2. World Cup
im, d = base("LONGINES FEI WORLD CUP · 1m60")
d.text((90, 340), "Op het podium", font=lora(106), fill=C); d.text((90, 470), "van de World Cup.", font=lora(90), fill=C)
d.text((90, 610), "Een merrie en een hengst, allebei in De Fokwijzer.", font=sans(36), fill=GO)
lijst(d, 90, 720, [("2", "Karonia.L", "merrie 2015 · Harley x G-Ramiro Z"),
                   ("3", "Otello de Guldenboom", "hengst 2014 · Tobago Z x Caretino"),
                   ("8", "Bond Jamesbond de Hay", "hengst 2011 · Diamant de Semilly x Kannan")], 900, stap=165)
im.save(f"{UIT}/reel-2.png")

# 3. winnaars van de dag
im, d = base("WOENSDAG 30/12 · DE WINNAARS")
d.text((90, 340), "Drie winnaars.", font=lora(116), fill=C)
d.text((90, 490), "Elk met stamboom in De Fokwijzer.", font=sans(40), fill=GO)
lijst(d, 90, 600, [("1", "Gem vd Riloo Z", "hengst 2015 · Gemini x Concorde · Grote Prijs 1m45"),
                   ("1", "King CJS", "hengst 2015 · Action-Breaker x Lancelot · Stephex 1m50"),
                   ("1", "Cela van Koekenhuyze", "merrie 2016 · Casallo Z x Clinton · De Sutter 1m35")], 900, af=24, stap=165)
d.text((90, 1150), "Alle uitslagen: fokwijzer.onrender.com/jm/uitslagen", font=sans(32), fill=MUTE)
im.save(f"{UIT}/reel-3.png")

# 4. eindbeeld
im, d = base("BEDANKT, MECHELEN")
d.text((90, 360), "Trui gezien,", font=lora(110), fill=C); d.text((90, 495), "niet gescand?", font=lora(110), fill=C)
d.text((90, 660), "Scan hier. Gratis, zonder account.", font=sans(44), fill=GO)
d.rounded_rectangle((320, 760, 760, 1200), radius=24, fill=C); im.paste(qr(420), (330, 770))
d.text((W // 2, 1290), "#droomveulen · nog tot en met 3 januari", font=sansb(38), fill=C, anchor="mm")
d.text((W // 2, 1380), "De Fokwijzer", font=lora(70), fill=C, anchor="mm")
d.text((W // 2, 1450), "Gratis wikigids voor fokkers", font=sans(34), fill=MUTE, anchor="mm")
im.save(f"{UIT}/reel-cover.png")

dur = [3.5, 3.5, 3.5, 3.5]; tot = sum(dur); fr = ["reel-1", "reel-2", "reel-3", "reel-cover"]
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for f, t in zip(fr, dur): cmd += ["-loop", "1", "-t", str(t + 0.5), "-i", f"{UIT}/{f}.png"]
cmd += ["-i", "marketing/huisstijl/fokwijzer-deuntje-20s.m4a"]
fc = "".join(f"[{i}:v]scale=1080:1920,setsar=1,fps=30[s{i}];" for i in range(4))
off = dur[0]; fc += f"[s0][s1]xfade=transition=fade:duration=0.4:offset={off}[x1];"
off += dur[1]; fc += f"[x1][s2]xfade=transition=fade:duration=0.4:offset={off}[x2];"
off += dur[2]; fc += f"[x2][s3]xfade=transition=fade:duration=0.4:offset={off}[v];"
fc += f"[4:a]atrim=0:{tot},afade=t=out:st={tot-1.5}:d=1.5[au]"
cmd += ["-filter_complex", fc, "-map", "[v]", "-map", "[au]", "-t", str(tot), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", f"{UIT}/fokwijzer-reel-2026-12-31.mp4"]
subprocess.run(cmd, check=True)

# Story 18u30: je fokjaar 2026 op een rij
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "   ".join(" ".join(w) for w in "31 DECEMBER · JAARAFSLUITER".split(" ")), font=sansb(28), fill=GO, anchor="ma")
d.text((540, 215), "Je fokjaar 2026", font=serif(90), fill=C, anchor="ma")
d.text((540, 335), "op een rij.", font=serif(90), fill=GO, anchor="ma")
y = 500
for i, (t, s) in enumerate([("Tijdlijn per merrie", "dekkingen, echo's, geboorte, zorg"),
                            ("Kosten per jaar", "wat kostte je fokjaar 2026?"),
                            ("Dossier als PDF", "voor je dierenarts of je eigen archief")]):
    d.rounded_rectangle((110, y, 970, y + 170), radius=24, fill=C)
    d.ellipse((140, y + 55, 200, y + 115), fill=GO); d.text((170, y + 85), str(i + 1), font=sansb(34), fill=G, anchor="mm")
    d.text((230, y + 38), t, font=sansb(40), fill=G); d.text((230, y + 98), s, font=sans(30), fill=GRIJS)
    y += 195
d.text((540, y + 20), "In het merriedossier van je eigen Fokwijzer.", font=sans(34), fill=C, anchor="ma")
d.rounded_rectangle((140, y + 100, 940, y + 330), radius=24, outline=GO, width=3)
d.text((540, y + 200), "(vraagsticker: Wat was jouw hoogtepunt van 2026?)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 170), "Gelukkig nieuwjaar!", font=sansb(40), fill=GO, anchor="ma")
d.text((540, H - 110), "fokwijzer.onrender.com · link in bio", font=sans(32), fill=C, anchor="ma")
im.save(f"{UIT}/story-fokjaar.png")
print("ok")
