# Haalt de opdruk (logo's) uit de foto van de echte trui (marketing/2026-12-21/trui-echt.jpg) als PNG met transparantie.
import cv2,numpy as np,sys
im=cv2.imread(sys.argv[1]); c=im[820:1460,420:1130].copy()
hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV);g=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY).astype(int)
mb=cv2.medianBlur(g.astype(np.uint8),71).astype(int)
yy=np.arange(c.shape[0])[:,None]
xx=np.arange(c.shape[1])[None,:]
band=(yy>585)&(yy<640)&(xx>140)&(xx<545)
m=((hsv[...,1]>75)|(g<mb-60)|(band&(g<mb-35))).astype(np.uint8)*255
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
n,lab,st,_=cv2.connectedComponentsWithStats(m)
k=np.zeros_like(m)
for i in range(1,n):
    cy=st[i,1]+st[i,3]/2
    cx=st[i,0]+st[i,2]/2
    if st[i,4]>=(15 if (585<cy<640 and 140<cx<545) else 350): k[lab==i]=255
ff=k.copy();h,w=k.shape;mask=np.zeros((h+2,w+2),np.uint8);cv2.floodFill(ff,mask,(0,0),255)
k=k|cv2.bitwise_not(ff)
k=cv2.GaussianBlur(cv2.dilate(k,np.ones((3,3),np.uint8)),(5,5),0)
rgba=cv2.cvtColor(c,cv2.COLOR_BGR2BGRA);rgba[...,3]=k
cv2.imwrite(sys.argv[2],rgba)
