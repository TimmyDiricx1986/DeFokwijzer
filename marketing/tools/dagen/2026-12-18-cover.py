# Eindbeeld/cover en story 18 december 2026 (1080x1920): "Zelfde vader? Check de inteelt." met een echt schermbeeld (nabouw, gegevens van main).
import sys
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2026-12-18"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); R = (214, 120, 110); GR = (140, 190, 150)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
src = Image.open(f"{FR}/s2/0149.jpg"); sw, sh = src.size
kaart = src.crop((0, 90, sw, 90 + int(sw * 0.75)))
def basis():
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 150), "V I R T U E E L   V E U L E N", font=sansb(32), fill=GO)
    d.text((90, 225), "Zelfde vader?", font=serif(92), fill=C)
    d.text((90, 340), "Check de inteelt.", font=serif(92), fill=GO)
    return im, d
im, d = basis()
k = kaart.resize((840, 630)); d.rounded_rectangle((112, 482, 968, 1128), radius=24, fill=GO); im.paste(k, (120, 490))
y = 1180
for naam, pct, kleur, extra in [("Emerald van 't Ruytershof x Hachel", "12,5%", R, "uitgesloten"), ("Caesar Z x Hachel", "0,24%", GR, "onder het KWPN-advies van 5%")]:
    d.rounded_rectangle((90, y, 990, y + 150), radius=20, outline=kleur, width=4)
    d.text((120, y + 22), naam, font=sans(36), fill=C)
    d.text((120, y + 75), pct, font=serif(50), fill=kleur)
    d.text((340, y + 88), extra, font=sans(32), fill=kleur)
    y += 175
d.line((90, y + 10, 990, y + 10), fill=GO, width=3)
d.text((90, y + 40), "Check jouw combinatie vóór je dekt.", font=serif(46), fill=C)
d.text((90, y + 115), "Gratis · link in bio →", font=sansb(44), fill=GO)
im.save("marketing/2026-12-18/reel-cover.png")
# story met lege zone voor de poll
im, d = basis()
k = kaart.resize((600, 450)); d.rounded_rectangle((234, 482, 846, 944), radius=22, fill=GO); im.paste(k, (240, 488))
d.text((540, 990), "Zelfde vader = 12,5% inteelt voor het veulen", font=sans(36), fill=C, anchor="ma")
d.rounded_rectangle((90, 1080, 990, 1480), radius=28, outline=GO, width=4)
d.text((540, 1120), "Check jij de inteelt vóór je dekt?", font=serif(44), fill=C, anchor="ma")
d.text((540, 1420), "(zet hier de poll)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, 1580), "Stuur door naar je stalgenoot.", font=sans(38), fill=C, anchor="ma")
d.text((540, 1680), "fokwijzer.onrender.com", font=sansb(42), fill=GO, anchor="ma")
im.save("marketing/2026-12-18/story.png")
