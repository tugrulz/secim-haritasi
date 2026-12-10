# Seçim Haritası / Election Map

A static, bilingual (TR first, EN toggle) map of Turkish general election results by province (81 plate codes), with a year slider, play button, winner / vote-share / swing modes, a national summary bar and a province search. No build step: d3@7.9.0 and topojson-client@3.1.0 from jsDelivr.

Strictly descriptive and non-partisan. Party colours are conventional and neutral; every party also has a pattern, so colour is never the only cue.

## Method
`tools/build_data.py` (with `tools/wp.py`) fetches the Turkish Wikipedia election articles through the MediaWiki API (`action=parse`, HTML), caches them in `tools/raw/` (git-ignored), parses the per-province tables, normalises province names to the 81 plate codes (split districts such as İstanbul I/II/III are summed), validates, and writes `data/results.json` and `data/validation.json`. No number is typed by hand. Shares are recomputed from votes (party votes / valid votes).

```
pip install requests beautifulsoup4
python tools/build_data.py
python -m http.server 8792
```

English Wikipedia pages only carry seat tables per district, so the Turkish pages were used.

## Validation (per election)
Checks: 81 provinces; party votes sum to each province's valid total; recomputed shares match the page's own % columns; national shares computed from the provinces are within 1 point of the "Türkiye toplamı" row quoted on the same page. All values below are maxima over provinces / parties.

| Election | Result | Provinces | Row-sum gap (%) | Page % gap (pp) | National gap (pp) |
|---|---|---|---|---|---|
| 2002 | pass | 81 | 0 | 0.00 | 0.01 |
| 2007 | pass | 81 | 0 | 0.07 | 0.00 |
| 2011 | pass | 81 | 0 | 0.01 | 0.00 |
| June 2015 | pass | 81 | 0 | 0.01 | 0.00 |
| **November 2015** | **FAIL, left out** | 81 | n/a | 3.16 | 1.31 |
| 2018 | pass | 81 | 0 | 0.20 | 0.00 |
| 2023 | pass | 81 | 0 | 0.01 | 0.00 |
| 2014 presidential | pass | 81 | 0 | 0.01 | 0.01 |

November 2015: the source table has no "others" column and its valid-vote column is inconsistent with the party votes (listed party votes exceed the stated valid total in 27 provinces; the page's % columns use a different denominator). Shipping it would have meant guessing, so it is excluded and the site says so.

## Known gaps
- November 2015 excluded (above).
- Presidential 2018 and 2023: no per-province tables on the source pages found; not included. Only the 2014 presidential election is (candidate-based).
- Province turnout is not in the source tables, so it is not shown.
- 2002 and 2007: independents and small parties are one "Diğer" block. Where it out-polled every named party the map shows "Diğer" (17 provinces in 2002, 6 in 2007); it is not split. The HDP lineage is only separable from 2015 (2011: "Bağımsızlar").
- Province counts of the national total are the page's totals row and match the sum of provinces.

## Credits and licences
- Code: MIT.
- Data (`data/results.json`, derived from Wikipedia, which compiles YSK results): CC BY-SA 4.0.
- Boundaries (`data/provinces.topo.json`, `provinces.json`): copied from the sibling `earthquake` project: geoBoundaries gbOpen TUR ADM1 (OpenStreetMap), CC BY-SA 2.0 / ODbL.

Made with Claude. https://tugrulcan.com/
