# TEMPORARY (step 1.6). Deleted before go-live.
import re,html,subprocess,ssl,urllib.request,tempfile,concurrent.futures as cf
UA={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36","Accept":"text/html,*/*;q=0.8","Accept-Language":"en-IN,en;q=0.8"}
def issuer_pem(host):
    p=subprocess.run(["openssl","s_client","-connect",host+":443","-servername",host],input="",capture_output=True,text=True,timeout=20).stdout
    c=re.search(r"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----",p,re.S)
    if not c: return None,'no cert'
    aia=subprocess.run(["openssl","x509","-noout","-text"],input=c.group(0),capture_output=True,text=True).stdout
    u=re.search(r"CA Issuers - URI:(\S+)",aia)
    if not u: return None,'no aia'
    b=urllib.request.urlopen(u.group(1),timeout=20).read()
    f="PEM" if b.startswith(b"-----") else "DER"
    return subprocess.run(["openssl","x509","-inform",f,"-outform","PEM"],input=b,capture_output=True).stdout.decode(),u.group(1)
def get(u):
    ctx=ssl.create_default_context(); note=''
    try: r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25,context=ctx); return r.read().decode('utf8','replace'),note
    except urllib.error.URLError as e:
        if 'CERTIFICATE' not in str(e): raise
    pem,note=issuer_pem(u.split('/')[2])
    if hasattr(ssl,'VERIFY_X509_PARTIAL_CHAIN'): ctx.verify_flags&=~ssl.VERIFY_X509_PARTIAL_CHAIN
    ctx.load_verify_locations(cadata=pem)
    return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25,context=ctx).read().decode('utf8','replace'),note
def text(t):
    links=re.findall(r'<a[^>]*href="([^"]+)"[^>]*>(.*?)</a>',t,re.S)
    t=re.sub(r'<(script|style)\b.*?</\1>','',t,flags=re.S); return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))),links
def job(u):
    try:
        t,n=get(u); x,l=text(t); return u,'OK '+n,x,l
    except Exception as e: return u,'NO '+type(e).__name__+' '+str(e)[:110],'',[]
with cf.ThreadPoolExecutor(12) as p:
    for u,s,x,l in p.map(job,open('scripts/probe_tmp.txt').read().split()):
        print('PROBE ##',s,len(x),u)
        if 'dea.gov' in u: 
            print('PROBE TEXT',x[:3500]); print('PROBE LINKS',[(a,re.sub(r'<[^>]+>|\s+',' ',b).strip()[:90]) for a,b in l if 'nterest' in b or 'pdf' in a.lower()][:25])
        for m in list(re.finditer(r'8\.\d+ ?%|Public Provident|Sukanya',x))[:5]: print('PROBE   |',x[max(0,m.start()-90):m.start()+110])
