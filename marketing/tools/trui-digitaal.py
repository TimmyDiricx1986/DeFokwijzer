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
body=[(330,150),(470,115),(730,115),(870,150),(1080,280),(1150,830),(1040,860),(950,470),(950,1180),(250,1180),(250,470),(160,860),(50,830),(120,280)]
sh=Image.new("L",(W,H),0);ImageDraw.Draw(sh).polygon([(x+12,y+18) for x,y in body],fill=110)
im.paste((210,204,195),(0,0),sh.filter(ImageFilter.GaussianBlur(18)))
m=Image.new("L",(W,H),0);ImageDraw.Draw(m).polygon(body,fill=255)
rng=np.random.default_rng(1);n=rng.normal(0,6,(H,W,1))
tex=Image.fromarray(np.clip(np.array(GR,float)+n,0,255).astype(np.uint8))
im.paste(tex,(0,0),m)
d=ImageDraw.Draw(im)
d.polygon([(250,1120),(950,1120),(950,1180),(250,1180)],fill=GR2)          # boord onderaan
d.polygon([(50,830),(160,860),(178,790),(70,760)],fill=GR2); d.polygon([(1150,830),(1040,860),(1022,790),(1130,760)],fill=GR2)  # manchetten
d.arc((470,70,730,170),0,180,fill=GR2,width=14)                              # kraag (achterkant)
d.line((250,470,250,1120),fill=GR2,width=3); d.line((950,470,950,1120),fill=GR2,width=3)
# opdruk
pw=560; p=pr.resize((pw,int(pw*pr.height/pr.width)),Image.LANCZOS)
im.paste(p,((W-pw)//2,230),p)
# QR (wijst naar de startpagina, zoals de QR op de trui)
q=qrcode.QRCode(border=1,box_size=10);q.add_data("https://fokwijzer.onrender.com");q.make()
qi=q.make_image(fill_color=(28,28,30),back_color=GR).convert("RGB").resize((210,210),Image.NEAREST)
im.paste(qi,((W-210)//2,230+p.height+40))
im.save(sys.argv[2])
