# Eindbeeld/cover reel 28 december 2026 (1080x1920): "Nooit meer een echo of vaccin vergeten"
# en story met het antwoord op de zondagsquiz van 27/12 (Jolanda, v. Nimmerdor; gegevens uit wachtrij/paarden.json).
import sys, os
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2026-12-28"
os.makedirs("marketing/2026-12-28", exist_ok=True)
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)

# --- eindbeeld / cover
src = Image.open(f"{FR}/s1/0005.jpg"); sw, sh = src.size
kaart = src.crop((0, int(sh * 0.05), sw, int(sh * 0.05) + int(sw * 0.95)))
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((90, 150), "M E R R I E D O S S I E R", font=sansb(32), fill=GO)
d.text((90, 225), "Nooit meer een echo", font=serif(80), fill=C)
d.text((90, 330), "of vaccin vergeten.", font=serif(80), fill=GO)
k = kaart.resize((700, int(700 * kaart.size[1] / kaart.size[0])))
d.rounded_rectangle((182, 482, 898, 490 + k.size[1] + 8), radius=24, fill=GO); im.paste(k, (190, 490))
y = 490 + k.size[1] + 55
for i, t in enumerate(["Registreer de dekking", "Vaccins en controles staan klaar", "Herinnering per mail"]):
    d.ellipse((90, y + i * 85, 146, y + i * 85 + 56), fill=GO)
    d.text((118, y + i * 85 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
    d.text((170, y + i * 85 + 8), t, font=sans(38), fill=C)
y += 265
d.line((90, y, 990, y), fill=GO, width=3)
d.text((90, y + 28), "Je dierenarts beslist.", font=sans(36), fill=C)
d.text((90, y + 90), "Gratis · link in bio →", font=sansb(46), fill=GO)
im.save("marketing/2026-12-28/reel-cover.png")

# --- story: antwoord zondagsquiz
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "Z O N D A G S Q U I Z  ·  H E T   A N T W O O R D", font=sansb(28), fill=GO, anchor="ma")
d.text((540, 225), "Het was C:", font=serif(84), fill=C, anchor="ma")
d.text((540, 330), "Nimmerdor.", font=serif(110), fill=GO, anchor="ma")
d.text((540, 490), "De moeder van Big Star (olympisch goud, Rio 2016)", font=sans(34), fill=C, anchor="ma")
# stamboomkaart
x0, y0, x1, y1 = 110, 570, 970, 1180
d.rounded_rectangle((x0, y0, x1, y1), radius=28, fill=C)
d.text((150, y0 + 40), "Jolanda", font=serif(64), fill=G)
d.text((150, y0 + 125), "merrie · 1991", font=sans(34), fill=(90, 100, 95))
rows = [("Vader", "Nimmerdor", True), ("Moeder", "Elysette", False), ("Moedersvader", "Ramiro Z", False), ("Zoon", "Big Star (2003)", False)]
yy = y0 + 200
for lab, val, hl in rows:
    d.line((150, yy, 930, yy), fill=(220, 210, 195), width=2)
    d.text((150, yy + 22), lab, font=sans(32), fill=(110, 115, 110))
    if hl:
        d.rounded_rectangle((440, yy + 12, 440 + 20 + d.textlength(val, font=sansb(40)) + 20, yy + 78), radius=14, fill=GO)
    d.text((460, yy + 18), val, font=sansb(40), fill=C if hl else G)
    yy += 95
d.text((540, 1225), "Had jij het juist? Zoek Jolanda zelf op in De Fokwijzer.", font=sans(34), fill=C, anchor="ma")
d.rounded_rectangle((140, 1310, 940, 1460), radius=24, outline=GO, width=3)
d.text((540, 1370), "(zet hier de link-sticker)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, H - 170), "Volgende zondag: een nieuwe quiz", font=sansb(38), fill=GO, anchor="ma")
d.text((540, H - 110), "@fokwijzer · De Fokwijzer", font=sans(32), fill=C, anchor="ma")
im.save("marketing/2026-12-28/antwoord-story.png")
