import sys,glob
from PIL import Image
p,cols,w,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
f=sorted(glob.glob(f'/root/rc2/shots/{p}-*.png')); a,b=(int(sys.argv[5]),int(sys.argv[6])) if len(sys.argv)>5 else (0,999); f=f[a:b]
im=[Image.open(i).convert('RGB') for i in f]; h=int(im[0].height*w/im[0].width); W=Image.new('RGB',(cols*w,-(-len(im)//cols)*h))
for i,m in enumerate(im): W.paste(m.resize((w,h),Image.LANCZOS),(i%cols*w,i//cols*h))
W.save(f'/root/rc2/shots/{out}.png'); print(len(f))
