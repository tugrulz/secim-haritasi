(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const state = { lang: 'tr', mode: 'winner', id: null, party: 'AKP', swingA: null, sel: null, timer: null };
  let DATA, E = [], BYID = {}, FEATS = [], NAMES = {}, path;
  const maxShare = {};

  const T = (k, ...a) => { const v = I18N[state.lang][k]; return typeof v === 'function' ? v(...a) : v; };
  const loc = () => (state.lang === 'tr' ? 'tr-TR' : 'en-GB');
  const f1 = (x) => x.toLocaleString(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const f0 = (x) => Math.round(x).toLocaleString(loc());
  const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + f1(Math.abs(x));
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const norm = (s) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/[^a-z]/g, '');

  const meta = (id) => ELECTION_META[id];
  const elLabel = (id) => meta(id).label[state.lang];
  const tickLabel = (id) => {
    const m = meta(id);
    if (state.lang === 'en') return m.shortEn || m.short.replace(' CB', ' Pres');
    return m.short;
  };
  const pshort = (k, id) => (k === 'HDP' ? (id === '2023' ? 'YSP' : 'HDP') : PARTIES[k].short[state.lang]);
  const pname = (k, id) => {
    if (k === 'HDP') return id === '2023' ? (state.lang === 'tr' ? 'YSP (HDP çizgisi)' : 'YSP (HDP line)') : (state.lang === 'tr' ? 'Halkların Demokratik Partisi' : 'Peoples’ Democratic Party');
    return PARTIES[k].name[state.lang];
  };
  const parlList = () => E.filter((e) => e.type === 'parl');
  const list = () => (state.mode === 'swing' ? parlList() : E);
  const cur = () => BYID[state.id];

  // ---------- init ----------
  Promise.all([
    fetch('data/results.json').then((r) => r.json()),
    fetch('data/provinces.topo.json').then((r) => r.json()),
    fetch('data/provinces.json').then((r) => r.json())
  ]).then(([res, topo, prov]) => {
    DATA = res;
    E = res.elections.filter((e) => ELECTION_META[e.id]).sort((a, b) => ELECTION_META[a.id].order - ELECTION_META[b.id].order);
    E.forEach((e) => { e.type = ELECTION_META[e.id].type; BYID[e.id] = e; });
    prov.forEach((p) => { NAMES[p.code] = p.name; });
    E.forEach((e) => Object.values(e.provinces).forEach((p) => Object.entries(p.share).forEach(([k, v]) => { if (v > (maxShare[k] || 0)) maxShare[k] = v; })));
    const fc = topojson.feature(topo, topo.objects.il);
    FEATS = fc.features;
    const proj = d3.geoMercator().fitExtent([[6, 6], [994, 464]], fc);
    path = d3.geoPath(proj);
    state.id = E[E.length - 1].id;
    state.lang = (new URLSearchParams(location.search).get('lang') || localStorage.getItem('secim-lang') || 'tr') === 'en' ? 'en' : 'tr';
    buildDefs(); buildMap(); buildPartySelect(); buildSearch(); bind();
    applyLang();
    window.addEventListener('resize', patternScale);
  }).catch((e) => { $('#map-title').textContent = 'Veri yüklenemedi / Data failed to load: ' + e.message; });

  // ---------- patterns ----------
  function buildDefs() {
    let h = '';
    for (const [id, body] of Object.entries(PATTERNS)) {
      if (!body) continue;
      h += `<pattern id="p-${id}" class="pat" width="7" height="7" patternUnits="userSpaceOnUse"><g stroke="rgba(0,0,0,.55)" fill="none">${body}</g></pattern>`;
    }
    h += '<pattern id="p-nodata" class="pat" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#e6e6e6"/><path d="M0,6 L6,0" stroke="#aaa" stroke-width="1"/></pattern>';
    $('#defs').innerHTML = h;
    patternScale();
  }
  function patternScale() {
    const k = ($('#map').getBoundingClientRect().width || 1000) / 1000;
    const s = clamp(0.7 / k, 1, 2.4);
    document.querySelectorAll('.pat').forEach((p) => p.setAttribute('patternTransform', `scale(${s})`));
  }
  const swatch = (k) => {
    const c = PARTIES[k].color;
    return `<svg class="sw" viewBox="0 0 22 16" aria-hidden="true"><rect width="22" height="16" fill="${c}"/>${PARTIES[k].pat !== 'none' ? `<rect width="22" height="16" fill="url(#p-${PARTIES[k].pat})"/>` : ''}</svg>`;
  };

  // ---------- map ----------
  function buildMap() {
    const g = d3.select('#provs');
    g.selectAll('path').data(FEATS).join('path')
      .attr('class', 'prov').attr('d', path).attr('tabindex', 0).attr('role', 'button')
      .on('mouseenter', (ev, d) => hover(d.properties.code))
      .on('focus', (ev, d) => hover(d.properties.code))
      .on('click', (ev, d) => select(d.properties.code));
    d3.select('#provs').on('mouseleave', () => hover(null));
    g.append('g').attr('id', 'ovs').selectAll('path').data(FEATS).join('path').attr('class', 'ov').attr('d', path);
    g.append('path').attr('id', 'hl').attr('d', '').attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 1.6).attr('pointer-events', 'none');
    g.append('path').attr('id', 'selp').attr('d', '').attr('fill', 'none').attr('stroke', '#000').attr('stroke-width', 2.6).attr('pointer-events', 'none');
  }
  let hovered = null;
  function hover(code) {
    hovered = code;
    const f = code && FEATS.find((x) => x.properties.code === code);
    d3.select('#hl').attr('d', f ? path(f) : '');
    renderDetail();
    renderQuick();
  }
  function select(code) {
    state.sel = code; hovered = code;
    const f = FEATS.find((x) => x.properties.code === code);
    d3.select('#selp').attr('d', f ? path(f) : '');
    d3.select('#hl').attr('d', '');
    renderDetail(); renderQuick();
  }

  // ---------- scales ----------
  function swingInfo() {
    const B = cur(); let A = BYID[state.swingA];
    return { A, B };
  }
  function shareScale(party) {
    const mx = Math.max(10, Math.ceil((maxShare[party] || 10) / 5) * 5);
    const c = PARTIES[party].color;
    const s = d3.scaleLinear().domain([0, mx]).range([0, 1]).clamp(true);
    return { max: mx, fn: (v) => d3.interpolateRgb('#ffffff', c)(0.08 + 0.92 * s(v)) };
  }
  const swingScale = () => {
    const { A, B } = swingInfo(); let mx = 5;
    if (A && B) for (const c of Object.keys(B.provinces)) {
      const a = A.provinces[c].share[state.party], b = B.provinces[c].share[state.party];
      if (a !== undefined && b !== undefined) mx = Math.max(mx, Math.abs(b - a));
    }
    mx = Math.min(30, Math.ceil(mx / 5) * 5);
    return { max: mx, fn: d3.scaleDiverging(d3.interpolatePRGn).domain([-mx, 0, mx]).clamp(true) };
  };

  function render() {
    const e = cur(); if (!e) return;
    const mode = state.mode;
    let sc, A;
    if (mode === 'share') sc = shareScale(state.party);
    if (mode === 'swing') { sc = swingScale(); A = BYID[state.swingA]; }
    const fills = {}, ovs = {}, labels = {};
    for (const f of FEATS) {
      const c = f.properties.code, p = e.provinces[c];
      let fill = 'url(#p-nodata)', ov = 'none', lab;
      if (mode === 'winner') {
        const k = p.winner, base = PARTIES[k].color;
        fill = d3.interpolateRgb('#ffffff', base)(0.28 + 0.72 * clamp(p.margin / 30, 0, 1));
        ov = PARTIES[k].pat === 'none' ? 'none' : `url(#p-${PARTIES[k].pat})`;
        lab = `${pshort(k, e.id)}, ${T('margin')} ${f1(p.margin)} ${T('pts')}`;
      } else if (mode === 'share') {
        const v = p.share[state.party];
        if (v !== undefined) { fill = sc.fn(v); lab = `${pshort(state.party, e.id)} ${f1(v)}%`; } else lab = T('noData');
      } else {
        const b = p.share[state.party], a = A && A.provinces[c].share[state.party];
        if (b !== undefined && a !== undefined) { fill = sc.fn(b - a); lab = `${pshort(state.party, e.id)} ${sgn(b - a)} ${T('pts')}`; } else lab = T('noData');
      }
      fills[c] = fill; ovs[c] = ov; labels[c] = lab;
    }
    d3.selectAll('#provs > path.prov').attr('fill', (d) => fills[d.properties.code])
      .attr('aria-label', (d) => `${NAMES[d.properties.code]}: ${labels[d.properties.code]}`)
      .classed('sel', (d) => d.properties.code === state.sel);
    d3.selectAll('#ovs path').attr('fill', (d) => ovs[d.properties.code]);
    renderTitle(); renderLegend(sc); renderNational(); renderDetail(); renderQuick(); renderTicks(); renderNotes();
    $('#mode-help').textContent = T(mode === 'winner' ? 'helpWinner' : mode === 'share' ? 'helpShare' : 'helpSwing');
  }

  function renderTitle() {
    const e = cur();
    let t;
    if (state.mode === 'winner') t = T('winnerTitle', elLabel(e.id));
    else if (state.mode === 'share') t = T('shareTitle', elLabel(e.id), pshort(state.party, e.id));
    else t = T('swingTitle', tickLabel(state.swingA), tickLabel(e.id), pshort(state.party, e.id));
    $('#map-title').textContent = t;
  }

  function renderLegend(sc) {
    const e = cur(); const L = $('#legend'); let h = '';
    if (state.mode === 'winner') {
      const present = new Set();
      Object.values(e.provinces).forEach((p) => present.add(p.winner));
      e.parties.forEach((k) => { h += `<span class="it">${swatch(k)}${pshort(k, e.id)}${present.has(k) ? '' : ' <small>(0)</small>'}</span>`; });
      const c = '#555';
      h += `<span class="it">${T('marginLegend')}: <i class="grad" style="background:linear-gradient(90deg,${d3.interpolateRgb('#fff', c)(0.28)},${c})"></i> <small>${T('narrow')} → ${T('wide')}</small></span>`;
    } else if (state.mode === 'share') {
      const c = PARTIES[state.party].color;
      h += `<span class="it">${swatch(state.party)}${pshort(state.party, e.id)}: 0% <i class="grad" style="background:linear-gradient(90deg,${sc.fn(0)},${c})"></i> ${sc.max}%</span>`;
      h += `<span class="it"><svg class="sw" viewBox="0 0 22 16" aria-hidden="true"><rect width="22" height="16" fill="url(#p-nodata)"/></svg>${T('noDataLegend')}</span>`;
    } else {
      const stops = d3.range(0, 1.01, 0.1).map((t) => sc.fn(-sc.max + 2 * sc.max * t)).join(',');
      h += `<span class="it">${T('swingLegend')}: −${sc.max} <i class="grad" style="background:linear-gradient(90deg,${stops})"></i> +${sc.max}</span>`;
      h += `<span class="it"><svg class="sw" viewBox="0 0 22 16" aria-hidden="true"><rect width="22" height="16" fill="url(#p-nodata)"/></svg>${T('noDataLegend')}</span>`;
    }
    L.innerHTML = h;
  }

  function renderNational() {
    const e = cur(); const n = e.national; const A = state.mode === 'swing' ? BYID[state.swingA] : null;
    const keys = e.parties.slice().sort((a, b) => n.share[b] - n.share[a]);
    const tot = keys.reduce((s, k) => s + n.share[k], 0);
    $('#nat-bar').innerHTML = e.parties.map((k) => `<svg width="${(n.share[k] / tot * 100).toFixed(3)}%" height="30" aria-hidden="true"><rect width="100%" height="30" fill="${PARTIES[k].color}"/>${PARTIES[k].pat !== 'none' ? `<rect width="100%" height="30" fill="url(#p-${PARTIES[k].pat})"/>` : ''}</svg>`).join('');
    $('#nat-bar').setAttribute('aria-label', keys.map((k) => `${pshort(k, e.id)} ${f1(n.share[k])}%`).join(', '));
    $('#nat-list').innerHTML = keys.map((k) => {
      let d = '';
      if (A && A.national.share[k] !== undefined) { const x = n.share[k] - A.national.share[k]; d = ` <small class="${x >= 0 ? 'pos' : 'neg'}">(${sgn(x)})</small>`; }
      return `<li>${swatch(k)}<span>${pname(k, e.id)}</span><span class="v">${f1(n.share[k])}%${d}</span></li>`;
    }).join('') + `<li><small>${T('valid')}: ${f0(n.valid)}</small></li>`;
  }

  function renderDetail() {
    const code = hovered || state.sel; const body = $('#detail-body'); const e = cur();
    if (!code) { body.innerHTML = `<p class="help">${T('pickProv')}</p>`; return; }
    const p = e.provinces[code]; const A = state.mode === 'swing' ? BYID[state.swingA] : null;
    const pa = A && A.provinces[code];
    const keys = e.parties.slice().sort((a, b) => p.share[b] - p.share[a]);
    const w = p.winner;
    let h = `<div class="dh"><h3>${NAMES[code]}</h3><span class="pl">${T('plate')} ${String(code).padStart(2, '0')}</span></div>
      <div class="chip">${T('winner')}: ${swatch(w)}<b>${pname(w, e.id)}</b> (${T('margin').toLowerCase()} ${f1(p.margin)} ${T('pts')})</div>
      <table class="res"><thead><tr><th scope="col"></th><th scope="col">%</th><th scope="col">${T('votes')}</th>${pa ? `<th scope="col">Δ</th>` : ''}</tr></thead><tbody>`;
    for (const k of keys) {
      let d = '';
      if (pa) { d = pa.share[k] !== undefined ? (() => { const x = p.share[k] - pa.share[k]; return `<td class="${x >= 0 ? 'pos' : 'neg'}">${sgn(x)}</td>`; })() : '<td>–</td>'; }
      h += `<tr><td><div class="nm">${swatch(k)}${pname(k, e.id)}</div><div class="bar"><i style="width:${clamp(p.share[k], 0, 100)}%;background:${PARTIES[k].color}"></i></div></td><td>${f1(p.share[k])}</td><td>${f0(p.votes[k])}</td>${pa ? d : ''}</tr>`;
    }
    h += `</tbody></table><p class="help">${T('valid')}: ${f0(p.valid)} · ${tickLabel(e.id)}${pa ? ` (Δ vs ${tickLabel(A.id)}, ${T('pts')})` : ''}</p>`;
    body.innerHTML = h;
  }
  function renderQuick() {
    const q = $('#quick'); if (!q) return;
    const code = hovered || state.sel; const e = cur();
    if (!code) { q.textContent = ''; return; }
    const p = e.provinces[code];
    q.textContent = `${NAMES[code]} — ${pshort(p.winner, e.id)} ${f1(p.share[p.winner])}%` + (state.mode !== 'winner' && p.winner !== state.party && p.share[state.party] !== undefined ? ` · ${pshort(state.party, e.id)} ${f1(p.share[state.party])}%` : '');
  }

  function renderNotes() {
    const e = cur(); const n = [T('colorNote')];
    if (E.some((x) => Object.values(x.provinces).some((p) => p.winner === 'OTHER'))) n.push(T('otherNote'));
    n.push(T('hdpNote'));
    if (E.some((x) => x.parties.includes('IND'))) n.push(T('indNote'));
    if (E.some((x) => x.type === 'pres')) n.push(T('presNote'));
    const ex = Object.keys(DATA.excluded || {}); if (ex.length) n.push(T('excludedNote', ex.map((i) => (ELECTION_META[i] ? elLabel(i) : i)).join(', ')));
    n.push(T('turnoutNote'));
    $('#notes').innerHTML = n.map((t) => `<li>${t}</li>`).join('');
  }

  // ---------- controls ----------
  function renderTicks() {
    const L = list(); const slider = $('#year');
    slider.max = L.length - 1; slider.value = Math.max(0, L.findIndex((x) => x.id === state.id));
    slider.setAttribute('aria-valuetext', elLabel(state.id));
    $('#ticks').innerHTML = L.map((x) => `<li><button type="button" data-id="${x.id}" class="${x.type === 'pres' ? 'pres' : ''}" ${x.id === state.id ? 'aria-current="true"' : ''}>${tickLabel(x.id)}</button></li>`).join('');
  }
  function buildPartySelect() {
    const ks = []; E.forEach((e) => e.parties.forEach((k) => { if (k !== 'OTHER' && !ks.includes(k)) ks.push(k); }));
    $('#party').innerHTML = ks.map((k) => `<option value="${k}">${PARTIES[k].short[state.lang]}</option>`).join('');
    $('#party').value = state.party;
  }
  function refreshPartyOptions() {
    // swing: only parties present in both elections
    const sel = $('#party'); const B = cur(); const A = BYID[state.swingA];
    [...sel.options].forEach((o) => {
      const k = o.value; o.text = pname(k, state.id);
      o.hidden = o.disabled = state.mode === 'swing' && !(A && A.parties.includes(k) && B.parties.includes(k));
    });
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) {
      const f = [...sel.options].find((o) => !o.disabled); if (f) { sel.value = f.value; state.party = f.value; }
    }
  }
  function buildSearch() {
    $('#provlist').innerHTML = Object.values(NAMES).sort((a, b) => a.localeCompare(b, 'tr')).map((n) => `<option value="${n}">`).join('');
    const inp = $('#search');
    const go = (strict) => {
      const q = norm(inp.value); if (!q) return;
      const code = Object.keys(NAMES).find((c) => norm(NAMES[c]) === q) || (strict ? null : Object.keys(NAMES).find((c) => norm(NAMES[c]).startsWith(q)));
      if (code) select(+code);
    };
    inp.addEventListener('input', () => go(true));
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') go(false); });
    inp.addEventListener('change', () => go(false));
  }

  function setMode(m) {
    state.mode = m;
    if (m === 'swing') {
      const L = parlList();
      if (cur().type !== 'parl') state.id = L[L.length - 1].id;
      ensureSwingA();
    }
    stop();
    syncControls();
    render();
  }
  function ensureSwingA() {
    const L = parlList();
    if (!state.swingA || state.swingA === state.id || !BYID[state.swingA] || BYID[state.swingA].type !== 'parl') {
      const i = L.findIndex((x) => x.id === state.id);
      state.swingA = (L[i - 1] || L[i + 1]).id;
    }
    const sel = $('#swingA');
    sel.innerHTML = L.filter((x) => x.id !== state.id).map((x) => `<option value="${x.id}">${elLabel(x.id)}</option>`).join('');
    sel.value = state.swingA;
  }
  function syncControls() {
    const sw = state.mode === 'swing';
    $('#party-wrap').hidden = state.mode === 'winner';
    $('#swingA-wrap').hidden = !sw;
    $('#play').disabled = false;
    if (sw) ensureSwingA();
    refreshPartyOptions();
  }
  function setId(id) {
    state.id = id;
    if (state.mode === 'swing') ensureSwingA();
    syncControls(); render();
  }
  function step() {
    const L = list(); const i = L.findIndex((x) => x.id === state.id);
    setId(L[(i + 1) % L.length].id);
  }
  function stop() { if (state.timer) clearInterval(state.timer); state.timer = null; setPlayUI(false); }
  function setPlayUI(on) {
    $('#play').setAttribute('aria-pressed', on); $('#play-ico').textContent = on ? '⏸' : '▶';
    $('#play').setAttribute('aria-label', T(on ? 'pause' : 'play'));
  }
  function bind() {
    document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', () => r.checked && setMode(r.value)));
    $('#year').addEventListener('input', (ev) => { stop(); setId(list()[+ev.target.value].id); });
    $('#ticks').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { stop(); setId(b.dataset.id); } });
    $('#party').addEventListener('change', (ev) => { state.party = ev.target.value; render(); });
    $('#swingA').addEventListener('change', (ev) => { state.swingA = ev.target.value; syncControls(); render(); });
    $('#play').addEventListener('click', () => {
      if (state.timer) return stop();
      const L = list(); if (state.id === L[L.length - 1].id) setId(L[0].id);
      setPlayUI(true); state.timer = setInterval(step, 1800);
    });
    $('#lang').addEventListener('click', () => { state.lang = state.lang === 'tr' ? 'en' : 'tr'; localStorage.setItem('secim-lang', state.lang); applyLang(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { state.sel = null; hovered = null; d3.select('#selp').attr('d', ''); d3.select('#hl').attr('d', ''); render(); } });
  }
  function applyLang() {
    const L = state.lang; document.documentElement.lang = L;
    document.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = I18N[L][n.dataset.i18n]; });
    document.querySelectorAll('[data-i18n-aria]').forEach((n) => n.setAttribute('aria-label', I18N[L][n.dataset.i18nAria]));
    document.querySelectorAll('[data-i18n-ph]').forEach((n) => n.setAttribute('placeholder', I18N[L][n.dataset.i18nPh]));
    document.title = L === 'tr' ? 'Seçim Haritası — Türkiye genel seçimleri, il il' : 'Election Map — Turkish general elections by province';
    const b = $('#lang'); b.textContent = L === 'tr' ? 'EN' : 'TR'; b.setAttribute('aria-label', L === 'tr' ? 'Switch language to English' : 'Dili Türkçe yap');
    buildPartySelect(); syncControls(); setPlayUI(!!state.timer);
    render();
  }
})();
