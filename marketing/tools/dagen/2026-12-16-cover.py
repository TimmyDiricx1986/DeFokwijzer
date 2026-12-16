# Eindbeeld/cover en story 16 december 2026 (1080x1920): De Fokwijzer als app op je gsm. Met het echte icoon van de site.
import sys
from PIL import Image, ImageDraw, ImageFont
PUB = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/site-main/fokwijzer-render/public"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
def icoon(im, x, y, s):
    ic = Image.open(f"{PUB}/icons/icon-512.png").convert("RGBA").resize((s, s))
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s, s), radius=s // 4.5, fill=255)
    d = ImageDraw.Draw(im); d.rounded_rectangle((x - 8, y - 8, x + s + 8, y + s + 8), radius=s // 4.5 + 8, fill=GO)
    im.paste(ic, (x, y), m)
def basis():
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 170), "N I E U W  ·  D E   A P P", font=sansb(36), fill=GO)
    d.text((90, 250), "De Fokwijzer", font=serif(96), fill=C)
    d.text((90, 370), "op je gsm.", font=serif(96), fill=GO)
    d.text((90, 505), "Zonder App Store. Gratis.", font=sans(42), fill=C)
    return im, d
# eindbeeld en cover
im, d = basis()
icoon(im, 90, 610, 210)
d.text((350, 650), "Fokwijzer", font=serif(64), fill=C)
d.text((350, 740), "op je beginscherm", font=sans(38), fill=C)
y = 900
for kop, t in [("Android", "Tik op 'Installeer de app'"), ("iPhone", "Deel › Zet op beginscherm › Voeg toe"), ("Offline", "Bekeken paarden openen ook zonder bereik")]:
    d.rounded_rectangle((90, y, 990, y + 150), radius=22, fill=C)
    d.text((130, y + 28), kop, font=serif(46), fill=G)
    d.text((130, y + 92), t, font=sans(33), fill=(70, 80, 75))
    y += 175
y += 30
d.line((90, y, 990, y), fill=GO, width=3)
d.text((90, y + 45), "Naar Jumping Mechelen?", font=serif(56), fill=C)
d.text((90, y + 135), "Zet De Fokwijzer nu op je gsm.", font=sans(36), fill=C)
d.text((90, y + 205), "link in bio →", font=sansb(46), fill=GO)
im.save("marketing/2026-12-16/reel-cover.png")
# story met lege zone voor de poll
im, d = basis()
icoon(im, 435, 640, 210)
d.text((540, 900), "Fokwijzer", font=serif(56), fill=C, anchor="ma")
d.rounded_rectangle((90, 1040, 990, 1440), radius=28, outline=GO, width=4)
d.text((540, 1080), "Jij: iPhone of Android?", font=serif(48), fill=C, anchor="ma")
d.text((540, 1380), "(zet hier de poll)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, 1520), "iPhone: Deel › Zet op beginscherm", font=sans(36), fill=C, anchor="ma")
d.text((540, 1580), "Android: Installeer de app", font=sans(36), fill=C, anchor="ma")
d.text((540, 1680), "fokwijzer.onrender.com", font=sansb(42), fill=GO, anchor="ma")
im.save("marketing/2026-12-16/story.png")
