#!/bin/bash
# sheet.sh <name> <t,t,...> [w h]   screenshots at section positions, joined into one picture
bash mkshot.sh; S=E:/caches/firebreak3d/shots; node shoot.mjs ${3:-1440} ${4:-900} $S/$1 $2 | cut -c1-${ERR:-700}
python - $1 $2 ${3:-1440} ${4:-900} <<'P'
import sys; from PIL import Image
n,ts,w,h=sys.argv[1],sys.argv[2].split(','),int(sys.argv[3]),int(sys.argv[4]); c=2 if w>h else 5; W=1600//c; H=W*h//w; r=-(-len(ts)//c); o=Image.new('RGB',(1600,H*r))
for i,k in enumerate(ts): o.paste(Image.open(f'E:/caches/firebreak3d/shots/{n}-{k}.jpg').resize((W,H)),(W*(i%c),H*(i//c)))
o.save(f'E:/caches/firebreak3d/shots/sheet-{n}.jpg',quality=85)
P
