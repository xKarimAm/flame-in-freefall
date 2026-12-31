#!/bin/bash
# run.sh <model> [look]   build one model; without "look" also bake, export and copy it into assets/
cd /e/caches/firebreak3d; S=E:/flame-in-freefall/prototypes/falling-flame-v2
./blender/blender-5.3.1-windows-x64/blender.exe -b --python-exit-code 1 -P $S/blender/$1.py -- ${2:-bake} 2>&1 | grep -E "^(GROUP|BAKED|EXPORTED|Traceback|  File|[A-Za-z]*Error)|Error:"
[ "$2" = look ] && exit; python - $1 <<'P'
import sys, glob, os, shutil, json; from PIL import Image
o='E:/caches/firebreak3d/out/'; a='E:/flame-in-freefall/prototypes/falling-flame-v2/assets/'; t=os.path.getmtime(o+sys.argv[1]+'.glb')
shutil.copy(o+sys.argv[1]+'.glb', a)
for f in glob.glob(o+'lm_*.png')+glob.glob(o+'probe_*.hdr'):
    if t-900 < os.path.getmtime(f) <= t+5:
        n=os.path.basename(f)
        if n.endswith('.hdr'): shutil.copy(f,a)
        else: Image.open(f).convert('RGB').save(a+n[:-3]+'webp',quality=90,method=6)
json.dump({os.path.basename(f)[6:-5]: json.load(open(f)) for f in glob.glob(o+'scale_*.json')}, open(a+'scales.json','w'))
P
