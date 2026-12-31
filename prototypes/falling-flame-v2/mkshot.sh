python - <<'P'
s=open('index.html',encoding='utf8').read(); i=s.index('<head>')+6
open('shot.html','w',encoding='utf8',newline='\n').write(s[:i]+"<script>window.__err=[];addEventListener('error',e=>__err.push(String(e.message||e.target?.src)),true);addEventListener('unhandledrejection',e=>__err.push('rej '+e.reason));for(const k of['error','warn']){const o=console[k];console[k]=(...a)=>{__err.push(k+': '+a.map(String).join(' ').slice(0,900));o(...a)}}</script>"+s[i:])
P
