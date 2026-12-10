# Seçim Haritası / Election Map

A static, bilingual (TR first, EN toggle) map of Turkish general election results by province (81 plate codes), with a year slider, play button, winner / vote-share / swing modes, a national summary bar and a province search. No build step: d3@7.9.0 and topojson-client@3.1.0 from jsDelivr.

Strictly descriptive and non-partisan. Party colours are conventional and neutral; every party also has a pattern, so colour is never the only cue.

## Method
`tools/build_data.py` (with `tools/wp.py`, `tools/sub.py`) fetches Turkish Wikipedia through the MediaWiki API (`action=parse`, HTML), caches pages in `tools/raw/` (git-ignored), parses the tables, normalises province names to the 81 plate codes (split districts such as İstanbul I/II/III are summed), validates, and writes `data/results.json` and `data/validation.json`. No number is typed by hand; shares are recomputed from votes.

Two source levels:
1. The main article's per-province table ("2011 Türkiye genel seçimleri" etc.): used directly for 2011, June 2015, 2018, 2023 and the 2014 presidential election, and as the cross-check for the rest.
2. The 81 province sub-pages ("Adana'da 2007 Türkiye genel seçimleri") carry the full per-party tables, so 2002, 2007 and November 2015 are built from them: parties at or above 2% nationally get their own category (2002: AKP, CHP, DYP, MHP, GP, DEHAP, ANAP, SP), independents are always separate, the rest is "Diğer". Sub-page customs-gate votes are included.

```
pip install requests beautifulsoup4
python tools/build_data.py     # ~10 min the first time (rate-limited fetches), then cached
python -m http.server 8792
```

English Wikipedia pages only carry seat tables per district, so Turkish pages were used.

## Validation (per election)
Checks: 81 provinces; party votes add up to each province's total; shares match the page's own % columns (max gap below); national shares computed from the provinces are within 1 point of the "Türkiye toplamı" row on the main page. Maxima over provinces and parties.

| Election | Result | Source | Page % gap (pp) | National gap (pp) |
|---|---|---|---|---|
| 2002 | pass | sub-pages | 0.00 | 0.01 |
| 2007 | pass | sub-pages | 0.49 | 0.10 |
| 2011 | pass | main table | 0.01 | 0.00 |
| June 2015 | pass | main table | 0.01 | 0.00 |
| November 2015 | pass (now included) | sub-pages | 0.31 | 0.00 |
| 2018 | pass | main table | 0.20 | 0.00 |
| 2023 | pass | main table | 0.01 | 0.00 |
| 2014 presidential | pass | main table | 0.01 | 0.01 |

November 2015: the main article table failed (its valid-vote column excludes customs-gate votes while party votes include them), so it was rebuilt from the province sub-pages, which pass.

## Known gaps
- Presidential 2018 and 2023: no per-province tables found; not included. Only 2014 is.
- Province turnout is not in the main tables, so it is not shown.
- 2007 sub-pages: in five provinces the listed rows fall short of the page's own total (Bitlis 3.63%, Van 1.11%, Kırıkkale 0.85%, Denizli 0.09%, Şırnak 0.07%); the unlisted remainder is placed in "Diğer", not guessed. İzmir 2007 is the sum of its two district tables (province table has no totals). İstanbul November 2015: a source typo ("17,699") is parsed as 17699 and the page's total is replaced by the row sum.
- "Bağımsızlar" is the sum of all independents. The 2007 source page states that DTP ran an independent bloc, "Bin Umut Adayları", which won 22 seats; the table does not separate those candidates, and the site notes this. DEHAP (2002) and independents (2007, 2011) are not merged into an HDP series.
- Provinces where "Diğer" still leads: none in any election (2002 and 2007 previously had 17 and 6 under the coarser grouping).

## Credits and licences
- Code: MIT.
- Data (`data/results.json`, derived from Wikipedia, which compiles YSK results): CC BY-SA 4.0.
- Boundaries (`data/provinces.topo.json`, `provinces.json`): copied from the sibling `earthquake` project: geoBoundaries gbOpen TUR ADM1 (OpenStreetMap), CC BY-SA 2.0 / ODbL.

Made with Claude. https://tugrulcan.com/
