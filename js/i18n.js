// UI strings (Turkish first, English toggle) and party metadata.
// Colours are conventional / neutral; every party also has a pattern so colour is never the only cue.
const I18N = {
  tr: {
    title: 'Seçim Haritası', subtitle: 'Türkiye genel seçimleri, il il', skip: 'Haritaya geç',
    controls: 'Kontroller', modeLabel: 'Harita türü', modeWinner: 'Kazanan', modeShare: 'Oy oranı', modeSwing: 'Değişim',
    play: 'Oynat', pause: 'Durdur', electionSlider: 'Seçim', party: 'Parti', swingFrom: 'Karşılaştırılan seçim',
    search: 'İl ara', searchPh: 'örn. Van', national: 'Ülke geneli', province: 'İl sonucu',
    pickProv: 'Haritadan bir il seçin ya da il arayın.', notesH: 'Notlar ve sınırlar',
    helpWinner: 'Renk: ilde en çok oy alan parti; koyuluk: ilk iki parti arasındaki fark. Desen: parti.',
    helpShare: 'Seçilen partinin il bazında oy oranı. Ölçek tüm seçimlerde aynıdır.',
    helpSwing: 'Seçilen partinin oy oranındaki değişim (puan): yeni seçim eksi karşılaştırılan seçim.',
    winnerTitle: (e) => `${e} — kazanan parti`, shareTitle: (e, p) => `${e} — ${p} oy oranı`,
    swingTitle: (a, b, p) => `${p}: ${a} → ${b} değişim`,
    margin: 'Fark', pts: 'puan', valid: 'Geçerli oy', votes: 'oy', winner: 'Kazanan', noData: 'Bu seçimde yarışmadı / ayrı verilmedi',
    marginLegend: 'Koyuluk = fark', narrow: 'dar', wide: '30+ puan', noDataLegend: 'Veri yok',
    swingLegend: 'Puan değişimi', change: 'Değişim', prev: 'Önceki', now: 'Şimdi',
    colorNote: 'Parti renkleri geleneksel ve nötr seçimlerdir; bir değer yargısı taşımaz. Her partiye ayrıca bir desen verilmiştir.',
    otherNote: '“Diğer”, ayrıca gösterilmeyen küçük partileri (ülke genelinde %2’nin altındakiler) içerir. Bir ilde bu blok tüm adlandırılmış partilerden fazla oy aldıysa harita “Diğer” gösterir; blok tek bir partiye ayrıştırılamaz.',
    presNote: '2014 cumhurbaşkanlığı seçimi aday bazlıdır (tek tur); aday renkleri destekleyen partilerin geleneksel renklerini izler. 2018 ve 2023 cumhurbaşkanlığı il tabloları kaynak sayfalarda bulunmadığı için dahil edilmedi.',
    hdpNote: 'HDP çizgisi: 2015’te HDP, 2018’de HDP, 2023’te YSP listesi. Önceki seçimlerde ayrı gösterilen DEHAP (2002) ve bağımsız adaylar (2007, 2011) farklı kayıtlardır; aynı seri olarak birleştirilmemiştir.',
    indNote: '“Bağımsızlar”, tüm bağımsız adayların toplamıdır; tek bir aday ya da parti değildir. Kaynak sayfaya (tr.wikipedia, 2007 Türkiye genel seçimleri) göre 2007’de DTP, “Bin Umut Adayları” adlı bir bağımsız aday blokuyla seçime katılmış ve bu blok 22 milletvekilliği kazanmıştır; bu nedenle 2007’deki bağımsız oyların bir bölümü bu blokla ilişkilidir. Tablo adaylarını ayrıştırmaz.',
    excludedNote: (ids) => `Dahil edilmeyen seçim: ${ids}. Kaynak tablo doğrulamayı geçemedi (il tablosundaki listelenen parti oyları, aynı tablodaki geçerli oy toplamını aşıyor). Ayrıntı: README.`,
    turnoutNote: 'İl bazında katılım oranı kaynak tablolarda bulunmadığı için gösterilmiyor. Ülke geneli değerler kaynak tablodaki “Türkiye toplamı” satırıdır ve il toplamlarıyla örtüşür.',
    source: 'Kaynak: Wikipedia (CC BY-SA), YSK sonuçlarından derlenmiştir', geo: 'Sınırlar: geoBoundaries (OpenStreetMap, CC BY-SA 2.0 / ODbL).',
    parl: 'Milletvekili genel seçimi', pres: 'Cumhurbaşkanlığı seçimi', plate: 'plaka',
    swingNeedParl: 'Değişim modu yalnızca milletvekili genel seçimlerini karşılaştırır.',
    other: 'Diğer'
  },
  en: {
    title: 'Election Map', subtitle: 'Turkish general elections, province by province', skip: 'Skip to map',
    controls: 'Controls', modeLabel: 'Map type', modeWinner: 'Winner', modeShare: 'Vote share', modeSwing: 'Swing',
    play: 'Play', pause: 'Pause', electionSlider: 'Election', party: 'Party', swingFrom: 'Compare against',
    search: 'Find province', searchPh: 'e.g. Van', national: 'Nationwide', province: 'Province result',
    pickProv: 'Select a province on the map or search for one.', notesH: 'Notes and limits',
    helpWinner: 'Colour: party with most votes in the province; depth: gap between the top two. Pattern: party.',
    helpShare: 'Vote share of the chosen party by province. The scale is the same in every election.',
    helpSwing: 'Change in the chosen party’s vote share (points): newer election minus the comparison election.',
    winnerTitle: (e) => `${e} — leading party`, shareTitle: (e, p) => `${e} — ${p} vote share`,
    swingTitle: (a, b, p) => `${p}: ${a} → ${b} change`,
    margin: 'Margin', pts: 'pts', valid: 'Valid votes', votes: 'votes', winner: 'Leading', noData: 'Did not contest / not listed separately',
    marginLegend: 'Depth = margin', narrow: 'narrow', wide: '30+ pts', noDataLegend: 'No data',
    swingLegend: 'Change in points', change: 'Change', prev: 'Before', now: 'Now',
    colorNote: 'Party colours are conventional, neutral choices and carry no judgement. Each party also has a pattern so colour is never the only cue.',
    otherNote: '“Other” covers small parties not shown separately (under 2% nationally). Where that block out-polled every named party the map shows “Other”; it cannot be split into a single party.',
    presNote: 'The 2014 presidential election is candidate-based (single round); candidate colours follow the conventional colours of the parties that backed them. Province tables for the 2018 and 2023 presidential elections were not found on the source pages, so they are not included.',
    hdpNote: 'HDP line: HDP in 2015, HDP in 2018, the YSP list in 2023. DEHAP (2002) and independent candidates (2007, 2011) are separate entries and are not merged into one series.',
    indNote: '“Independents” is the sum of all independent candidates, not a single candidate or party. According to the source page (tr.wikipedia, 2007 Türkiye genel seçimleri), in 2007 the DTP ran an independent bloc called “Bin Umut Adayları”, which won 22 seats, so part of the 2007 independent vote is associated with that bloc. The table does not separate the candidates.',
    excludedNote: (ids) => `Not included: ${ids}. The source table failed validation (listed party votes exceed the valid-vote total in the same table). See README.`,
    turnoutNote: 'Province-level turnout is not available in the source tables, so it is not shown. Nationwide figures are the “Türkiye toplamı” row of the source table and match the sum of the provinces.',
    source: 'Source: Wikipedia (CC BY-SA), compiled from YSK results', geo: 'Boundaries: geoBoundaries (OpenStreetMap, CC BY-SA 2.0 / ODbL).',
    parl: 'Parliamentary general election', pres: 'Presidential election', plate: 'plate',
    swingNeedParl: 'Swing mode compares parliamentary elections only.',
    other: 'Other'
  }
};

// colour (conventional), pattern id, names
const PARTIES = {
  AKP:   { color: '#F2A900', pat: 'diag',  short: { tr: 'AKP', en: 'AKP' },  name: { tr: 'AK Parti', en: 'Justice and Development Party' } },
  CHP:   { color: '#D62839', pat: 'dots',  short: { tr: 'CHP', en: 'CHP' },  name: { tr: 'Cumhuriyet Halk Partisi', en: 'Republican People’s Party' } },
  MHP:   { color: '#7B1E2B', pat: 'horiz', short: { tr: 'MHP', en: 'MHP' },  name: { tr: 'Milliyetçi Hareket Partisi', en: 'Nationalist Movement Party' } },
  HDP:   { color: '#8E4FA8', pat: 'cross', short: { tr: 'HDP/YSP', en: 'HDP/YSP' }, name: { tr: 'HDP ve halefi (2023: YSP)', en: 'HDP and successor (2023: YSP)' } },
  IYI:   { color: '#2A9FD6', pat: 'vert',  short: { tr: 'İYİ', en: 'İYİ' },  name: { tr: 'İYİ Parti', en: 'IYI Party' } },
  DYP:   { color: '#2E8B57', pat: 'anti',  short: { tr: 'DYP', en: 'DYP' },  name: { tr: 'Doğru Yol Partisi', en: 'True Path Party' } },
  GP:    { color: '#1F8A8A', pat: 'sdots', short: { tr: 'GP', en: 'GP' },    name: { tr: 'Genç Parti', en: 'Young Party' } },
  DP:    { color: '#8C6D3F', pat: 'grid',  short: { tr: 'DP', en: 'DP' },    name: { tr: 'Demokrat Parti', en: 'Democrat Party' } },
  DEHAP: { color: '#8E4FA8', pat: 'cross', short: { tr: 'DEHAP', en: 'DEHAP' }, name: { tr: 'Demokratik Halk Partisi (DEHAP)', en: 'Democratic People’s Party (DEHAP)' } },
  ANAP:  { color: '#1F3F8F', pat: 'ring',  short: { tr: 'ANAP', en: 'ANAP' }, name: { tr: 'Anavatan Partisi', en: 'Motherland Party' } },
  SP:    { color: '#C0508F', pat: 'chev',  short: { tr: 'SP', en: 'SP' },     name: { tr: 'Saadet Partisi', en: 'Felicity Party' } },
  IND:   { color: '#6C7A89', pat: 'wave',  short: { tr: 'Bağ.', en: 'Ind.' }, name: { tr: 'Bağımsızlar', en: 'Independents' } },
  OTHER: { color: '#A8A8A8', pat: 'none',  short: { tr: 'Diğer', en: 'Other' }, name: { tr: 'Diğer', en: 'Other' } },
  ERD:   { color: '#F2A900', pat: 'diag',  short: { tr: 'Erdoğan', en: 'Erdoğan' }, name: { tr: 'R. T. Erdoğan (AK Parti adayı)', en: 'R. T. Erdoğan (AKP candidate)' } },
  IHS:   { color: '#2A9D8F', pat: 'plus',  short: { tr: 'İhsanoğlu', en: 'İhsanoğlu' }, name: { tr: 'E. İhsanoğlu (CHP–MHP ortak adayı)', en: 'E. İhsanoğlu (joint CHP–MHP candidate)' } },
  DEM:   { color: '#8E4FA8', pat: 'cross', short: { tr: 'Demirtaş', en: 'Demirtaş' }, name: { tr: 'S. Demirtaş (HDP adayı)', en: 'S. Demirtaş (HDP candidate)' } }
};

// display order and labels; ids must match data/results.json
const ELECTION_META = {
  '2002':    { order: 0, type: 'parl', short: '2002',      label: { tr: '3 Kasım 2002 genel seçimi', en: '3 Nov 2002 general election' } },
  '2007':    { order: 1, type: 'parl', short: '2007',      label: { tr: '22 Temmuz 2007 genel seçimi', en: '22 Jul 2007 general election' } },
  '2011':    { order: 2, type: 'parl', short: '2011',      label: { tr: '12 Haziran 2011 genel seçimi', en: '12 Jun 2011 general election' } },
  '2014-P':  { order: 3, type: 'pres', short: '2014 CB',   label: { tr: '10 Ağustos 2014 cumhurbaşkanlığı seçimi', en: '10 Aug 2014 presidential election' } },
  '2015-06': { order: 4, type: 'parl', short: 'Haz 2015',  shortEn: 'Jun 2015', label: { tr: '7 Haziran 2015 genel seçimi', en: '7 Jun 2015 general election' } },
  '2015-11': { order: 5, type: 'parl', short: 'Kas 2015',  shortEn: 'Nov 2015', label: { tr: '1 Kasım 2015 genel seçimi', en: '1 Nov 2015 general election' } },
  '2018':    { order: 6, type: 'parl', short: '2018',      label: { tr: '24 Haziran 2018 genel seçimi', en: '24 Jun 2018 general election' } },
  '2023':    { order: 7, type: 'parl', short: '2023',      label: { tr: '14 Mayıs 2023 genel seçimi', en: '14 May 2023 general election' } }
};

// pattern definitions: [svg children] drawn with stroke on transparent background
const PATTERNS = {
  diag:  '<path d="M-1,7 L7,-1" stroke-width="1.6"/>',
  anti:  '<path d="M-1,-1 L7,7" stroke-width="1.6"/>',
  horiz: '<path d="M0,2 H7 M0,6 H7" stroke-width="1.4"/>',
  vert:  '<path d="M2,0 V7 M6,0 V7" stroke-width="1.4"/>',
  dots:  '<circle cx="2" cy="2" r="1.1" fill="#000" stroke="none"/><circle cx="6" cy="6" r="1.1" fill="#000" stroke="none"/>',
  sdots: '<circle cx="4" cy="4" r="0.9" fill="#000" stroke="none"/>',
  cross: '<path d="M-1,-1 L7,7 M-1,7 L7,-1" stroke-width="1.2"/>',
  grid:  '<path d="M0,0.5 H7 M0.5,0 V7" stroke-width="1.2"/>',
  wave:  '<path d="M0,3 Q1.75,0 3.5,3 T7,3" stroke-width="1.3" fill="none"/>',
  plus:  '<path d="M3.5,1 V6 M1,3.5 H6" stroke-width="1.4"/>',
  ring:  '<circle cx="3.5" cy="3.5" r="2" stroke-width="1.2"/>',
  chev:  '<path d="M0,2 L3.5,5 L7,2" stroke-width="1.3"/>',
  none:  ''
};
