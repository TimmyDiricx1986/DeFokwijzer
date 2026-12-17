# Eindbeeld/cover en story 17 december 2026 (1080x1920): "Staat jouw paard erin?" met een echt schermbeeld van de stamboomkaart (nabouw, gegevens van main).
import sys
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2026-12-17"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
kaart = Image.open(f"{FR}/s3/0080.jpg").crop((40, 170, 1040, 1370))
def basis():
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 150), "S T A A T   J O U W   P A A R D   E R I N ?", font=sansb(32), fill=GO)
    d.text((90, 225), "Zoek het op.", font=serif(92), fill=C)
    d.text((90, 340), "Deel de kaart.", font=serif(92), fill=GO)
    return im, d
im, d = basis()
k = kaart.resize((750, 900)); d.rounded_rectangle((157, 462, 923, 1378), radius=24, fill=GO); im.paste(k, (165, 470))
y = 1420
for nr, t in [("1", "Typ de naam bij Zoeken"), ("2", "Open de fiche met de stamboom"), ("3", "Stamboomkaart downloaden en delen")]:
    d.ellipse((90, y, 150, y + 60), fill=GO); d.text((120, y + 30), nr, font=sansb(36), fill=G, anchor="mm")
    d.text((180, y + 8), t, font=sans(40), fill=C); y += 85
d.line((90, y + 15, 990, y + 15), fill=GO, width=3)
d.text((90, y + 45), "Tag de eigenaar of fokker.", font=serif(50), fill=C)
d.text((90, y + 125), "Gratis · link in bio →", font=sansb(44), fill=GO)
im.save("marketing/2026-12-17/reel-cover.png")
# story met lege zone voor de vraagsticker
im, d = basis()
k = kaart.resize((500, 600)); d.rounded_rectangle((284, 462, 796, 1074), radius=22, fill=GO); im.paste(k, (290, 468))
d.rounded_rectangle((90, 1110, 990, 1500), radius=28, outline=GO, width=4)
d.text((540, 1150), "Welk paard zoek jij als eerste op?", font=serif(44), fill=C, anchor="ma")
d.text((540, 1440), "(zet hier de vraagsticker)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, 1580), "Niet gevonden? Laat het opzoeken.", font=sans(38), fill=C, anchor="ma")
d.text((540, 1680), "fokwijzer.onrender.com", font=sansb(42), fill=GO, anchor="ma")
im.save("marketing/2026-12-17/story.png")
