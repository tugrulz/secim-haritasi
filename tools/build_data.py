"""Fetch Turkish Wikipedia election pages (MediaWiki API, cached in tools/raw/),
parse the per-province tables, normalise names to the 81 plate codes, validate,
and write ../data/results.json (+ ../data/validation.json).
Nothing is hand-typed: every number comes from the cached Wikipedia HTML.
Elections that fail validation are left out and reported."""
import json, re, os, time, unicodedata, datetime
from bs4 import BeautifulSoup
from wp import fetch
import sub as SUBP

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
PROV = json.load(open(os.path.join(ROOT, 'data', 'provinces.json'), encoding='utf8'))


def norm(s):
    s = s.replace('İ', 'i').replace('I', 'ı')
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'[^a-zı]', '', s).replace('ı', 'i')


NAME2CODE = {norm(p['name']): p['code'] for p in PROV}
for a, b in {'afyon': 'afyonkarahisar', 'icel': 'mersin', 'urfa': 'sanliurfa',
             'kmaras': 'kahramanmaras', 'maras': 'kahramanmaras'}.items():
    NAME2CODE[a] = NAME2CODE[b]

PARTY_KEYS = {'AK Parti': 'AKP', 'AKP': 'AKP', 'CHP': 'CHP', 'MHP': 'MHP', 'HDP': 'HDP', 'YSP': 'HDP',
              'İYİ': 'IYI', 'DYP': 'DYP', 'GP': 'GP', 'DP': 'DP', 'Bağımsız': 'IND',
              'Diğer': 'OTHER', 'Diğerleri': 'OTHER',
              'Recep Tayyip Erdoğan': 'ERD', 'Ekmeleddin İhsanoğlu': 'IHS', 'Selahattin Demirtaş': 'DEM'}

# (id, type, tr.wikipedia page, table layout)
ELECTIONS = [
    ('2002', 'parl', '2002 Türkiye genel seçimleri', 'A'),
    ('2007', 'parl', '2007 Türkiye genel seçimleri', 'A'),
    ('2011', 'parl', '2011 Türkiye genel seçimleri', 'A'),
    ('2015-06', 'parl', 'Haziran 2015 Türkiye genel seçimleri', 'A'),
    ('2015-11', 'parl', 'Kasım 2015 Türkiye genel seçimleri', 'B'),
    ('2018', 'parl', '2018 Türkiye genel seçimleri', 'B'),
    ('2023', 'parl', '2023 Türkiye genel seçimleri', 'B'),
    ('2014-P', 'pres', '2014 Türkiye cumhurbaşkanlığı seçimi', 'P'),
]


def num(t):
    return float(t.replace('.', '').replace(',', '.').replace('\xa0', '').strip() or 0)


def find_table(soup):
    for tb in soup.select('table'):
        rows = tb.select('tr')
        if len(rows) < 80:
            continue
        h = [c.get_text(' ', strip=True) for c in rows[0].select('th,td')]
        if re.search(r'(İl|Seçim (çevresi|bölgesi))$', h[0]) and any('Toplam' in x or 'Geçerli' in x for x in h):
            return rows
    raise RuntimeError('province table not found')


def cols(layout, c, n):
    """-> (valid_total, votes[], pct[]) for a row; layouts differ between pages."""
    if layout == 'A':
        assert len(c) == 3 + 3 * n, len(c)
        return num(c[-1]), [num(c[2 + 3 * i]) for i in range(n)], [num(c[3 + 3 * i]) for i in range(n)]
    if layout == 'B':
        assert len(c) == 3 + 3 * n, len(c)
        return num(c[2]), [num(c[3 + 3 * i]) for i in range(n)], [num(c[4 + 3 * i]) for i in range(n)]
    assert len(c) == 2 + 2 * n, len(c)
    return num(c[-1]), [num(c[1 + 2 * i]) for i in range(n)], [num(c[2 + 2 * i]) for i in range(n)]


def parse(eid, page, layout):
    soup = BeautifulSoup(fetch('tr', page)['parse']['text'], 'html.parser')
    rows = find_table(soup)
    hdr = [c.get_text(' ', strip=True) for c in rows[0].select('th,td')]
    if layout in 'AB':
        n = (len(hdr) - 3) // 3
        labels = [hdr[(2 if layout == 'A' else 3) + 3 * i] for i in range(n)]
    else:
        n = (len(hdr) - 2) // 2
        labels = [hdr[1 + 2 * i] for i in range(n)]
    keys = [PARTY_KEYS[l] for l in labels]
    derive_other = 'OTHER' not in keys and layout == 'B'
    if derive_other:
        keys.append('OTHER')
    prov = {}
    nat = None
    for r in rows[1:]:
        c = [x.get_text(' ', strip=True) for x in r.select('th,td')]
        name = c[0]
        if '(toplam)' in name:
            continue
        if layout == 'P' and (name == 'Toplam' or re.match(r'(Gümrük|Yurt)', name)):
            continue
        if norm(name).startswith('turkiyetoplam') or (layout != 'P' and name == 'Toplam'):
            nat = c
            continue
        base = re.sub(r'\s*\((I|II|III)\)$', '', name)
        if norm(base) not in NAME2CODE:
            raise RuntimeError(f'{eid}: unknown province {name!r}')
        code = NAME2CODE[norm(base)]
        tot, vals, pc = cols(layout, c, n)
        if derive_other:  # page has no "others" column: derive it as valid votes minus listed parties
            vals, pc = vals + [tot - sum(vals)], pc + [100 - sum(pc)]
        split = base != name or code in prov
        p = prov.setdefault(code, {'valid': 0, 'v': {k: 0 for k in keys}, 'pagepct': dict(zip(keys, pc))})
        if split:
            p['pagepct'] = None  # shares of split districts are recomputed, not compared
        p['valid'] += tot
        for k, v in zip(keys, vals):
            p['v'][k] += v
    ntot, nv, npc = cols(layout, nat, n)
    if derive_other:
        nv, npc = nv + [ntot - sum(nv)], npc + [100 - sum(npc)]
    return keys, prov, {'valid': ntot, 'v': dict(zip(keys, nv)), 'pct': dict(zip(keys, npc))}


def validate(keys, prov, nat):
    issues = []
    if set(prov) != set(range(1, 82)):
        issues.append(f'{len(prov)} provinces (need 81)')
    worst_row = worst_pct = 0
    for p in prov.values():
        worst_row = max(worst_row, abs(sum(p['v'].values()) - p['valid']) / p['valid'] * 100)
        if p['pagepct']:
            worst_pct = max(worst_pct, max(abs(p['v'][k] / p['valid'] * 100 - p['pagepct'][k]) for k in keys))
    if worst_row > 0.05:
        issues.append(f'province party sum differs from valid total by up to {worst_row:.3f}%')
    neg = sorted(c for c, p in prov.items() if min(p['v'].values()) < 0)
    if neg:
        issues.append(f'source table inconsistent: listed party votes exceed the stated valid-vote total in {len(neg)} provinces')
    tv = sum(p['valid'] for p in prov.values())
    worst_nat = 0
    per = {}
    for k in keys:
        d = sum(p['v'][k] for p in prov.values()) / tv * 100 - nat['pct'][k]
        per[k] = round(d, 2)
        worst_nat = max(worst_nat, abs(d))
    if worst_nat > 1.0:
        issues.append(f'national share from provinces differs from page total by {worst_nat:.2f} pp')
    return issues, dict(provinces=len(prov), max_row_sum_gap_pct=round(worst_row, 4),
                        max_page_pct_gap_pp=round(worst_pct, 2), max_national_gap_pp=round(worst_nat, 2),
                        per_party_gap_pp=per, prov_valid_total=int(tv), national_valid_total=int(nat['valid']))


# Province sub-pages ("Adana'da 2007 Türkiye genel seçimleri") carry full per-party tables incl. customs votes.
SUB_SUFFIX = {'2002': '2002 Türkiye genel seçimleri', '2007': '2007 Türkiye genel seçimleri',
              '2015-11': 'Kasım 2015 Türkiye genel seçimleri'}
SUB_RULES = [  # (regex on "abbr + full name", key)
    (r'(?i)\(bağımsız\)|^(BĞMSZ|bağımsız\(lar\)|diğer bağımsızlar|bağımsız aday)', 'IND'),
    (r'Adalet ve Kalkınma', 'AKP'), (r'Cumhuriyet Halk', 'CHP'), (r'Milliyetçi Hareket', 'MHP'),
    (r'Halkların Demokratik', 'HDP'), (r'Doğru Yol', 'DYP'), (r'Genç Parti', 'GP'),
    (r'Demokratik Halk Partisi', 'DEHAP'), (r'Anavatan', 'ANAP'), (r'Saadet', 'SP'),
    (r'Demokrat Parti', 'DP'), (r'İYİ Parti', 'IYI')]
RAW_KEY = lambda full: next((k for rx, k in SUB_RULES if re.search(rx, full)), 'OTHER')
MIN_SHARE = 2.0  # parties below this national share (except independents) are folded into "Diğer"


RESIDUALS = {}


def parse_sub_election(eid):
    suffix = SUB_SUFFIX[eid]
    titles = SUBP.existing(SUBP.titles_for(PROV, suffix), suffix)
    missing = [PROV[int(c) - 1]['name'] for c, t in titles.items() if not t]
    if missing:
        raise RuntimeError(f'{eid}: sub-pages missing for {missing}')
    raw = {}
    for c, t in titles.items():
        time.sleep(0.6)
        raw[int(c)] = SUBP.parse_sub(t)
    nat_votes = {}
    for rows, tot in raw.values():
        for name, full, v in rows:
            k = RAW_KEY(name + ' ' + full)
            nat_votes[k] = nat_votes.get(k, 0) + v
    ntot = sum(nat_votes.values())
    keep = [k for k, v in nat_votes.items() if k != 'OTHER' and (k == 'IND' or v / ntot * 100 >= MIN_SHARE)]
    keys = sorted(keep, key=lambda k: -nat_votes[k]) + ['OTHER']
    prov = {}
    rowgap = 0
    for c, (rows, tot) in raw.items():
        v = {k: 0 for k in keys}
        for name, full, x in rows:
            k = RAW_KEY(name + ' ' + full)
            v[k if k in keep else 'OTHER'] += x
        gap = (tot - sum(v.values())) / tot * 100
        if gap > 0:   # rows listed on the page do not add up to its own total: remainder is shown as "Diğer"
            v['OTHER'] += tot - sum(v.values())
            if gap > 0.05: RESIDUALS.setdefault(eid, {})[PROV[c - 1]['name']] = round(gap, 2)
        else:         # stated total smaller than the listed rows (page typo): trust the rows
            tot = sum(v.values())
        rowgap = max(rowgap, abs(gap))
        prov[c] = {'valid': tot, 'v': v, 'pagepct': None}
    return keys, prov, rowgap


def validate_sub(keys, prov, rowgap, ref_keys, ref_prov, ref_nat):
    issues = []
    if set(prov) != set(range(1, 82)): issues.append(f'{len(prov)} provinces (need 81)')
    if rowgap > 5: issues.append(f'row sum differs from stated total by {rowgap:.3f}%')
    tv = sum(p['valid'] for p in prov.values())
    fold = lambda k: k if k in ref_keys else 'OTHER'
    worst_nat = 0; per = {}
    for rk in ref_keys:
        mine = sum(p['v'][k] for p in prov.values() for k in keys if fold(k) == rk) / tv * 100
        per[rk] = round(mine - ref_nat['pct'][rk], 2); worst_nat = max(worst_nat, abs(per[rk]))
    if worst_nat > 1.0: issues.append(f'national share differs from page total row by {worst_nat:.2f} pp')
    worst_prov = 0
    for c, p in prov.items():
        rp = ref_prov[c]['pagepct']
        if rp:
            for rk in ref_keys:
                if rk == 'OTHER': continue
                mine = sum(p['v'][k] for k in keys if fold(k) == rk) / p['valid'] * 100
                worst_prov = max(worst_prov, abs(mine - rp[rk]))
    if worst_prov > 0.5: issues.append(f'province shares differ from the main page table by {worst_prov:.2f} pp')
    return issues, dict(provinces=len(prov), max_row_sum_gap_pct=round(rowgap, 4), max_page_pct_gap_pp=round(worst_prov, 2),
                        max_national_gap_pp=round(worst_nat, 2), per_party_gap_pp=per, prov_valid_total=int(tv),
                        national_valid_total=int(ref_nat['valid']), source='province sub-pages')


def main():
    out = {'generated': datetime.date.today().isoformat(), 'elections': [], 'excluded': {}}
    report = {}
    for eid, kind, page, layout in ELECTIONS:
        try:
            time.sleep(1)
            keys, prov, nat = parse(eid, page, layout)
            if eid in SUB_SUFFIX:  # richer per-party data from province sub-pages; main table is the cross-check
                rkeys, rprov, rnat = keys, prov, nat
                keys, prov, rowgap = parse_sub_election(eid)
                issues, info = validate_sub(keys, prov, rowgap, rkeys, rprov, rnat)
                info['unlisted_remainder_pct_by_province'] = RESIDUALS.get(eid, {})
                nat = {'valid': sum(p['valid'] for p in prov.values()), 'v': {k: sum(p['v'][k] for p in prov.values()) for k in keys}}
                nat['pct'] = {k: nat['v'][k] / nat['valid'] * 100 for k in keys}
            else:
                issues, info = validate(keys, prov, nat)
        except Exception as e:  # noqa
            issues, info = [f'parse error: {e}'], {}
        report[eid] = {'ok': not issues, 'issues': issues, **info}
        print(eid, 'OK' if not issues else 'FAIL', json.dumps(info, ensure_ascii=False), issues)
        if issues:
            out['excluded'][eid] = issues
            continue
        P = {}
        for code in sorted(prov):
            p = prov[code]
            sh = {k: round(p['v'][k] / p['valid'] * 100, 2) for k in keys}
            ranked = sorted(((k, v) for k, v in sh.items() if k != 'OTHER'), key=lambda kv: -kv[1])
            win, margin = ranked[0][0], ranked[0][1] - ranked[1][1]
            if sh.get('OTHER', 0) > ranked[0][1]:  # unresolved "others" block ahead of every named party
                win, margin = 'OTHER', sh['OTHER'] - ranked[0][1]
            P[str(code)] = {'valid': int(p['valid']), 'votes': {k: int(p['v'][k]) for k in keys},
                            'share': sh, 'winner': win, 'margin': round(margin, 2)}
        out['elections'].append({
            'id': eid, 'type': kind, 'source': 'https://tr.wikipedia.org/wiki/' + page.replace(' ', '_'),
            'parties': keys,
            'national': {'valid': int(nat['valid']), 'votes': {k: int(v) for k, v in nat['v'].items()}, 'share': nat['pct']},
            'provinces': P})
    json.dump(out, open(os.path.join(ROOT, 'data', 'results.json'), 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    json.dump(report, open(os.path.join(ROOT, 'data', 'validation.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('written', len(out['elections']), 'elections')


if __name__ == '__main__':
    main()
