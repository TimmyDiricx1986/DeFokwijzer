# Eindbeeld/cover en story 22 december 2026 (1080x1920): "Je stal op één plek." met een echt schermbeeld (nabouw, gegevens van main).
import sys
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2026-12-22"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
src = Image.open(f"{FR}/s1/0000.jpg"); sw, sh = src.size
kaart = src.crop((0, int(sh * 0.06), sw, int(sh * 0.06) + int(sw * 1.05)))
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((90, 150), "M I J N   S T A L", font=sansb(32), fill=GO)
d.text((90, 225), "Je stal op één plek.", font=serif(84), fill=C)
d.text((90, 335), "In 15 seconden.", font=serif(84), fill=GO)
k = kaart.resize((700, int(700 * kaart.size[1] / kaart.size[0])))
d.rounded_rectangle((182, 482, 898, 490 + k.size[1] + 8), radius=24, fill=GO); im.paste(k, (190, 490))
y = 490 + k.size[1] + 60
for i, t in enumerate(["Typ de naam van je hengst of merrie", "Tik erop: afstamming komt mee", "Klaar om te combineren"]):
    d.ellipse((90, y + i * 85, 146, y + i * 85 + 56), fill=GO)
    d.text((118, y + i * 85 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
    d.text((170, y + i * 85 + 8), t, font=sans(38), fill=C)
y += 270
d.line((90, y, 990, y), fill=GO, width=3)
d.text((90, y + 30), "Gratis · link in bio →", font=sansb(46), fill=GO)
im.save("marketing/2026-12-22/reel-cover.png")
# story: quiz over Belgische hengsten (geen startlijsten van Mechelen gepubliceerd op 22/12)
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 170), "Q U I Z   ·   O P   N A A R   M E C H E L E N", font=sansb(30), fill=GO, anchor="ma")
d.text((540, 250), "Welke BWP-hengst heeft", font=serif(64), fill=C, anchor="ma")
d.text((540, 335), "de meeste nakomelingen", font=serif(64), fill=C, anchor="ma")
d.text((540, 420), "in De Fokwijzer?", font=serif(64), fill=GO, anchor="ma")
d.rounded_rectangle((90, 560, 990, 1280), radius=28, outline=GO, width=4)
d.text((540, 900), "(zet hier de quizsticker)", font=sans(32), fill=(150, 160, 150), anchor="ma")
d.text((540, 1380), "Nabab de Rêve · Cornet Obolensky", font=sans(38), fill=C, anchor="ma")
d.text((540, 1440), "Emerald van 't Ruytershof", font=sans(38), fill=C, anchor="ma")
d.text((540, 1580), "Zoek ze op voor je naar Mechelen gaat.", font=sans(36), fill=C, anchor="ma")
d.text((540, 1680), "fokwijzer.onrender.com", font=sansb(42), fill=GO, anchor="ma")
im.save("marketing/2026-12-22/story.png")
