# Post en story 19 december 2026 (op vraag van Timmy): "Ga jij naar Jumping Mechelen?" Eigen beeld in de huisstijl, geen logo van het evenement.
from PIL import Image, ImageDraw, ImageFont
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
def maak(W, H, story):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    y = 150 if story else 110
    d.text((90, y), "N E K K E R H A L   ·   2 6 - 3 0   D E C", font=sansb(30), fill=GO)
    d.text((90, y + 70), "Ga jij naar", font=serif(96), fill=C)
    d.text((90, y + 185), "Jumping", font=serif(96), fill=GO)
    d.text((90, y + 300), "Mechelen?", font=serif(96), fill=GO)
    y += 470
    d.rounded_rectangle((90, y, W - 90, y + 300), radius=28, outline=GO, width=4)
    d.text((130, y + 40), "Dinsdag 29 december", font=serif(50), fill=C)
    d.text((130, y + 115), "zijn wij er, in de trui van", font=sans(40), fill=C)
    d.text((130, y + 170), "De Fokwijzer met QR-code.", font=sans(40), fill=C)
    d.text((130, y + 230), "Spot ons en scan!", font=sansb(40), fill=GO)
    y += 350
    if story:
        y += 420  # lege zone voor de poll
    for t in ["Zoek ter plaatse de hengsten en merries op die je", "ziet springen, met afstamming. Gratis, ook als app."]:
        d.text((90, y), t, font=sans(36), fill=C); y += 52
    d.text((90, y + 40), "fokwijzer.onrender.com · link in bio", font=sansb(40), fill=GO)
    return im
maak(1080, 1350, False).save("marketing/2026-12-19/mechelen-post.png")
maak(1080, 1920, True).save("marketing/2026-12-19/mechelen-story.png")
