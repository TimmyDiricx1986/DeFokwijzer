# Digitale versie van de echte trui (achterkant), zonder achtergrond: grijze trui, opdruk uit de foto, scherpe QR.
# Gebruik: python3 marketing/tools/trui-digitaal.py <trui-echt.jpg> <uit.png>
import sys,subprocess,os,qrcode,numpy as np
from PIL import Image,ImageDraw,ImageFilter
tmp=sys.argv[2]+".print.png"
subprocess.run(["python3",os.path.join(os.path.dirname(__file__),"trui-print.py"),sys.argv[1],tmp],check=True)
pr=Image.open(tmp).convert("RGBA"); os.remove(tmp)
W,H=1200,1300; BG=(246,241,232); GR=(176,174,171); GR2=(160,158,155)
im=Image.new("RGB",(W,H),BG)
# schaduw + trui (zelfde vorm als de tekening op de site, maar grijs en achterkant)
# trui plat neergelegd, achterkant: mouwen schuin naar beneden, smaller naar de manchet
L=[(470,128),(320,168),(250,200),(195,310),(130,530),(72,760),(58,835),(182,868),(200,805),(270,610),(338,470)]
R=[(W-x,y) for x,y in L]
torso=L+[(340,1150),(860,1150)]+R[::-1]
sh=Image.new("L",(W,H),0);ImageDraw.Draw(sh).polygon([(x+10,y+16) for x,y in torso],fill=110)
im.paste((210,204,195),(0,0),sh.filter(ImageFilter.GaussianBlur(18)))
m=Image.new("L",(W,H),0);ImageDraw.Draw(m).polygon(torso,fill=255)
rng=np.random.default_rng(1);n=rng.normal(0,6,(H,W,1))
tex=Image.fromarray(np.clip(np.array(GR,float)+n,0,255).astype(np.uint8))
im.paste(tex,(0,0),m)
d=ImageDraw.Draw(im)
for side in (1,-1):
    X=lambda x:x if side==1 else W-x
    d.polygon([(X(58),835),(X(182),868),(X(193),828),(X(68),795)],fill=GR2)           # manchet
    d.line([(X(338),470),(X(300),178)],fill=GR2,width=3)                                  # naad mouw
    d.line([(X(338),470),(X(270),610),(X(200),805)],fill=(150,148,145),width=2)          # binnenkant mouw
d.polygon([(340,1095),(860,1095),(860,1150),(340,1150)],fill=GR2)                         # boord onderaan
d.arc((470,75,730,180),0,180,fill=GR2,width=14)                                            # kraag (achterkant)
# opdruk
pw=560; p=pr.resize((pw,int(pw*pr.height/pr.width)),Image.LANCZOS)
im.paste(p,((W-pw)//2,230),p)
# QR (wijst naar de startpagina, zoals de QR op de trui)
q=qrcode.QRCode(border=1,box_size=10);q.add_data("https://fokwijzer.onrender.com");q.make()
qi=q.make_image(fill_color=(28,28,30),back_color=GR).convert("RGB").resize((210,210),Image.NEAREST)
im.paste(qi,((W-210)//2,230+p.height+40))
im.save(sys.argv[2])
