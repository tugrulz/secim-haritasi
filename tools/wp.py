import requests, json, os, hashlib, time
H={'User-Agent':'secim-haritasi-build/1.0 (static portfolio project; MediaWiki API)'}
RAW=os.path.join(os.path.dirname(__file__),'raw')
def fetch(lang,title,prop="text"):
    os.makedirs(RAW,exist_ok=True)
    fn=os.path.join(RAW,f"{lang}_{prop}_{hashlib.md5(title.encode()).hexdigest()[:8]}_{title.replace(' ','_').replace('/','_')[:50]}.json")
    if os.path.exists(fn): return json.load(open(fn,encoding='utf8'))
    for i in range(6):
        r=requests.get(f"https://{lang}.wikipedia.org/w/api.php",params=dict(action="parse",page=title,prop=prop,format="json",formatversion=2,redirects=1),headers=H,timeout=60)
        if r.status_code==200: break
        time.sleep(8*(i+1))
    r.raise_for_status(); d=r.json()
    if 'error' in d: raise RuntimeError(title+': '+d['error']['info'])
    json.dump(d,open(fn,'w',encoding='utf8'),ensure_ascii=False)
    return d
