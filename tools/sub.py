"""Province sub-pages on tr.wikipedia ("Adana'da 2007 Türkiye genel seçimleri") with full per-party tables."""
import json, os, re, time
import requests
from bs4 import BeautifulSoup
from wp import fetch, H, RAW

def titles_for(prov, suffix):
    out = {}
    for p in prov:
        out[p['code']] = [f"{p['name']}'{s} {suffix}" for s in ('da', 'de', 'ta', 'te')]
    return out

def existing(cands, suffix):
    fn = os.path.join(RAW, f"exist_{re.sub(r'[^A-Za-z0-9]', '_', suffix)}.json")
    if os.path.exists(fn):
        return json.load(open(fn, encoding='utf8'))
    allt = [t for v in cands.values() for t in v]
    found = {}
    for i in range(0, len(allt), 40):
        for attempt in range(6):
            r = requests.get('https://tr.wikipedia.org/w/api.php', params=dict(action='query', titles='|'.join(allt[i:i + 40]), redirects=1, format='json', formatversion=2), headers=H, timeout=60)
            if r.status_code == 200: break
            time.sleep(8 * (attempt + 1))
        r.raise_for_status()
        q = r.json()['query']
        redir = {x['from']: x['to'] for x in q.get('redirects', [])}
        for pg in q['pages']:
            if not pg.get('missing'): found[pg['title']] = True
        for f, t in redir.items():
            if t in found: found[f] = True
        time.sleep(1)
    out = {str(c): next((t for t in ts if t in found), None) for c, ts in cands.items()}
    json.dump(out, open(fn, 'w', encoding='utf8'), ensure_ascii=False)
    return out

NUM = re.compile(r'^\d{1,3}([.,]\d{3})+$|^\d+$')  # tolerates a source typo like '17,699'
def _tables(soup):
    for tb in soup.select('table'):
        if tb.find('table'): continue  # skip wrappers: use the innermost table only
        rows = tb.select('tr')
        hi = next((i for i, r in enumerate(rows) if 'Parti' in [x.get_text(' ', strip=True) for x in r.select('th,td')]
                   and any(x.get_text(' ', strip=True).startswith(('Toplam', 'Çevre')) for x in r.select('th,td'))), None)
        if hi is None: continue
        hdr = ' '.join(x.get_text(' ', strip=True) for x in rows[hi].select('th,td'))
        col = 2 if 'Çevre oyu' in hdr else 0   # index of the "Toplam" number among numeric cells
        res = []; total = None
        for r in rows[hi + 1:]:
            c = [x.get_text(' ', strip=True) for x in r.select('th,td')]
            if not c: continue
            nums = [x for x in c if NUM.match(x)]
            if c[0] == 'Toplam' and len(nums) > col:
                total = float(nums[col].replace('.', '').replace(',', '')); break
            if len(nums) <= col: continue
            name = next((x for x in c if x and not NUM.match(x)), '')
            full = ' '.join([x for x in c if x and not NUM.match(x) and not x.startswith('%')][:2])
            res.append((name, full, float(nums[col].replace('.', '').replace(',', ''))))
        yield res, total, hdr

def parse_sub(title):
    soup = BeautifulSoup(fetch('tr', title)['parse']['text'], 'html.parser')
    ok = [(r, t) for r, t, h in _tables(soup) if r and t and abs(sum(x[2] for x in r) - t) / t < 0.05]
    if not ok:
        raise RuntimeError('no result table in ' + title)
    first = next(((r, t) for r, t, h in _tables(soup) if r and t), None)
    if first is ok[0] or first is None or ok[0] == first:
        return ok[0]
    # the province-level table is unusable (e.g. Izmir 2007: no totals): sum the district tables instead
    rows = [x for r, t in ok for x in r]; return rows, sum(t for r, t in ok)
