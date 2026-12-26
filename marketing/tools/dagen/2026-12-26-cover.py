# Eindbeeld/cover en story 26 december 2026 (1080x1920): "Van account tot eerste merrie" en story "spot de trui" (aftellen, #droomveulen).
import sys
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2026-12-26"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)
src = Image.open(f"{FR}/s1/0060.jpg"); sw, sh = src.size
kaart = src.crop((0, int(sh * 0.37), sw, int(sh * 0.37) + int(sw * 0.95)))
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((90, 150), "J E   E I G E N   F O K W I J Z E R", font=sansb(32), fill=GO)
d.text((90, 225), "Van account", font=serif(84), fill=C)
d.text((90, 335), "tot eerste merrie.", font=serif(84), fill=GO)
k = kaart.resize((700, int(700 * kaart.size[1] / kaart.size[0])))
d.rounded_rectangle((182, 482, 898, 490 + k.size[1] + 8), radius=24, fill=GO); im.paste(k, (190, 490))
y = 490 + k.size[1] + 55
for i, t in enumerate(["Gratis account met Fokwijzer-profiel", "Typ de naam van je merrie", "Combineer: haar beste hengsten"]):
    d.ellipse((90, y + i * 85, 146, y + i * 85 + 56), fill=GO)
    d.text((118, y + i * 85 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
    d.text((170, y + i * 85 + 8), t, font=sans(38), fill=C)
y += 265
d.line((90, y, 990, y), fill=GO, width=3)
d.text((90, y + 28), "#droomveulen start vandaag", font=sansb(40), fill=C)
d.text((90, y + 90), "Gratis · link in bio →", font=sansb(46), fill=GO)
im.save("marketing/2026-12-26/reel-cover.png")
# story: aftellen naar woensdag 30/12, spot de trui
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 150), "J U M P I N G   M E C H E L E N", font=sansb(30), fill=GO, anchor="ma")
d.text((540, 220), "Nog 4 dagen.", font=serif(92), fill=C, anchor="ma")
d.text((540, 340), "Spot de Fokwijzer-trui.", font=serif(60), fill=GO, anchor="ma")
t = Image.open("marketing/2026-12-24/trui-digitaal.png").convert("RGB")
tw = 720; t = t.resize((tw, int(tw * t.size[1] / t.size[0])))
d.rounded_rectangle((180 - 8, 450 - 8, 180 + tw + 8, 450 + t.size[1] + 8), radius=28, fill=GO); im.paste(t, (180, 450))
y = 450 + t.size[1] + 50
d.text((540, y), "Woensdag 30 december · Nekkerhal", font=sansb(40), fill=C, anchor="ma")
d.text((540, y + 65), "Scan de QR-code op de rug en spreek ons aan.", font=sans(34), fill=C, anchor="ma")
d.rounded_rectangle((140, y + 140, 940, y + 290), radius=24, outline=GO, width=3)
d.text((540, y + 200), "(zet hier de link-sticker)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, H - 110), "#droomveulen · tot en met 3 januari", font=sansb(36), fill=GO, anchor="ma")
im.save("marketing/2026-12-26/story.png")
