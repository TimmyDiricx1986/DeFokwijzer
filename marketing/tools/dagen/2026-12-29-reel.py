# Reel 29/12/2026 "Morgen in de Nekkerhal" (aanwezigheid woensdag 30/12, verzoek Timmy: "maak wat buzz") + 3 stories.
# Nieuw beeldmateriaal (niet dezelfde video als 21/12 of 24/12): aftellen, de prijs van #droomveulen, eindbeeld met QR.
# Bronnen: trui-digitaal.png (24/12), prijs-stamboomkaart.jpg (/jm op main), jm-scherm.png (24/12).
# Gebruik: python3 marketing/tools/dagen/2026-12-29-reel.py <prijs-stamboomkaart.jpg>
import subprocess, os, sys, qrcode
from PIL import Image, ImageDraw, ImageFont
OUT = "marketing/2026-12-29"; os.makedirs(OUT, exist_ok=True)
PRIJS = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/jm/prijs.jpg"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); MUTE = (150, 170, 160); GR = (150, 160, 150)
def lora(s, w=700):
    f = ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf", s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
URL = "https://fokwijzer.onrender.com/jm?bron=jm"
def qr(size):
    q = qrcode.QRCode(border=2, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make()
    return q.make_image(fill_color=G, back_color=C).convert("RGB").resize((size, size), Image.NEAREST)
dig = Image.open("marketing/2026-12-24/trui-digitaal.png").convert("RGB")
trui = dig.crop((20, 40, 1180, 1240))
def plak(im, src, x, y, w, r=30):
    t = src.resize((w, int(w * src.height / src.width)), Image.LANCZOS)
    m = Image.new("L", t.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, *t.size), radius=r, fill=255)
    im.paste(t, (x, y), m); return y + t.height
def base(kop):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 230), kop, font=sansb(36), fill=GO); d.line((90, 290, 330, 290), fill=GO, width=4)
    d.text((W // 2, H - 230), "fokwijzer.onrender.com/jm", font=lora(44, 600), fill=GO, anchor="mm")
    return im, d
# 1: haak
im, d = base("JUMPING MECHELEN · NEKKERHAL")
d.text((90, 340), "Morgen.", font=lora(170), fill=C)
d.text((90, 545), "Wij staan in de hal.", font=lora(74), fill=GO)
y = plak(im, trui, 195, 680, 690)
d.text((W // 2, y + 70), "Woensdag 30 december", font=lora(60, 600), fill=C, anchor="mm")
im.save(f"{OUT}/reel-1.png")
# 2: samen je droomveulen maken
im, d = base("SPREEK ONS AAN")
y = 360
for t in ["We maken samen", "je droomveulen."]:
    d.text((90, y), t, font=lora(100), fill=C); y += 122
y += 30
for t in ["Een hengst uit Mechelen naast je merrie,", "op je eigen gsm. In 30 seconden."]:
    d.text((90, y), t, font=sans(42), fill=GO); y += 60
pr = Image.open(PRIJS).convert("RGB")
y = plak(im, pr, 110, y + 50, 860, 18)
d.text((W // 2, y + 60), "Win je droomveulen, ingekaderd. #droomveulen", font=sans(36), fill=C, anchor="mm")
im.save(f"{OUT}/reel-2.png")
# 3: elk paard opzoeken
im, d = base("IN DE TRIBUNE")
y = 360
for t in ["Zoek elk paard op", "dat je ziet springen."]:
    d.text((90, y), t, font=lora(90), fill=C); y += 108
s = Image.open("marketing/2026-12-24/jm-scherm.png").convert("RGB").crop((0, 262, 1080, 1560))
sw = 740; x = (W - sw) // 2; sh = int(sw * s.height / s.width)
d.rounded_rectangle((x - 18, y + 32, x + sw + 18, y + 50 + sh + 18), radius=40, fill=(10, 30, 26), outline=GO, width=4)
plak(im, s, x, y + 50, sw, 26)
im.save(f"{OUT}/reel-3.png")
# 4: eindbeeld
im, d = base("WOENSDAG 30 DECEMBER · NEKKERHAL")
y = 380
for t in ["Spot de trui.", "Scan.", "Zeg hallo."]:
    d.text((90, y), t, font=lora(110), fill=C); y += 135
y += 30
d.text((90, y), "Gratis, zonder account.", font=sans(46), fill=GO); y += 64
d.text((W // 2, y + 30), "Of scan hier al:", font=sans(34), fill=MUTE, anchor="mm"); y += 20
q = qr(420); d.rounded_rectangle((320, y + 50, 760, y + 490), radius=24, fill=C); im.paste(q, (330, y + 60))
d.text((W // 2, y + 580), "De Fokwijzer", font=lora(76), fill=C, anchor="mm")
d.text((W // 2, y + 655), "Gratis wikigids voor fokkers", font=sans(36), fill=MUTE, anchor="mm")
im.save(f"{OUT}/reel-cover.png")
# video 13 s: 0-3 haak, 3-6,5 droomveulen, 6,5-9,5 opzoeken, 9,5-13 eindbeeld; deuntje 20 s afgekapt met uitfade
dur = [3.0, 3.5, 3.0, 3.5]; tot = sum(dur); fr = ["reel-1", "reel-2", "reel-3", "reel-cover"]
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for f, t in zip(fr, dur): cmd += ["-loop", "1", "-t", str(t + 0.5), "-i", f"{OUT}/{f}.png"]
cmd += ["-i", "marketing/huisstijl/fokwijzer-deuntje-20s.m4a"]
fc = "".join(f"[{i}:v]scale=1080:1920,setsar=1,fps=30[s{i}];" for i in range(4))
off = dur[0]; fc += f"[s0][s1]xfade=transition=fade:duration=0.4:offset={off}[x1];"
off += dur[1]; fc += f"[x1][s2]xfade=transition=fade:duration=0.4:offset={off}[x2];"
off += dur[2]; fc += f"[x2][s3]xfade=transition=fade:duration=0.4:offset={off}[v];"
fc += f"[4:a]atrim=0:{tot},afade=t=out:st={tot-1.5}:d=1.5[au]"
cmd += ["-filter_complex", fc, "-map", "[v]", "-map", "[au]", "-t", str(tot), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", f"{OUT}/fokwijzer-reel-2026-12-29.mp4"]
subprocess.run(cmd, check=True)

# stories
def story(kop, l1, l2, naam, sticker_t, voet, trui_w=600):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((540, 150), kop, font=sansb(30), fill=GO, anchor="ma")
    d.text((540, 215), l1, font=lora(110), fill=C, anchor="ma")
    d.text((540, 360), l2, font=lora(56, 600), fill=GO, anchor="ma")
    y = plak(im, trui, (W - trui_w) // 2, 470, trui_w)
    return im, d, y
# 08u30: nog 1 dag, poll
im, d, y = story("J U M P I N G   M E C H E L E N", "Nog 1 nachtje.", "Morgen zijn we in de Nekkerhal.", "", "", "")
d.text((540, y + 50), "Woensdag 30 december · spot de trui", font=sansb(40), fill=C, anchor="ma")
d.rounded_rectangle((140, y + 140, 940, y + 330), radius=24, outline=GO, width=3)
d.text((540, y + 215), "(poll: Ben jij er morgen? Ja! / Volg online)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 110), "#droomveulen · tot en met 3 januari", font=sansb(34), fill=GO, anchor="ma")
im.save(f"{OUT}/story-0830-aftellen.png")
# 15u00: zo vind je ons morgen, vraagsticker
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "M O R G E N   I N   D E   N E K K E R H A L", font=sansb(30), fill=GO, anchor="ma")
d.text((540, 215), "Zo vind je ons.", font=lora(100), fill=C, anchor="ma")
y = 390
for t1, t2 in [("Spot de Fokwijzer-trui", "met ons logo en een QR-code op de rug"),
               ("Scan de QR-code", "en zoek elk paard op dat je ziet springen"),
               ("Spreek ons aan", "we maken samen je droomveulen op je gsm"),
               ("Deel het", "met #droomveulen en @fokwijzer, en win")]:
    d.rounded_rectangle((110, y, 970, y + 170), radius=24, fill=C)
    d.text((150, y + 28), t1, font=sansb(42), fill=G)
    d.text((150, y + 98), t2, font=sans(30), fill=(90, 100, 95))
    y += 195
d.rounded_rectangle((140, y + 40, 940, y + 230), radius=24, outline=GO, width=3)
d.text((540, y + 115), "(vraagsticker: Wat wil je ons morgen vragen?)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 110), "Woensdag 30 december · Jumping Mechelen", font=sansb(34), fill=GO, anchor="ma")
im.save(f"{OUT}/story-1500-vind-ons.png")
# 18u30: reel delen, wie neem je mee?
im, d, y = story("M O R G E N   ·   W O E N S D A G   3 0 / 1 2", "Wie neem je mee?", "Tag wie morgen ook in Mechelen is.", "", "", "", trui_w=560)
d.text((540, y + 50), "Spot de trui. Scan. Zeg hallo.", font=sansb(42), fill=C, anchor="ma")
d.rounded_rectangle((140, y + 140, 940, y + 290), radius=24, outline=GO, width=3)
d.text((540, y + 200), "(zet hier de link-sticker of vermelding)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 110), "fokwijzer.onrender.com/jm", font=sansb(36), fill=GO, anchor="ma")
im.save(f"{OUT}/story-1830-wie-mee.png")
print("ok")
