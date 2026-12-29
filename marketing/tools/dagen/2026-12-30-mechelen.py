# Jumping Mechelen, woensdag 30 december 2026: de dag dat De Fokwijzer zelf in de Nekkerhal rondloopt.
# Verzoek Timmy (29/12, 23 uur): "bereid morgen voor, zorg voor een goed gevulde agenda".
# Gegevens: uitslagen 29/12 (imports/2026-12-29-jm-uitslagen-2144.json, Longines Timing / hippodata) en de startlijsten
# van 30/12 op /jm/<proef>.html (branch main, Longines Timing, bekeken op 29/12). Enkel merries en hengsten, geen ruinen.
# Gebruik: python3 marketing/tools/dagen/2026-12-30-mechelen.py <prijs-stamboomkaart.jpg van /jm>
import os, sys, subprocess, qrcode
from PIL import Image, ImageDraw, ImageFont
UIT = "marketing/2026-12-30"; os.makedirs(UIT, exist_ok=True)
PRIJS = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/prijs.jpg"
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); GR = (150, 160, 150); GRIJS = (90, 100, 95); MUTE = (150, 170, 160)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
def lora(s, w=700):
    f = ImageFont.truetype("/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf", s)
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
S = (1080, 1920); P = (1080, 1350); W, H = S
URL = "https://fokwijzer.onrender.com/jm?bron=jm"
dig = Image.open("marketing/2026-12-24/trui-digitaal.png").convert("RGB")
trui = dig.crop((20, 40, 1180, 1240))

def doek(w, h): im = Image.new("RGB", (w, h), G); return im, ImageDraw.Draw(im)
def kop(d, x, y, t, s=28, anchor="la"): d.text((x, y), "   ".join(" ".join(w) for w in t.split(" ")), font=sansb(s), fill=GO, anchor=anchor)
def sticker(d, y, t="(zet hier de link-sticker)", h=150):
    d.rounded_rectangle((140, y, 940, y + h), radius=24, outline=GO, width=3)
    d.text((540, y + h // 2 - 16), t, font=sans(30), fill=GR, anchor="ma")
def voet(d, Hh, t1, t2=None):
    d.text((540, Hh - (170 if t2 else 110)), t1, font=sansb(36), fill=GO, anchor="ma")
    if t2: d.text((540, Hh - 110), t2, font=sans(32), fill=C, anchor="ma")
def lijst(d, x, y, rijen, w, nm=36, af=25, stap=112, plaats=None):
    for i, (naam, afst, hl) in enumerate(rijen):
        d.rounded_rectangle((x, y, x + w, y + stap - 16), radius=18, fill=C)
        if hl: d.rounded_rectangle((x, y, x + 14, y + stap - 16), radius=7, fill=GO)
        tx = x + 34
        if plaats:
            d.text((x + 40, y + (stap - 16) // 2), plaats[i], font=serif(40), fill=GO, anchor="lm"); tx = x + 120
        d.text((tx, y + 14), naam, font=sansb(nm), fill=G)
        d.text((tx, y + 14 + nm + 8), afst, font=sans(af), fill=GRIJS)
        y += stap
    return y
def plak(im, src, x, y, w, r=30):
    t = src.resize((w, int(w * src.height / src.width)), Image.LANCZOS)
    m = Image.new("L", t.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, *t.size), radius=r, fill=255)
    im.paste(t, (x, y), m); return y + t.height
def qr(size):
    q = qrcode.QRCode(border=2, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(URL); q.make()
    return q.make_image(fill_color=G, back_color=C).convert("RGB").resize((size, size), Image.NEAREST)
def storykop(d, k, l1, l2=None, s1=100):
    kop(d, 540, 150, k, s=28, anchor="ma")
    d.text((540, 215), l1, font=serif(s1), fill=C, anchor="ma")
    if l2: d.text((540, 215 + s1 + 30), l2, font=serif(50), fill=GO, anchor="ma")

# 08u30 story: we zijn er
im, d = doek(*S)
storykop(d, "JUMPING MECHELEN · NEKKERHAL", "We zijn er!", "Vandaag lopen wij rond in de hal.")
y = plak(im, trui, 240, 470, 600)
d.text((540, y + 50), "Spot de trui. Scan de QR-code. Zeg hallo.", font=sansb(38), fill=C, anchor="ma")
sticker(d, y + 140, "(poll: Zie je ons al? Ja, gespot! / Ik volg online)", 170)
voet(d, H, "#droomveulen · tot en met zondag 3 januari")
im.save(f"{UIT}/story-0830-we-zijn-er.png")

# 09u00 story: Stephex Last Chance 9.15
im, d = doek(*S)
storykop(d, "STRAKS 9.15 · CHRISTMAS ARENA", "Stephex 1m50", "CSI5* · 24 merries en hengsten", s1=96)
y = lijst(d, 110, 420, [("Victory Music Z", "merrie 2018 · Vigo d'Arsouilles x Elle van't Ameldonk Z · 2e op 28/12", True),
                        ("Cortez FZ", "hengst 2018 · Cornet Obolensky x Canturano · 5e gisteren CSI5*", True),
                        ("Nobel van de Vrombautshoeve Z", "hengst 2016 · Nabab de Rêve x Corrado I", False),
                        ("Odiamant van 't Laar", "merrie 2014 · Diamant de Semilly x Clearway", False),
                        ("Herald d'Emeraude", "hengst 2017 · Emerald x L'arc de Triomphe", False),
                        ("Roxanne de Regor", "merrie 2017 · Kannan x Cento", False)], 860, nm=34, af=23, stap=150)
d.text((540, y + 20), "Welke zet jij naast je merrie?", font=sansb(38), fill=C, anchor="ma")
sticker(d, y + 100, "(poll: Victory Music Z / Cortez FZ)")
voet(d, H, "Alle starters: fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-0900-stephex.png")

# 10u00 post: winnaars van gisteren, vandaag opnieuw
im, d = doek(*P)
kop(d, 80, 70, "UITSLAGEN DINSDAG 29/12", s=24)
d.text((80, 125), "Gisteren vooraan.", font=serif(70), fill=C)
d.text((80, 210), "Vandaag opnieuw.", font=serif(70), fill=GO)
d.text((80, 310), "Merries uit de top van gisteren die vandaag weer starten:", font=sans(29), fill=C)
y = lijst(d, 80, 370, [("Mijou de Hulst", "1e Carlsberg 1m45 · Der Senaat x Papillon Rouge · 18.35 GP", True),
                       ("Iamzelle Duverie", "2e Carlsberg 1m45 · Diamant de Semilly x Kannan · 18.35 GP", False),
                       ("Lambada D", "1e Ifor Williams 1m35 · Edjaz v. 't Merelsnest x Diamant · 14.25", True),
                       ("Tindra WP Z", "2e Ifor Williams 1m35 · Tangelo vd Zuuthoeve x Indorado · 14.25", False),
                       ("Stella VDE", "4e Ifor Williams 1m35 · Nixon van 't Meulenhof x Querlybet Hero · 14.25", False),
                       ("Oilily de Muze", "3e CSI5* 1m45 · Vigo d'Arsouilles x Ramiro Z", False)],
          920, nm=34, af=22, stap=110)
d.text((80, y + 15), "Wie is jouw favoriet? Zet het in de comments.", font=sansb(32), fill=C)
d.text((80, y + 68), "fokwijzer.onrender.com/jm · link in bio", font=sansb(32), fill=GO)
im.save(f"{UIT}/post-1000-winnaars.png")

# 11u00 story: programma vandaag
im, d = doek(*S)
storykop(d, "JUMPING MECHELEN · SLOTDAG", "Vandaag, woensdag 30/12", s1=66)
y = 340
for uur, proef, info in [("9.15", "Stephex 1m50", "CSI5* · 24 merries en hengsten"),
                         ("14.25", "De Sutter 1m35", "CSI2* · 24 merries en hengsten"),
                         ("15.00", "World Cup 1m60", "Longines FEI · 23 merries en hengsten"),
                         ("18.35", "Grote Prijs 1m45", "CSI2* · 24 merries en hengsten")]:
    d.rounded_rectangle((110, y, 970, y + 180), radius=24, fill=C)
    d.text((150, y + 30), uur, font=serif(56), fill=GO)
    d.text((370, y + 34), proef, font=sansb(38), fill=G)
    d.text((370, y + 98), info, font=sans(29), fill=GRIJS)
    y += 205
d.text((540, y + 20), "Allemaal in De Fokwijzer, met afstamming.", font=sans(36), fill=C, anchor="ma")
sticker(d, y + 100)
voet(d, H, "En wij lopen rond: spot de trui", "#droomveulen · tot en met 3 januari")
im.save(f"{UIT}/story-1100-programma.png")

# 12u00 story: #droomveulen, nog 5 dagen
im, d = doek(*S)
storykop(d, "WEDSTRIJD · NOG 5 DAGEN", "#droomveulen", "Win de stamboom van je droomveulen.", s1=96)
pr = Image.open(PRIJS).convert("RGB")
y = plak(im, pr, 110, 450, 860, 18) + 40
for i, t in enumerate(["Kies een hengst die in Mechelen startte", "Zet hem naast een merrie bij Virtueel veulen", "Deel de schermafbeelding met #droomveulen"]):
    d.ellipse((110, y + i * 90, 166, y + i * 90 + 56), fill=GO)
    d.text((138, y + i * 90 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
    d.text((190, y + i * 90 + 10), t, font=sans(34), fill=C)
y += 280
d.text((540, y), "Tag @fokwijzer · jury, geen loting · tot en met 3/1", font=sans(30), fill=C, anchor="ma")
sticker(d, y + 70)
im.save(f"{UIT}/story-1200-droomveulen.png")

# 13u00 story: app op je gsm, in de hal
im, d = doek(*S)
storykop(d, "IN DE NEKKERHAL?", "Zwak bereik?", "Zet De Fokwijzer op je gsm.", s1=100)
y = 470
for titel, tekst in [("Android", "Open fokwijzer.onrender.com en tik op\n\"Installeer de app\"."),
                     ("iPhone", "Open de site in Safari, tik op Deel\nen kies \"Zet op beginscherm\"."),
                     ("Daarna", "Paarden die je al bekeek, openen ook\nzonder verbinding.")]:
    d.rounded_rectangle((110, y, 970, y + 220), radius=24, fill=C)
    d.text((150, y + 30), titel, font=sansb(40), fill=G)
    d.multiline_text((150, y + 95), tekst, font=sans(32), fill=GRIJS, spacing=10)
    y += 250
d.text((540, y + 20), "Lukt het niet? Spreek ons aan, we helpen je.", font=sansb(34), fill=C, anchor="ma")
sticker(d, y + 100)
im.save(f"{UIT}/story-1300-app.png")

# 13u30 post: World Cup 15 uur
im, d = doek(*P)
kop(d, 80, 70, "VANDAAG 15.00 · WORLD CUP 1m60", s=24)
d.text((80, 125), "23 merries en hengsten", font=serif(64), fill=C)
d.text((80, 205), "in de World Cup.", font=serif(64), fill=GO)
d.text((80, 300), "Allemaal in De Fokwijzer. Zes om te volgen:", font=sans(30), fill=C)
y = lijst(d, 80, 360, [("Portobella van de Fruitkorf", "merrie 2015 · Bamako de Muze x Nabab de Rêve", True),
                       ("Vida Loca Z", "merrie 2016 · Vigo d'Arsouilles x Cornet Obolensky", False),
                       ("Bond Jamesbond de Hay", "hengst 2011 · Diamant de Semilly x Kannan", True),
                       ("Casual DV Z", "merrie 2015 · Cornet Obolensky x Cicero Z van Paemel", False),
                       ("Quito de Mariposa", "hengst 2016 · Comme Il Faut x Air Jordan Z", True),
                       ("Moonshine van T Ameldonk Z", "merrie 2015 · Marius Claudius x Casall", False)],
          920, nm=34, af=24, stap=110)
d.text((80, y + 15), "Welke zet jij naast je merrie? #droomveulen", font=sansb(32), fill=C)
d.text((80, y + 68), "fokwijzer.onrender.com/jm · link in bio", font=sansb(32), fill=GO)
im.save(f"{UIT}/post-1330-worldcup.png")

# 14u00 story: De Sutter 14.25, top 4 van gisteren
im, d = doek(*S)
storykop(d, "STRAKS 14.25 · NEW YEAR ARENA", "De top 4 van gisteren", "springt opnieuw. De Sutter 1m35.", s1=70)
y = lijst(d, 110, 400, [("Lambada D", "merrie 2011 · Edjaz van 't Merelsnest x Diamant de Semilly", True),
                        ("Tindra WP Z", "merrie 2016 · Tangelo van de Zuuthoeve x Indorado", True),
                        ("Pilar Dwerse Hagen", "merrie 2015 · Carlow van de Helle x Querlybet Hero", True),
                        ("Stella VDE", "merrie 2018 · Nixon van 't Meulenhof x Querlybet Hero", True)],
          860, nm=36, af=23, stap=150, plaats=["1", "2", "3", "4"])
d.text((540, y + 10), "En ook: Super Star van 't Keikelhof", font=sansb(34), fill=C, anchor="ma")
d.text((540, y + 60), "hengst 2018 · Big Star x For Pleasure", font=sans(30), fill=GO, anchor="ma")
sticker(d, y + 140, "(poll: Wint Lambada D opnieuw? Ja / Nee)")
voet(d, H, "Uitslag 29/12: Longines Timing")
im.save(f"{UIT}/story-1400-de-sutter.png")

# 14u45 story: World Cup, wie wint?
im, d = doek(*S)
storykop(d, "OM 15.00 · WORLD CUP 1m60", "Wie wint?", "Kies jouw merrie of hengst.", s1=120)
y = lijst(d, 110, 470, [("Vida Loca Z", "merrie 2016 · Vigo d'Arsouilles x Cornet Obolensky", True),
                        ("Portobella van de Fruitkorf", "merrie 2015 · Bamako de Muze x Nabab de Rêve", True),
                        ("Bond Jamesbond de Hay", "hengst 2011 · Diamant de Semilly x Kannan", True)],
          860, nm=36, af=24, stap=170, plaats=["A", "B", "C"])
sticker(d, y + 40, "(quizsticker: A / B / C, of poll met twee namen)", 190)
voet(d, H, "fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-1445-wie-wint.png")

# 16u00 story: vaderbingo World Cup
im, d = doek(*S)
storykop(d, "VADERBINGO · WORLD CUP", "Welke vader", "zag jij het vaakst?", s1=100)
y = 470
for vader, n, wie in [("Comme Il Faut", "3", "Quito de Mariposa, Riesling van T Roosakker, Comme Elle Faut Odth Z"),
                      ("Vigo d'Arsouilles", "2", "Vida Loca Z, Minute Man"),
                      ("Tobago Z", "2", "Orak d'Hamwyck T&L, Otello de Guldenboom"),
                      ("Cornet Obolensky", "1", "Casual DV Z"),
                      ("Diamant de Semilly", "1", "Bond Jamesbond de Hay")]:
    d.rounded_rectangle((110, y, 970, y + 170), radius=24, fill=C)
    d.text((150, y + 85), n + "x", font=serif(60), fill=GO, anchor="lm")
    d.text((290, y + 28), vader, font=sansb(40), fill=G)
    d.multiline_text((290, y + 88), wie if len(wie) < 40 else wie.replace(", R", ",\nR", 1), font=sans(24), fill=GRIJS, spacing=6)
    y += 190
d.text((540, y + 10), "Vader van merries en hengsten in de World Cup", font=sans(28), fill=C, anchor="ma")
sticker(d, y + 70, "(vraagsticker: Welke vader is jouw favoriet?)")
voet(d, H, "fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-1600-vaderbingo.png")

# 17u15 story: kom scannen (QR)
im, d = doek(*S)
storykop(d, "WE ZIJN NOG IN DE HAL", "Kom scannen!", "We maken samen je droomveulen.", s1=110)
y = plak(im, trui, 300, 470, 480)
d.rounded_rectangle((330, y + 50, 750, y + 470), radius=24, fill=C); im.paste(qr(400), (340, y + 60))
d.text((540, y + 510), "Of scan hier, vanuit de tribune.", font=sans(34), fill=C, anchor="ma")
sticker(d, y + 580, "(vraagsticker: Waar zit jij? Wij komen langs)", 150)
im.save(f"{UIT}/story-1715-kom-scannen.png")

# 18u15 story: Grote Prijs CSI2* 18.35
im, d = doek(*S)
storykop(d, "STRAKS 18.35 · GROTE PRIJS", "Lukt het Mijou", "de Hulst opnieuw?", s1=86)
y = lijst(d, 110, 430, [("Mijou de Hulst", "merrie 2012 · Der Senaat x Papillon Rouge · won gisteren", True),
                        ("Iamzelle Duverie", "merrie 2018 · Diamant de Semilly x Kannan · 2e gisteren", True),
                        ("Nikita Ck Z", "merrie 2018 · Nixon van 't Meulenhof x Diamant de Semilly", False),
                        ("Cristal de Laubry Z", "hengst 2017 · Comme Il Faut x Nabab de Rêve", False),
                        ("Pepper van het Oosthof", "hengst 2015 · Cornet Obolensky x Argentinus", False)],
          860, nm=36, af=23, stap=150)
sticker(d, y + 30, "(poll: Mijou de Hulst / Iamzelle Duverie)")
voet(d, H, "fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-1815-grote-prijs.png")

# 18u30 story: bij de reel
im, d = doek(*S)
storykop(d, "VANDAAG IN DE NEKKERHAL", "Bedankt voor", "elke scan en elk babbeltje.", s1=100)
y = plak(im, trui, 270, 470, 540)
d.text((540, y + 50), "Nog niet meegedaan met #droomveulen?", font=sansb(38), fill=C, anchor="ma")
d.text((540, y + 110), "Het kan nog tot en met zondag 3 januari.", font=sans(34), fill=GO, anchor="ma")
sticker(d, y + 190)
voet(d, H, "fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-1830-bedankt.png")

# 20u00 post: bedankt Mechelen
im, d = doek(*P)
kop(d, 80, 70, "JUMPING MECHELEN 2026 · NEKKERHAL", s=24)
d.text((80, 125), "Bedankt, Mechelen.", font=serif(76), fill=C)
d.text((80, 220), "#droomveulen loopt nog.", font=serif(58), fill=GO)
plak(im, trui, 640, 330, 360, 24)
y = 360
for i, t in enumerate(["Kies een hengst die in", "Mechelen startte", "Zet hem naast een merrie", "bij Virtueel veulen", "Deel je schermafbeelding", "met #droomveulen"]):
    if i % 2 == 0:
        d.ellipse((80, y, 136, y + 56), fill=GO); d.text((108, y + 28), str(i // 2 + 1), font=sansb(32), fill=G, anchor="mm")
        d.text((160, y + 6), t, font=sansb(32), fill=C)
    else:
        d.text((160, y + 46), t, font=sans(30), fill=C); y += 140
d.text((80, y + 20), "Tot en met zondag 3 januari. Jury, geen loting.", font=sans(30), fill=C)
d.text((80, y + 70), "1e prijs: je droomveulen ingekaderd + een trui.", font=sans(30), fill=C)
d.text((80, y + 150), "fokwijzer.onrender.com/jm · link in bio", font=sansb(34), fill=GO)
im.save(f"{UIT}/post-2000-bedankt.png")

# 21u30 story: tot volgend jaar, nog 4 dagen
im, d = doek(*S)
storykop(d, "JUMPING MECHELEN 2026", "Dat was het!", "Wat was jouw hoogtepunt?", s1=110)
d.rounded_rectangle((110, 470, 970, 900), radius=24, fill=C)
d.text((540, 520), "Nog 4 dagen #droomveulen", font=sansb(44), fill=G, anchor="ma")
d.multiline_text((540, 600), "Een hengst die in Mechelen startte,\nnaast een merrie bij Virtueel veulen.\nDeel het met #droomveulen en @fokwijzer.", font=sans(34), fill=GRIJS, anchor="ma", align="center", spacing=12)
sticker(d, 960, "(vraagsticker: Wat was jouw hoogtepunt?)", 190)
sticker(d, 1200)
voet(d, H, "fokwijzer.onrender.com/jm/uitslagen")
im.save(f"{UIT}/story-2130-dat-was-het.png")

# REEL 18u00 (13 s): vandaag, World Cup-starters opzoeken, droomveulen, eindbeeld QR
def base(k):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 230), k, font=sansb(36), fill=GO); d.line((90, 290, 330, 290), fill=GO, width=4)
    d.text((W // 2, H - 230), "fokwijzer.onrender.com/jm", font=lora(44, 600), fill=GO, anchor="mm")
    return im, d
im, d = base("JUMPING MECHELEN · VANDAAG")
d.text((90, 340), "Vandaag.", font=lora(170), fill=C)
d.text((90, 545), "Wij lopen rond in de hal.", font=lora(68), fill=GO)
y = plak(im, trui, 195, 680, 690)
d.text((W // 2, y + 70), "Spot de trui.", font=lora(64, 600), fill=C, anchor="mm")
im.save(f"{UIT}/reel-1.png")
im, d = base("WORLD CUP 1m60 · 15.00")
d.text((90, 340), "23 merries", font=lora(110), fill=C); d.text((90, 470), "en hengsten.", font=lora(110), fill=C)
d.text((90, 620), "Elk paard in De Fokwijzer.", font=sans(44), fill=GO)
lijst(d, 90, 720, [("Bond Jamesbond de Hay", "hengst 2011 · Diamant de Semilly x Kannan", True),
                   ("Portobella van de Fruitkorf", "merrie 2015 · Bamako de Muze x Nabab de Rêve", True),
                   ("Vida Loca Z", "merrie 2016 · Vigo d'Arsouilles x Cornet Obolensky", True),
                   ("Quito de Mariposa", "hengst 2016 · Comme Il Faut x Air Jordan Z", True)], 900, nm=38, af=25, stap=150)
im.save(f"{UIT}/reel-2.png")
im, d = base("#DROOMVEULEN · NOG 5 DAGEN")
for i, t in enumerate(["Zag je een hengst", "die je bevalt?"]): d.text((90, 360 + i * 120), t, font=lora(100), fill=C)
d.text((90, 620), "Zet hem naast je merrie. Win je droomveulen.", font=sans(38), fill=GO)
y = plak(im, Image.open(PRIJS).convert("RGB"), 110, 720, 860, 18)
d.text((W // 2, y + 60), "Tot en met zondag 3 januari", font=sans(38), fill=C, anchor="mm")
im.save(f"{UIT}/reel-3.png")
im, d = base("WOENSDAG 30 DECEMBER · NEKKERHAL")
y = 380
for t in ["Spot de trui.", "Scan.", "Zeg hallo."]:
    d.text((90, y), t, font=lora(110), fill=C); y += 135
y += 30; d.text((90, y), "Gratis, zonder account.", font=sans(46), fill=GO); y += 64
d.text((W // 2, y + 30), "Niet in Mechelen? Scan hier:", font=sans(34), fill=MUTE, anchor="mm"); y += 20
d.rounded_rectangle((320, y + 50, 760, y + 490), radius=24, fill=C); im.paste(qr(420), (330, y + 60))
d.text((W // 2, y + 580), "De Fokwijzer", font=lora(76), fill=C, anchor="mm")
d.text((W // 2, y + 655), "Gratis wikigids voor fokkers", font=sans(36), fill=MUTE, anchor="mm")
im.save(f"{UIT}/reel-cover.png")
dur = [3.0, 3.5, 3.0, 3.5]; tot = sum(dur); fr = ["reel-1", "reel-2", "reel-3", "reel-cover"]
cmd = ["ffmpeg", "-y", "-loglevel", "error"]
for f, t in zip(fr, dur): cmd += ["-loop", "1", "-t", str(t + 0.5), "-i", f"{UIT}/{f}.png"]
cmd += ["-i", "marketing/huisstijl/fokwijzer-deuntje-20s.m4a"]
fc = "".join(f"[{i}:v]scale=1080:1920,setsar=1,fps=30[s{i}];" for i in range(4))
off = dur[0]; fc += f"[s0][s1]xfade=transition=fade:duration=0.4:offset={off}[x1];"
off += dur[1]; fc += f"[x1][s2]xfade=transition=fade:duration=0.4:offset={off}[x2];"
off += dur[2]; fc += f"[x2][s3]xfade=transition=fade:duration=0.4:offset={off}[v];"
fc += f"[4:a]atrim=0:{tot},afade=t=out:st={tot-1.5}:d=1.5[au]"
cmd += ["-filter_complex", fc, "-map", "[v]", "-map", "[au]", "-t", str(tot), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", f"{UIT}/fokwijzer-reel-2026-12-30.mp4"]
subprocess.run(cmd, check=True)
print("ok")
