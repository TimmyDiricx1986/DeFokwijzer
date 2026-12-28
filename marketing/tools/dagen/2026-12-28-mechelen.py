# Extra Jumping Mechelen 28 december 2026 (op vraag van Timmy: meer posts en stories op de Mechelen-dagen).
# Startlijsten uit De Fokwijzer (/jm/agora.html en /jm/kbc-bank-verzekering.html, Longines Timing, bekeken op 27/12).
# 1) story programma vandaag (1080x1920), 2) post Agora 1m40 (1080x1350), 3) story KBC 1m50 (1080x1920)
import os
from PIL import Image, ImageDraw, ImageFont
os.makedirs("marketing/2026-12-28", exist_ok=True)
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); GR = (150, 160, 150)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)

def lijst(d, x, y, rijen, w, nm=40, af=30, stap=118):
    for naam, afst, hl in rijen:
        d.rounded_rectangle((x, y, x + w, y + stap - 16), radius=18, fill=C)
        if hl: d.rounded_rectangle((x, y, x + 14, y + stap - 16), radius=7, fill=GO)
        d.text((x + 34, y + 14), naam, font=sansb(nm), fill=G)
        d.text((x + 34, y + 14 + nm + 8), afst, font=sans(af), fill=(90, 100, 95))
        y += stap
    return y

# 1) story: vandaag op Jumping Mechelen
W, H = 1080, 1920
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "J U M P I N G   M E C H E L E N", font=sansb(30), fill=GO, anchor="ma")
d.text((540, 220), "Vandaag, maandag 28/12", font=serif(70), fill=C, anchor="ma")
d.text((540, 320), "Christmas Arena", font=sansb(40), fill=GO, anchor="ma")
y = 420
for uur, proef, info in [("13.05", "Agora 1m40", "20 merries en hengsten"),
                         ("18.00", "Grote Prijs Azelhof 1m40", "jonge ruiters (CSIJ-YR)"),
                         ("21.15", "KBC 1m50", "26 merries en hengsten")]:
    d.rounded_rectangle((110, y, 970, y + 190), radius=24, fill=C)
    d.text((150, y + 30), uur, font=serif(56), fill=GO)
    d.text((370, y + 34), proef, font=sansb(40), fill=G)
    d.text((370, y + 100), info, font=sans(30), fill=(90, 100, 95))
    y += 220
d.text((540, y + 30), "Merries en hengsten staan in De Fokwijzer.", font=sans(36), fill=C, anchor="ma")
d.rounded_rectangle((140, y + 120, 940, y + 270), radius=24, outline=GO, width=3)
d.text((540, y + 180), "(zet hier de link-sticker)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 170), "Woensdag 30/12 zijn we er zelf: spot de trui", font=sansb(36), fill=GO, anchor="ma")
d.text((540, H - 110), "#droomveulen · tot en met 3 januari", font=sans(32), fill=C, anchor="ma")
im.save("marketing/2026-12-28/mechelen-story-programma.png")

# 2) post: Agora 1m40, vandaag 13.05
W, H = 1080, 1350
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((80, 70), "J U M P I N G   M E C H E L E N  ·  V A N D A A G   1 3 . 0 5", font=sansb(26), fill=GO)
d.text((80, 125), "3 dochters van", font=serif(70), fill=C)
d.text((80, 210), "Vigo d'Arsouilles.", font=serif(70), fill=GO)
d.text((80, 310), "Agora 1m40 CSI5* · 20 merries en hengsten uit De Fokwijzer", font=sans(30), fill=C)
y = lijst(d, 80, 380, [
    ("Vida Loca Z", "merrie 2016 · Vigo d'Arsouilles x Cornet Obolensky", True),
    ("Oilily de Muze", "merrie 2014 · Vigo d'Arsouilles x Ramiro Z", True),
    ("Victory Music Z", "merrie 2018 · Vigo d'Arsouilles x Emerald van 't Ruytershof", True),
    ("Bond Jamesbond de Hay", "hengst 2011 · Diamant de Semilly x Kannan", False),
    ("Portobella van de Fruitkorf", "merrie 2015 · Bamako de Muze x Nabab de Rêve", False),
    ("Casual DV Z", "merrie 2015 · Cornet Obolensky x Cicero Z van Paemel", False),
], 920, nm=36, af=26, stap=112)
d.text((80, y + 20), "Welke zet jij naast je merrie of hengst?", font=sansb(34), fill=C)
d.text((80, y + 75), "fokwijzer.onrender.com/jm · link in bio", font=sansb(34), fill=GO)
im.save("marketing/2026-12-28/mechelen-agora.png")

# 3) story: straks 21.15 KBC 1m50, zes hengsten
W, H = 1080, 1920
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "S T R A K S   2 1 . 1 5  ·  K B C   1 m 5 0   C S I 5 *", font=sansb(28), fill=GO, anchor="ma")
d.text((540, 220), "6 hengsten", font=serif(96), fill=C, anchor="ma")
d.text((540, 345), "aan de start. Welke kies jij?", font=serif(52), fill=GO, anchor="ma")
y = lijst(d, 110, 450, [
    ("Nobel van de Vrombautshoeve Z", "2016 · Nabab de Rêve x Corrado I", False),
    ("Akito von Rocherath Z", "2015 · Arko III x Numero Uno", False),
    ("Quito de Mariposa", "2016 · Comme Il Faut x Air Jordan Z", False),
    ("Quatre Mai-L", "2016 · Corydon van T&L x Toulon", False),
    ("Fast de Denat", "2015 · Contendro x Kannan", False),
    ("Impress-K van't Kattenheye Z", "2015 · Indoktro K van't Kattenheye x Vagabond de la Pomme", False),
], 860, nm=36, af=24, stap=120)
d.rounded_rectangle((140, y + 40, 940, y + 190), radius=24, outline=GO, width=3)
d.text((540, y + 100), "(zet hier de poll- of link-sticker)", font=sans(30), fill=GR, anchor="ma")
d.text((540, H - 110), "Merries en hengsten uit De Fokwijzer · ruinen niet", font=sans(30), fill=C, anchor="ma")
im.save("marketing/2026-12-28/mechelen-story-kbc.png")
