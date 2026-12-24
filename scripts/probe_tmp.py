# TEMPORARY: which addresses open from GitHub's computers? Deleted before go-live.
import re,glob,html,concurrent.futures as cf,urllib.request,ssl,sys
UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36","Accept":"text/html,application/xhtml+xml,*/*;q=0.8","Accept-Language":"en-IN,en;q=0.8"}
urls=set()
for f in glob.glob('**/*.html',recursive=True):
    if f.startswith(('templates','partials','_','stop-the','og-')): continue
    t=re.sub(r'<!--.*?-->','',open(f,encoding='utf8').read(),flags=re.S)
    urls|={html.unescape(u) for u in re.findall(r'<a[^>]*href="(https?://[^"]+)"',t) if 'purevesting.com' not in u}
urls|=set(open('scripts/probe_tmp.txt').read().split())
def go(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25) as r:
            b=r.read(3000000); return u,r.status,len(b)
    except Exception as e: return u,getattr(e,'code',type(e).__name__+':'+str(e)[:60]),0
with cf.ThreadPoolExecutor(16) as p:
    for r in sorted(p.map(go,sorted(urls)),key=lambda r:(str(r[1]),r[0])): print('PROBE',r[1],r[2],r[0])
