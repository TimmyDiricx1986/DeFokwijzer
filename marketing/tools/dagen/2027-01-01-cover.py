# Eindbeeld/cover, TikTok-fotoslides en story 1 januari 2027: "Start 2027 met je eigen Fokwijzer".
# python3 marketing/tools/dagen/2027-01-01-cover.py <framesmap>
import sys
from PIL import Image, ImageDraw, ImageFont
FR = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/frames-2027-01-01"
OUT = "marketing/2027-01-01"
W, H = 1080, 1920
G = (19, 48, 42); GO = (176, 138, 90); C = (246, 241, 232)
serif = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", s)
sans = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", s)
sansb = lambda s: ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", s)

def kader(im, d, src, y0, breed=760):
    k = src.resize((breed, int(breed * src.size[1] / src.size[0])))
    x = (W - breed) // 2
    d.rounded_rectangle((x - 8, y0 - 8, x + breed + 8, y0 + k.size[1] + 8), radius=24, fill=GO); im.paste(k, (x, y0))
    return y0 + k.size[1]

s1 = Image.open(f"{FR}/s1/0040.jpg"); sw, sh = s1.size
comb = s1.crop((0, 0, sw, int(sh * 0.72)))
s2 = Image.open(f"{FR}/s2/0104.jpg"); stal = s2.crop((0, int(sh * 0.12), sw, int(sh * 0.72)))
s3 = Image.open(f"{FR}/s3/0104.jpg"); dos = s3.crop((0, 0, sw, int(sh * 0.72)))

def stappen(d, y):
    for i, t in enumerate(["Maak een gratis account", "Typ de naam van je merrie", "Combineer en hou haar dossier bij"]):
        d.ellipse((90, y + i * 85, 146, y + i * 85 + 56), fill=GO)
        d.text((118, y + i * 85 + 28), str(i + 1), font=sansb(32), fill=G, anchor="mm")
        d.text((170, y + i * 85 + 8), t, font=sans(38), fill=C)
    return y + 255

# eindbeeld en cover
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((90, 150), "G E L U K K I G   N I E U W J A A R", font=sansb(32), fill=GO)
d.text((90, 225), "Start 2027 met je", font=serif(80), fill=C)
d.text((90, 330), "eigen Fokwijzer.", font=serif(80), fill=GO)
y = kader(im, d, s1.crop((0, 770, sw, 1640)), 470, 800) + 55
y = stappen(d, y) + 10
d.line((90, y, 990, y), fill=GO, width=3)
d.text((90, y + 28), "Voor elke fokker, elke merrie.", font=sansb(40), fill=C)
d.text((90, y + 90), "Gratis · link in bio →", font=sansb(46), fill=GO)
im.save(f"{OUT}/reel-cover.png")

# TikTok-fotoslides (TikTok-video's halen sinds 18/12 bijna geen weergaven, fotoposts wel)
def slide(nr, boven, titel1, titel2, src, onder):
    im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
    d.text((90, 150), boven, font=sansb(32), fill=GO)
    d.text((90, 225), titel1, font=serif(76), fill=C)
    d.text((90, 325), titel2, font=serif(76), fill=GO)
    y = kader(im, d, src, 470, 860)
    d.text((540, min(y + 60, H - 250)), onder, font=sans(38), fill=C, anchor="ma")
    d.text((540, H - 150), "fokwijzer.onrender.com · gratis", font=sansb(36), fill=GO, anchor="ma")
    im.save(f"{OUT}/tiktok-{nr}.png")
slide(1, "S T A R T   2 0 2 7", "Je merrie erin.", "Meteen haar top.", comb, "Katanga V/h Dingeshof: de beste hengsten, met inteelt")
slide(2, "S T A P   1", "Typ de naam", "van je merrie.", stal, "Afstamming komt mee uit de wikigids")
slide(3, "S T A P   2", "Haar dossier,", "het hele jaar.", dos, "Dekking, echo, vaccins, met herinneringen")
import shutil; shutil.copy(f"{OUT}/reel-cover.png", f"{OUT}/tiktok-4.png")

# story met lege zone voor de poll
im = Image.new("RGB", (W, H), G); d = ImageDraw.Draw(im)
d.text((540, 170), "G E L U K K I G   N I E U W J A A R", font=sansb(30), fill=GO, anchor="ma")
d.text((540, 250), "Wat neem jij", font=serif(86), fill=C, anchor="ma")
d.text((540, 360), "mee naar 2027?", font=serif(86), fill=GO, anchor="ma")
y = kader(im, d, s1.crop((0, 770, sw, 1640)), 510, 760) + 60
d.rounded_rectangle((140, y, 940, y + 200), radius=24, outline=GO, width=3)
d.text((540, y + 85), "(zet hier de poll)", font=sans(30), fill=(150, 160, 150), anchor="ma")
d.text((540, H - 190), "Start 2027 met je eigen Fokwijzer", font=sansb(38), fill=C, anchor="ma")
d.text((540, H - 130), "Gratis · link in bio", font=sansb(36), fill=GO, anchor="ma")
im.save(f"{OUT}/story.png")
