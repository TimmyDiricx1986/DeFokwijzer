# Jumping Mechelen, dinsdag 29 december 2026: dagpakket "elk uur iets" (verzoek Timmy, 28/12: meer gebruikers op de site
# en meer bekendheid voor #droomveulen). Gegevens: uitslagen 28/12 (claude/uitslagen-jumping-mechelen-2026-12-28.md,
# Longines Timing) en startlijsten 29/12 op /jm/<proef>.html (branch main). Enkel merries en hengsten, geen ruinen.
# Gebruik: python3 2026-12-29-mechelen.py <prijs-stamboomkaart.jpg van /jm>
import os, sys
from PIL import Image, ImageDraw, ImageFont
UIT = "marketing/2026-12-29"; os.makedirs(UIT, exist_ok=True)
PRIJS = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/jm/prijs.jpg"
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232); GR = (150, 160, 150); GRIJS = (90, 100, 95)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)

def doek(w, h): im = Image.new("RGB", (w, h), G); return im, ImageDraw.Draw(im)
def kop(d, x, y, t, s=28, anchor="la"): d.text((x, y), "   ".join(" ".join(w) for w in t.split(" ")), font=sansb(s), fill=GO, anchor=anchor)
def sticker(d, y, t="(zet hier de link-sticker)"):
    d.rounded_rectangle((140, y, 940, y + 150), radius=24, outline=GO, width=3)
    d.text((540, y + 60), t, font=sans(30), fill=GR, anchor="ma")
def lijst(d, x, y, rijen, w, nm=36, af=26, stap=112, plaats=None):
    for i, (naam, afst, hl) in enumerate(rijen):
        d.rounded_rectangle((x, y, x + w, y + stap - 16), radius=18, fill=C)
        if hl: d.rounded_rectangle((x, y, x + 14, y + stap - 16), radius=7, fill=GO)
        tx = x + 34
        if plaats:
            d.text((x + 34, y + (stap - 16) // 2), plaats[i], font=serif(44), fill=GO, anchor="lm"); tx = x + 130
        d.text((tx, y + 14), naam, font=sansb(nm), fill=G)
        d.text((tx, y + 14 + nm + 8), afst, font=sans(af), fill=GRIJS)
        y += stap
    return y
def voet(d, H, t1, t2=None):
    d.text((540, H - (170 if t2 else 110)), t1, font=sansb(36), fill=GO, anchor="ma")
    if t2: d.text((540, H - 110), t2, font=sans(32), fill=C, anchor="ma")
S = (1080, 1920); P = (1080, 1350)

# 09u00 story: gisteren in Mechelen
im, d = doek(*S)
kop(d, 540, 150, "GISTEREN IN MECHELEN", anchor="ma")
d.text((540, 215), "De winnaars", font=serif(92), fill=C, anchor="ma")
d.text((540, 335), "staan in De Fokwijzer.", font=serif(54), fill=GO, anchor="ma")
y = 440
for proef, naam, afst in [("Agora 1m40 CSI5*", "Oilily de Muze", "merrie 2014 · Vigo d'Arsouilles x Ramiro Z"),
                          ("GP Azelhof 1m40 (jonge ruiters)", "Ilypsho", "hengst 2013 · VDL Zirocco Blue x Ircolando"),
                          ("CSI2* 1m40", "Mijou de Hulst", "merrie 2012 · Der Senaat x Papillon Rouge"),
                          ("Avant 1m35 CSI2*", "Stella VDE", "merrie 2018 · Nixon van 't Meulenhof x Querlybet Hero")]:
    d.rounded_rectangle((110, y, 970, y + 200), radius=24, fill=C)
    d.text((150, y + 26), "1e · " + proef, font=sansb(28), fill=GO)
    d.text((150, y + 72), naam, font=serif(52), fill=G)
    d.text((150, y + 145), afst, font=sans(28), fill=GRIJS)
    y += 225
d.text((540, y + 20), "Tik erop en zie met wie ze passen.", font=sans(36), fill=C, anchor="ma")
sticker(d, y + 100)
voet(d, S[1], "Alle uitslagen: fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-0900-winnaars.png")

# 10u00 post: Vigo d'Arsouilles 1-2
im, d = doek(*P)
kop(d, 80, 70, "AGORA 1m40 CSI5* · UITSLAG", s=26)
d.text((80, 125), "Vigo d'Arsouilles", font=serif(74), fill=C)
d.text((80, 215), "op 1 en 2.", font=serif(74), fill=GO)
d.text((80, 320), "Gisteren tipten we 3 dochters van Vigo. Zo deden ze het:", font=sans(30), fill=C)
y = lijst(d, 80, 390, [("Oilily de Muze", "merrie 2014 · Vigo d'Arsouilles x Ramiro Z", True),
                       ("Victory Music Z", "merrie 2018 · Vigo d'Arsouilles x Emerald van 't Ruytershof", True),
                       ("Vida Loca Z", "merrie 2016 · Vigo d'Arsouilles x Cornet Obolensky", True)],
          920, nm=40, af=23, stap=130, plaats=["1", "2", "9"])
d.rounded_rectangle((80, y + 20, 1000, y + 190), radius=20, outline=GO, width=3)
d.text((110, y + 45), "Vandaag om 18.05 springen Oilily de Muze", font=sansb(32), fill=C)
d.text((110, y + 95), "en Victory Music Z opnieuw (1m45 CSI5*).", font=sansb(32), fill=C)
d.text((80, y + 230), "Welke hengst zet jij naast jouw merrie?", font=sansb(34), fill=C)
d.text((80, y + 285), "#droomveulen · fokwijzer.onrender.com/jm", font=sansb(34), fill=GO)
im.save(f"{UIT}/post-1000-vigo.png")

# 11u00 story: programma vandaag
im, d = doek(*S)
kop(d, 540, 150, "JUMPING MECHELEN", anchor="ma")
d.text((540, 220), "Vandaag, dinsdag 29/12", font=serif(70), fill=C, anchor="ma")
y = 360
for uur, proef, info in [("11.45", "Ifor Williams 1m35", "CSI2* · 20 merries en hengsten"),
                         ("15.20", "Carlsberg 1m45", "CSI2* · 27 merries en hengsten"),
                         ("18.05", "Bosmans 1m45", "CSI5* · 22 merries en hengsten"),
                         ("20.35", "Grote Prijs 1m55", "CSI5* · 25 merries en hengsten")]:
    d.rounded_rectangle((110, y, 970, y + 180), radius=24, fill=C)
    d.text((150, y + 30), uur, font=serif(56), fill=GO)
    d.text((370, y + 34), proef, font=sansb(38), fill=G)
    d.text((370, y + 98), info, font=sans(30), fill=GRIJS)
    y += 205
d.text((540, y + 20), "Allemaal in De Fokwijzer, met afstamming.", font=sans(36), fill=C, anchor="ma")
sticker(d, y + 100)
voet(d, S[1], "Morgen zijn we er zelf: spot de trui", "#droomveulen · tot en met 3 januari")
im.save(f"{UIT}/story-1100-programma.png")

# 12u00 story: #droomveulen in 3 stappen met de prijs
im, d = doek(*S)
kop(d, 540, 150, "WEDSTRIJD", anchor="ma")
d.text((540, 215), "#droomveulen", font=serif(96), fill=C, anchor="ma")
d.text((540, 340), "Win de stamboom van je droomveulen.", font=serif(46), fill=GO, anchor="ma")
pr = Image.open(PRIJS).convert("RGB"); pw = 860; pr = pr.resize((pw, int(pw * pr.size[1] / pr.size[0])))
im.paste(pr, (110, 430)); y = 430 + pr.size[1] + 40
for i, t in enumerate(["Kies een hengst die in Mechelen startte", "Zet hem naast een merrie bij Virtueel veulen", "Deel de schermafbeelding met #droomveulen"]):
    d.ellipse((110, y + i * 90, 166, y + i * 90 + 56), fill=GO)
    d.text((138, y + i * 90 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
    d.text((190, y + i * 90 + 10), t, font=sans(34), fill=C)
y += 280
d.text((540, y), "Tag @fokwijzer · jury, geen loting · tot en met 3/1", font=sans(30), fill=C, anchor="ma")
sticker(d, y + 70)
im.save(f"{UIT}/story-1200-droomveulen.png")

# 13u00 story: zet De Fokwijzer op je gsm (bezoekers en app)
im, d = doek(*S)
kop(d, 540, 150, "IN DE NEKKERHAL?", anchor="ma")
d.text((540, 220), "Zet De Fokwijzer", font=serif(84), fill=C, anchor="ma")
d.text((540, 330), "op je gsm.", font=serif(84), fill=GO, anchor="ma")
y = 500
for titel, tekst in [("Android", "Open fokwijzer.onrender.com en tik op\n\"Installeer de app\"."),
                     ("iPhone", "Open de site in Safari, tik op Deel\nen kies \"Zet op beginscherm\"."),
                     ("Zwak bereik?", "Paarden die je al bekeek, openen ook\nzonder verbinding.")]:
    d.rounded_rectangle((110, y, 970, y + 220), radius=24, fill=C)
    d.text((150, y + 30), titel, font=sansb(40), fill=G)
    d.multiline_text((150, y + 95), tekst, font=sans(32), fill=GRIJS, spacing=10)
    y += 250
d.text((540, y + 20), "Gratis, zonder App Store.", font=sansb(38), fill=C, anchor="ma")
sticker(d, y + 100)
voet(d, S[1], "Morgen zijn we er zelf: spot de trui")
im.save(f"{UIT}/story-1300-app.png")

# 14u30 post: Carlsberg 1m45, de winnares van gisteren springt opnieuw
im, d = doek(*P)
kop(d, 80, 70, "VANDAAG 15.20 · CARLSBERG 1m45 CSI2*", s=26)
d.text((80, 125), "Gisteren gewonnen.", font=serif(70), fill=C)
d.text((80, 210), "Vandaag opnieuw.", font=serif(70), fill=GO)
d.text((80, 310), "27 merries en hengsten aan de start, allemaal in De Fokwijzer:", font=sans(29), fill=C)
y = lijst(d, 80, 375, [("Mijou de Hulst", "merrie 2012 · Der Senaat x Papillon Rouge · won gisteren de 1m40", True),
                       ("Iamzelle Duverie", "merrie 2018 · Diamant de Semilly x Kannan", False),
                       ("Kaletto", "merrie 2015 · Cornet Obolensky x VDL Zirocco Blue", False),
                       ("Nikita Ck Z", "merrie 2018 · Nixon van 't Meulenhof x Diamant de Semilly", False),
                       ("Cristal de Laubry Z", "hengst 2017 · Comme Il Faut x Nabab de Rêve", False),
                       ("Pepper van het Oosthof", "hengst 2015 · Cornet Obolensky x Argentinus", False)],
          920, nm=36, af=25, stap=112)
d.text((80, y + 20), "Wie is jouw favoriet? Zet het in de comments.", font=sansb(34), fill=C)
d.text((80, y + 75), "fokwijzer.onrender.com/jm · link in bio", font=sansb(34), fill=GO)
im.save(f"{UIT}/post-1430-carlsberg.png")

# 16u00 story: morgen zijn we er, spot de trui
im, d = doek(*S)
kop(d, 540, 150, "MORGEN · WOENSDAG 30/12", anchor="ma")
d.text((540, 220), "Spot de trui.", font=serif(96), fill=C, anchor="ma")
d.text((540, 345), "Wij lopen rond in de Nekkerhal.", font=serif(48), fill=GO, anchor="ma")
t = Image.open("marketing/2026-12-24/trui-digitaal.png").convert("RGB"); tw = 720; t = t.resize((tw, int(tw * t.size[1] / t.size[0])))
d.rounded_rectangle((172, 442, 188 + tw, 458 + t.size[1]), radius=28, fill=GO); im.paste(t, (180, 450))
y = 450 + t.size[1] + 50
d.text((540, y), "Scan de QR-code op de rug.", font=sansb(40), fill=C, anchor="ma")
d.text((540, y + 65), "Spreek ons aan: we maken samen je droomveulen.", font=sans(34), fill=C, anchor="ma")
sticker(d, y + 140)
voet(d, S[1], "#droomveulen · tot en met 3 januari")
im.save(f"{UIT}/story-1600-trui.png")

# 17u30 story: straks 18.05, de Vigo-dochters opnieuw
im, d = doek(*S)
kop(d, 540, 150, "STRAKS 18.05 · BOSMANS 1m45 CSI5*", anchor="ma")
d.text((540, 220), "Nummer 1 en 2", font=serif(90), fill=C, anchor="ma")
d.text((540, 340), "van gisteren springen opnieuw.", font=serif(50), fill=GO, anchor="ma")
y = lijst(d, 110, 450, [("Oilily de Muze", "merrie 2014 · Vigo d'Arsouilles x Ramiro Z", True),
                        ("Victory Music Z", "merrie 2018 · Vigo d'Arsouilles x Emerald van 't Ruytershof", True),
                        ("Kantella van 't Merelsnest", "merrie 2017 · Kannan x Plot Blue", False),
                        ("Roxanne de Regor", "merrie 2017 · Kannan x Cento", False),
                        ("Riesling van 't Roosakker", "hengst 2017 · Comme Il Faut x Echo van 't Spieveld", False),
                        ("Cortez FZ", "hengst 2018 · Cornet Obolensky x Canturano", False)],
           860, nm=36, af=25, stap=120)
sticker(d, y + 40, "(zet hier de poll: Oilily of Victory?)")
voet(d, S[1], "22 merries en hengsten in De Fokwijzer")
im.save(f"{UIT}/story-1730-bosmans.png")

# 19u30 post: Grote Prijs 1m55
im, d = doek(*P)
kop(d, 80, 70, "VANAVOND 20.35 · GROTE PRIJS 1m55 CSI5*", s=26)
d.text((80, 125), "De Grote Prijs.", font=serif(74), fill=C)
d.text((80, 215), "Welke kies jij?", font=serif(74), fill=GO)
d.text((80, 320), "25 merries en hengsten aan de start, allemaal in De Fokwijzer:", font=sans(29), fill=C)
y = lijst(d, 80, 385, [("Oaky Flandria", "merrie 2014 · H&M Cabrio van de Heffinck x Cumano", False),
                       ("Moonshine van T Ameldonk Z", "merrie 2015 · Marius Claudius x Casall", False),
                       ("Sea Coast Chica V.V. Z", "merrie 2015 · Comme Il Faut x Chacco-Blue", False),
                       ("Orak d'Hamwyck T&L", "hengst 2014 · Tobago Z x Toulon", False),
                       ("Rainbow van 't Zorgvliet", "hengst 2017 · Cornet Obolensky x Vagabond de la Pomme", False),
                       ("Fast de Denat", "hengst 2015 · Contendro x Kannan", False)],
          920, nm=36, af=25, stap=112)
d.text((80, y + 20), "Zet een hengst uit Mechelen naast je merrie:", font=sansb(32), fill=C)
d.text((80, y + 72), "#droomveulen · fokwijzer.onrender.com/jm", font=sansb(34), fill=GO)
im.save(f"{UIT}/post-1930-grote-prijs.png")

# 20u30 story: wie wint de Grote Prijs? (poll)
im, d = doek(*S)
kop(d, 540, 150, "STRAKS 20.35 · GROTE PRIJS 1m55", anchor="ma")
d.text((540, 230), "Wie wint?", font=serif(120), fill=C, anchor="ma")
d.text((540, 390), "Kies je favoriet.", font=serif(56), fill=GO, anchor="ma")
y = lijst(d, 110, 520, [("Oaky Flandria", "merrie 2014 · Niels Bruynseels (19e in de Agora)", False),
                        ("Moonshine van T Ameldonk Z", "merrie 2015 · 7e in de Agora, foutloos", False),
                        ("Orak d'Hamwyck T&L", "hengst 2014 · 13e in de Agora, foutloos", False)],
           860, nm=38, af=27, stap=135)
sticker(d, y + 60, "(zet hier de poll- of quizsticker)")
voet(d, S[1], "Uitslag morgen op fokwijzer.onrender.com/jm")
im.save(f"{UIT}/story-2030-poll.png")

# 21u30 story: morgen World Cup en wij in de hal, #droomveulen
im, d = doek(*S)
kop(d, 540, 150, "MORGEN · SLOTDAG JUMPING MECHELEN", anchor="ma")
d.text((540, 230), "World Cup 1m60", font=serif(84), fill=C, anchor="ma")
d.text((540, 345), "om 15 uur. En wij zijn erbij.", font=serif(50), fill=GO, anchor="ma")
y = 470
for t1, t2 in [("Spot de trui", "Scan de QR-code op de rug en spreek ons aan."),
               ("Maak je droomveulen", "Een hengst uit Mechelen naast je merrie."),
               ("Deel en win", "#droomveulen en @fokwijzer, tot en met 3 januari.")]:
    d.rounded_rectangle((110, y, 970, y + 190), radius=24, fill=C)
    d.text((150, y + 32), t1, font=sansb(42), fill=G)
    d.text((150, y + 105), t2, font=sans(30), fill=GRIJS)
    y += 215
sticker(d, y + 60)
voet(d, S[1], "Tot morgen in de Nekkerhal!")
im.save(f"{UIT}/story-2130-morgen.png")
print("ok")
