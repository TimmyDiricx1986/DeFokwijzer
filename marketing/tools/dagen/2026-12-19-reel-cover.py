# Eindbeeld/cover en story van de extra reel 19 december 2026 (1080x1920): top 5 vaders in De Fokwijzer (geteld in de gegevens van main op 19/12).
from PIL import Image, ImageDraw, ImageFont
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
TOP = [("Diamant de Semilly", 40), ("Chacco-Blue", 39), ("Cornet Obolensky", 32), ("Heartbreaker", 28), ("For Pleasure", 26)]
def basis(titel2):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 150), "T O P   5   V A D E R S", font=sansb(32), fill=GO)
    d.text((90, 225), "Meeste nakomelingen", font=serif(76), fill=C)
    d.text((90, 325), titel2, font=serif(76), fill=GO)
    return im, d
def lijst(d, y0, stap=150):
    for i, (n, k) in enumerate(TOP):
        y = y0 + i * stap
        d.text((90, y), f"{i+1}", font=serif(64), fill=GO)
        d.text((170, y + 2), n, font=serif(46), fill=C)
        bw = int(560 * k / 40); d.rounded_rectangle((170, y + 72, 170 + bw, y + 100), radius=14, fill=GO)
        d.text((170 + bw + 24, y + 62), str(k), font=sansb(40), fill=C)
im, d = basis("in De Fokwijzer.")
lijst(d, 520)
d.line((90, 1300, 990, 1300), fill=GO, width=3)
d.text((90, 1335), "Zit één van hen in jouw merrie?", font=serif(46), fill=C)
d.text((90, 1405), "Check de inteelt vóór je dekt.", font=sans(40), fill=C)
d.text((90, 1480), "Gratis · link in bio →", font=sansb(44), fill=GO)
d.text((90, 1580), "Geteld in De Fokwijzer, 19 december 2026", font=sans(28), fill=(170, 180, 170))
im.save("marketing/2026-12-19/reel-cover.png")
im, d = basis("in De Fokwijzer.")
lijst(d, 470, 120)
d.text((540, 1130), "Welke vader zit in jouw merrie?", font=serif(44), fill=C, anchor="ma")
d.text((540, 1640), "Stuur door naar je stalgenoot.", font=sans(38), fill=C, anchor="ma")
d.text((540, 1720), "fokwijzer.onrender.com", font=sansb(42), fill=GO, anchor="ma")
im.save("marketing/2026-12-19/reel-story.png")
