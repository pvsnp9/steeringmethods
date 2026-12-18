'use strict';
/* Steering-for-safety survey: terminal-theme single page.
   Data: data/papers.json (corpus), data/gaps.json (gaps), data/views.json (generated from survey.md). */

// ---------------------------------------------------------------- constants
const VIEWS = [
  ['overview', 'overview'], ['taxonomy', 'taxonomy'], ['timeline', 'timeline'],
  ['anatomy', 'anatomy'], ['debates', 'debates'], ['gaps', 'gaps'], ['papers', 'papers']
];
const STANCES = ['defense', 'attack', 'mechanism', 'evaluation', 'trade-off'];
const STANCE_COLOR = { defense: '#338ced', attack: '#e76624', mechanism: '#00a888', evaluation: '#d28e05', 'trade-off': '#e24d8b' };
const THEMES = ['mechanism', 'defense', 'attacks', 'tradeoffs', 'reliability', 'vs-finetuning', 'multimodal', 'evaluation'];
const YEARS = [2023, 2024, 2025, 2026];

const PRETTY = {
  'activation-steering': 'Activation steering', 'refusal-direction': 'Refusal direction',
  'repe': 'RepE', 'iti': 'ITI', 'sae-steering': 'SAE steering',
  'conditional-steering': 'Conditional steering', 'representation-rerouting': 'Rerouting / circuit breakers',
  'decoding-time': 'Decoding-time', 'probing-analysis': 'Probing / analysis',
  'finetuning-baseline': 'Fine-tuning (baseline)', 'other': 'Other',
  'residual-stream': 'Residual stream', 'attention-head': 'Attention heads', 'mlp': 'MLP',
  'sae-latent': 'SAE latents', 'logits': 'Logits', 'weights': 'Weights', 'prompt': 'Prompt / input', 'n/a': 'n/a',
  'text': 'Text', 'vision-language': 'Vision-language', 'both': 'Text + VL',
  'none': 'None', 'lightweight': 'Lightweight', 'full': 'Full',
  'vs-finetuning': 'Vs. fine-tuning', 'tradeoffs': 'Trade-offs', 'trade-off': 'Trade-off',
  'abstract-verified': 'Checked vs. source', 'metadata-only': 'Metadata checked', 'unchecked': 'Not checked',
  'empirical': 'Empirical', 'claimed': 'Claimed', 'speculative': 'Speculative'
};
const pretty = v => PRETTY[v] || (v ? String(v)[0].toUpperCase() + String(v).slice(1) : '');
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const $ = id => document.getElementById(id);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

let PAPERS = [], BY_ID = {}, GAPS = null, VIEWSDATA = null;

const firstAuthor = p => {
  const a = (p.authors || [])[0] || 'Unknown';
  const sur = a.split(',')[0].trim();
  return sur + ((p.authors || []).length > 1 ? ' et al.' : '');
};
const shortRef = p => `${((p.authors || [])[0] || '?').split(',')[0].trim()} ${p.year}`;
const hash7 = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7); };
const cmdLine = (c, f, h) => `<span class="s">$</span> <span class="c">${c}</span> ${f ? `<span class="f">${f}</span>` : ''} ${h ? `<span class="h"># ${h}</span>` : ''}`;

// ---------------------------------------------------------------- tooltip
const tip = {
  el: null,
  show(html, x, y) {
    const t = this.el; t.innerHTML = html; t.classList.add('on');
    const r = t.getBoundingClientRect();
    let left = x + 14, top = y + 16;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 12;
    t.style.left = Math.max(8, left) + 'px'; t.style.top = Math.max(8, top) + 'px';
  },
  hide() { this.el.classList.remove('on'); }
};
const paperTip = p => `<div class="tt">${esc(p.title)}</div><div class="ts">${esc(firstAuthor(p))} · ${p.year} · ${esc(p.venue || 'preprint')} · ${p.citations ?? 0} cit.</div>` +
  `<div class="ts">${pretty(p.method_family)} · ${pretty(p.intervention_site)} · ${(p.stance || []).map(pretty).join(', ')}</div>` +
  (p.checked ? '<div class="ts" style="color:var(--good)">✓ checked vs. source</div>' : p.verification ? '<div class="ts">◐ metadata checked only</div>' : '');

function bindTips() {
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-pid],[data-tip]');
    if (!el) return;
    const html = el.dataset.pid ? (BY_ID[el.dataset.pid] ? paperTip(BY_ID[el.dataset.pid]) : '') : el.dataset.tip;
    if (html) tip.show(html, e.clientX, e.clientY);
  });
  document.addEventListener('mousemove', e => {
    if (tip.el.classList.contains('on') && e.target.closest('[data-pid],[data-tip]')) tip.show(tip.el.innerHTML, e.clientX, e.clientY);
  });
  document.addEventListener('mouseout', e => { if (e.target.closest('[data-pid],[data-tip]')) tip.hide(); });
  document.addEventListener('focusin', e => {
    const el = e.target.closest('[data-pid]');
    if (el && BY_ID[el.dataset.pid]) { const r = el.getBoundingClientRect(); tip.show(paperTip(BY_ID[el.dataset.pid]), r.right, r.bottom); }
  });
  document.addEventListener('focusout', () => tip.hide());
  document.addEventListener('keydown', e => {
    const el = e.key === 'Enter' && e.target.closest('[data-open]');
    if (el && el.tagName !== 'BUTTON' && el.tagName !== 'A') { e.preventDefault(); openPaper(el.dataset.open); }
  });
  // any element carrying data-open opens the paper drawer
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-open]');
    if (el) { e.preventDefault(); openPaper(el.dataset.open); }
  });
}

// ---------------------------------------------------------------- routing
let current = 'overview';
function show(view, push = true) {
  if (!VIEWS.some(v => v[0] === view)) view = 'overview';
  current = view;
  document.body.classList.toggle('compact', view !== 'overview');
  VIEWS.forEach(([v]) => {
    $('v-' + v).classList.toggle('on', v === view);
    const b = $('tab-' + v); b.setAttribute('aria-selected', v === view); b.tabIndex = v === view ? 0 : -1;
  });
  if (push && location.hash !== '#/' + view) history.replaceState(null, '', '#/' + view);
  tip.hide();
  if (view === 'papers') renderExplorer();
}
function buildTabs() {
  $('tabs').innerHTML = VIEWS.map(([v, l], i) =>
    `<button role="tab" id="tab-${v}" aria-controls="v-${v}"><span class="k">${i + 1}:</span>${l}</button>`).join('');
  VIEWS.forEach(([v]) => $('tab-' + v).addEventListener('click', () => { show(v); scrollTo({ top: 0 }); }));
}

// ---------------------------------------------------------------- drawer
function openPaper(id) {
  const p = BY_ID[id]; if (!p) return;
  const debates = (VIEWSDATA.debates || []).filter(d => [...d.a, ...d.b].some(x => x.id === id) || d.cause_refs.includes(id));
  const gaps = (GAPS.gaps || []).filter(g => g.supporting_papers.includes(id));
  const related = PAPERS.filter(q => q.id !== id && q.method_family === p.method_family && q.intervention_site === p.intervention_site)
    .sort((a, b) => (b.citations || 0) - (a.citations || 0)).slice(0, 5);
  const links = [`<a href="${esc(p.url)}" target="_blank" rel="noopener">consensus record ↗</a>`];
  if (p.arxiv_id) links.push(`<a href="https://arxiv.org/abs/${esc(p.arxiv_id.replace(/v\d+$/, ''))}" target="_blank" rel="noopener">arXiv ${esc(p.arxiv_id)} ↗</a>`);
  if (p.doi) links.push(`<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">doi ↗</a>`);

  $('drawerPath').textContent = `less papers/${p.id}.json`;
  $('drawerBody').innerHTML = `
    <h2>${p.central ? '<span style="color:var(--amber)">★</span> ' : ''}${esc(p.title)}</h2>
    <div class="note">${esc((p.authors || []).join('; '))}</div>
    <dl class="kv">
      <dt>venue</dt><dd>${esc(p.venue || 'preprint')} · ${p.year}</dd>
      <dt>citations</dt><dd>${p.citations ?? '—'}</dd>
      <dt>method</dt><dd>${pretty(p.method_family)}</dd>
      <dt>intervenes at</dt><dd>${pretty(p.intervention_site)}${p.layers ? ' · ' + esc(p.layers) : ''}</dd>
      <dt>training</dt><dd>${pretty(p.needs_training)}</dd>
      <dt>role</dt><dd>${(p.stance || []).map(s => `<span class="tag st st-${s}">${pretty(s)}</span>`).join(' ')}</dd>
      <dt>modality</dt><dd>${pretty(p.modality)}</dd>
      <dt>evidence</dt><dd>${pretty(p.evidence_strength)}</dd>
      <dt>themes</dt><dd>${(p.themes || []).map(pretty).join(', ')}</dd>
      <dt>links</dt><dd>${links.join(' · ')}</dd>
    </dl>
    <h4>headline</h4><p>${esc(p.headline_result)}</p>
    ${p.caveats ? `<h4>scope / caveats</h4><p>${esc(p.caveats)}</p>` : ''}
    <h4>models</h4><p>${esc((p.models || []).join('; ') || '—')}</p>
    ${p.models_note ? `<p class="${p.checked ? '' : 'warn'}" style="margin-top:6px">${p.checked ? '' : '⚠ '}${esc(p.models_note)}</p>` : ''}
    <h4>benchmarks</h4><p>${esc((p.benchmarks || []).join('; ') || '—')}</p>
    ${p.verification ? `<h4>verification</h4><p class="${p.checked ? 'verified' : 'warn'}">${p.checked ? '✓' : '◐ metadata only ·'} ${esc(p.verification.date)} against <a href="${esc(p.verification.source)}" target="_blank" rel="noopener">${esc(p.verification.source)}</a><br>${esc(p.verification.notes || '')}</p>`
      : `<h4>verification</h4><p class="warn">⚠ Not checked. Built from the Consensus abstract only.</p>`}
    ${debates.length ? `<h4>appears in debates</h4>${debates.map(d => `<p>· <a href="#/debates" data-goto="debates">${esc(d.question)}</a></p>`).join('')}` : ''}
    ${gaps.length ? `<h4>supports gaps</h4>${gaps.map(g => `<p>· <a href="#/gaps" data-goto="gaps">${esc(g.title)}</a></p>`).join('')}` : ''}
    ${related.length ? `<h4>same family &amp; site</h4><div>${related.map(chip).join('')}</div>` : ''}`;
  $('drawer').classList.add('on'); $('drawer').setAttribute('aria-hidden', 'false'); $('scrim').classList.add('on');
  $('drawerBody').scrollTop = 0; $('drawerClose').focus({ preventScroll: true });
  tip.hide();
}
function closePaper() {
  $('drawer').classList.remove('on'); $('drawer').setAttribute('aria-hidden', 'true'); $('scrim').classList.remove('on');
}
const chip = p => `<button class="chip" data-open="${p.id}" data-pid="${p.id}">${p.central ? '<span class="st">★</span>' : ''}${esc(shortRef(p))}${p.checked ? '<span class="ok">✓</span>' : ''}<span class="cn">${p.citations ?? 0}c</span></button>`;

// ---------------------------------------------------------------- 1. overview
function renderOverview() {
  const n = PAPERS.length;
  const ver = PAPERS.filter(p => p.checked).length;
  const vl = PAPERS.filter(p => p.modality !== 'text').length;
  const tiles = [
    [n, 'papers in corpus'], [`${ver}<span style="font-size:15px;color:var(--ink-3)">/${n}</span>`, '<span class="ok">✓</span> checked vs. source'],
    [PAPERS.filter(p => p.central).length, '★ reading list'], [VIEWSDATA.debates.length, 'open disagreements'],
    [GAPS.gaps.length, 'research gaps'], [vl, 'touch vision-language']
  ];
  $('stats').innerHTML = tiles.map(([v, l]) => `<div class="panel stat"><div class="v glow">${v}</div><div class="l">${l}</div></div>`).join('');

  $('summary').innerHTML = VIEWSDATA.summary.map((s, i) =>
    `<li><details${i === 0 ? ' open' : ''}><summary><span class="ix">[${String(i + 1).padStart(2, '0')}]</span><span class="lead">${s.lead}</span></summary><div class="body">${s.body}</div></details></li>`).join('');

  hbars($('byYear'), YEARS.map(y => [String(y), PAPERS.filter(p => p.year === y).length, { year: y }]));
  const fams = count(PAPERS, p => [p.method_family]);
  hbars($('byFamily'), [...fams.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => [pretty(k), v, { method_family: k }]));
}
function count(list, fn) { const m = new Map(); list.forEach(p => fn(p).forEach(k => m.set(k, (m.get(k) || 0) + 1))); return m; }
function hbars(host, rows) {
  const max = Math.max(...rows.map(r => r[1]), 1);
  host.innerHTML = rows.map(([l, v, f], i) =>
    `<span class="lab clk" data-i="${i}">${esc(l)}</span><span class="track" data-i="${i}" data-tip="${esc(`<span class='tt'>${esc(l)}</span>: ${v} papers · click to list`)}"><span class="bar" style="width:0"></span></span><span class="n">${v}</span>`).join('');
  requestAnimationFrame(() => host.querySelectorAll('.bar').forEach((b, i) => b.style.width = (rows[i][1] / max * 100) + '%'));
  host.querySelectorAll('[data-i]').forEach(el => el.addEventListener('click', () => {
    const f = rows[+el.dataset.i][2]; if (!f) return;
    applyFilters(f); show('papers'); scrollTo({ top: 0 });
  }));
}

// ---------------------------------------------------------------- 2. taxonomy matrix
const COLS = {
  stance: { label: 'role', vals: STANCES, get: p => p.stance || [] },
  intervention_site: { label: 'site', vals: ['residual-stream', 'attention-head', 'mlp', 'sae-latent', 'weights', 'logits', 'prompt', 'n/a'], get: p => [p.intervention_site] },
  needs_training: { label: 'training', vals: ['none', 'lightweight', 'full'], get: p => [p.needs_training] },
  modality: { label: 'modality', vals: ['text', 'vision-language', 'both'], get: p => [p.modality] },
  themes: { label: 'theme', vals: THEMES, get: p => p.themes || [] },
  year: { label: 'year', vals: YEARS, get: p => [p.year] }
};
const tx = { col: 'stance', norm: 'count', sel: null };
function seg(host, opts, cur, onPick) {
  host.innerHTML = opts.map(([v, l]) => `<button aria-pressed="${v === cur}" data-v="${v}">${l}</button>`).join('');
  host.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    host.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); onPick(b.dataset.v);
  }));
}
function renderTaxonomy() {
  const C = COLS[tx.col];
  const fams = [...count(PAPERS, p => [p.method_family]).entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
  const cell = (f, v) => PAPERS.filter(p => p.method_family === f && C.get(p).includes(v));
  const rowN = f => PAPERS.filter(p => p.method_family === f).length;
  const val = (f, v) => { const n = cell(f, v).length; return tx.norm === 'share' ? n / rowN(f) : n; };
  let max = 0; fams.forEach(f => C.vals.forEach(v => max = Math.max(max, val(f, v))));
  const fmt = x => tx.norm === 'share' ? Math.round(x * 100) + '%' : x;
  $('scaleLo').textContent = tx.norm === 'share' ? '0%' : '0';
  $('scaleHi').textContent = fmt(max);

  const head = `<thead><tr><th></th>${C.vals.map(v => `<th>${esc(pretty(v))}</th>`).join('')}<th>Σ</th></tr></thead>`;
  const body = fams.map(f => `<tr><th data-fam="${f}" tabindex="0">${esc(pretty(f))}</th>${C.vals.map(v => {
    const n = cell(f, v).length, x = val(f, v);
    if (!n) return `<td class="zero" data-tip="${esc(`<span class='tt'>${esc(pretty(f))} × ${esc(pretty(v))}</span><br>no papers in corpus`)}">·</td>`;
    const a = .10 + .85 * (x / max);
    const fg = a > .55 ? '#031006' : 'var(--ink)';
    const isSel = tx.sel && tx.sel[0] === f && String(tx.sel[1]) === String(v);
    return `<td class="${isSel ? 'sel' : ''}" style="background:rgba(95,224,138,${a.toFixed(3)});color:${fg}"><button data-f="${f}" data-v="${v}" data-tip="${esc(`<span class='tt'>${esc(pretty(f))} × ${esc(pretty(v))}</span><br>${n} papers${tx.norm === 'share' ? ` (${fmt(x)} of row)` : ''} · click to list`)}">${fmt(x)}</button></td>`;
  }).join('')}<th style="color:var(--ink-3)">${rowN(f)}</th></tr>`).join('');
  const foot = `<tfoot><tr><th>Σ</th>${C.vals.map(v => `<td>${PAPERS.filter(p => C.get(p).includes(v)).length}</td>`).join('')}<td>${PAPERS.length}</td></tr></tfoot>`;
  $('heat').innerHTML = head + `<tbody>${body}</tbody>` + foot;

  $('heat').querySelectorAll('td button').forEach(b => b.addEventListener('click', () => {
    const v = tx.col === 'year' ? +b.dataset.v : b.dataset.v;
    tx.sel = [b.dataset.f, v]; renderTaxonomy(); listCell();
  }));
  $('heat').querySelectorAll('tbody th[data-fam]').forEach(th => {
    const showInfo = () => taxoInfo(th.dataset.fam);
    th.addEventListener('mouseenter', showInfo); th.addEventListener('focus', showInfo);
  });
  if (!$('taxoInfo').innerHTML) taxoInfo(fams[0]);
}
function taxoInfo(f) {
  const t = VIEWSDATA.taxonomy[f];
  $('taxoInfo').innerHTML = t ? [['method', t.name], ['where it intervenes', t.site], ['training', t.training], ['safety use · key papers', `${t.use}<br><span class="note">${t.papers}</span>`]]
    .map(([k, v]) => `<div class="panel"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('')
    : `<div class="panel" style="grid-column:1/-1"><div class="k">${esc(pretty(f))}</div><div class="v">Not a row in the survey's taxonomy table: records that fit no single family.</div></div>`;
}
function listCell() {
  const [f, v] = tx.sel, C = COLS[tx.col];
  const ps = PAPERS.filter(p => p.method_family === f && C.get(p).includes(v)).sort((a, b) => (b.citations || 0) - (a.citations || 0));
  $('cellCmd').innerHTML = cmdLine('ls', `papers/ --family ${f} --${C.label} ${v}`, `${ps.length} results`) +
    ` <button class="btn" id="cellToExplorer" style="margin-left:10px">open in explorer →</button>`;
  $('cellPanel').hidden = false;
  $('cellList').innerHTML = ps.map(plistRow).join('');
  const key = tx.col === 'themes' ? 'theme' : tx.col;
  $('cellToExplorer').addEventListener('click', () => { applyFilters({ method_family: f, [key]: v }); show('papers'); scrollTo({ top: 0 }); });
}
const plistRow = p => `<li data-open="${p.id}" data-pid="${p.id}" tabindex="0"><span class="mk">${p.central ? '★' : p.checked ? '✓' : '·'}</span><span><span class="ti">${esc(p.title)}</span> <span class="by">${esc(firstAuthor(p))} · ${p.year}</span></span><span class="cx">${p.citations ?? 0} cit.</span></li>`;

// ---------------------------------------------------------------- 3. timeline
const LANES = ['mechanism', 'defense', 'attack', 'evaluation', 'trade-off'];
function renderTimeline() {
  $('laneKey').innerHTML = LANES.map(s => `<span><span class="sw" style="background:${STANCE_COLOR[s]}"></span>${pretty(s)}</span>`).join('') +
    '<span class="note">lane = first listed role</span>';
  const ms = PAPERS.filter(p => p.central || (p.citations || 0) >= 500)
    .sort((a, b) => a.year - b.year || (b.citations || 0) - (a.citations || 0));
  const W = 96, H = 26, X = i => 10 + i * 17;
  const lanesSvg = (lane, first, last) => `<svg width="${W}" height="${H}" aria-hidden="true">${LANES.map((s, i) =>
    `<line x1="${X(i)}" x2="${X(i)}" y1="${first ? H / 2 : 0}" y2="${last ? H / 2 : H}" stroke="${STANCE_COLOR[s]}" stroke-opacity=".35" stroke-width="1.5"/>`).join('')}` +
    `<circle cx="${X(lane)}" cy="${H / 2}" r="5" fill="${STANCE_COLOR[LANES[lane]]}" stroke="#0b0f0c" stroke-width="2"/></svg>`;
  let lastYear = null;
  $('gitlog').innerHTML = ms.map((p, i) => {
    const lane = Math.max(0, LANES.indexOf((p.stance || [])[0]));
    const refs = [];
    if (i === ms.length - 1) refs.push('<b style="color:var(--phos)">HEAD → main</b>');
    if (p.central) refs.push('<b style="color:var(--amber)">tag: reading-list</b>');
    if (p.checked) refs.push('<b style="color:var(--good)">✓ verified</b>');
    const yr = p.year !== lastYear ? p.year : '    '; lastYear = p.year;
    return `<div class="row" data-open="${p.id}" data-pid="${p.id}" tabindex="0">${lanesSvg(lane, i === 0, i === ms.length - 1)}<div class="msg"><span class="hash">${hash7(p.id)}</span> <span class="yr">${yr}</span> <span class="t">${esc(p.title)}</span> <span class="ref">— ${esc(firstAuthor(p))}${refs.length ? ' (' + refs.join(', ') + ')' : ''}</span></div></div>`;
  }).join('');

  // unit chart
  const fams = [...count(PAPERS, p => [p.method_family]).entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
  const grid = $('units');
  grid.style.gridTemplateColumns = `max-content repeat(${YEARS.length}, 1fr)`;
  grid.innerHTML = `<div></div>${YEARS.map(y => `<div class="hd">${y} <span class="note">(${PAPERS.filter(p => p.year === y).length})</span></div>`).join('')}` +
    fams.map(f => `<div class="rl">${esc(pretty(f))}</div>` + YEARS.map(y => {
      const ps = PAPERS.filter(p => p.method_family === f && p.year === y).sort((a, b) => (b.citations || 0) - (a.citations || 0));
      return `<div class="cell">${ps.map(p => `<button class="unit${p.central ? ' central' : ''}" data-open="${p.id}" data-pid="${p.id}" data-st="${(p.stance || []).join(' ')}" aria-label="${esc(p.title)}"></button>`).join('')}</div>`;
    }).join('')).join('');

  const leg = $('unitLegend');
  leg.innerHTML = `<button aria-pressed="true" data-s="">all</button>` + STANCES.map(s =>
    `<button aria-pressed="false" data-s="${s}"><span class="sw" style="background:${STANCE_COLOR[s]}"></span>${pretty(s)} <span class="note">${PAPERS.filter(p => (p.stance || []).includes(s)).length}</span></button>`).join('');
  leg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    leg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const s = b.dataset.s;
    grid.querySelectorAll('.unit').forEach(u => {
      const on = !s || u.dataset.st.split(' ').includes(s);
      u.classList.toggle('dim', !on);
      u.style.background = s && on ? STANCE_COLOR[s] : '';
    });
  }));
}

// ---------------------------------------------------------------- 4. anatomy
const SITE_DESC = {
  'prompt': 'Input-level steering: prompts, prefixes or images crafted to move activations. Unlike internal edits, this channel has a black-box analogue (see the debate on white-box threat).',
  'attention-head': 'Individual attention heads, as in ITI and head-ablation studies of safety.',
  'mlp': 'MLP neurons and layers: safety-neuron localization and single-neuron bypass.',
  'residual-stream': 'Add, project out, or gate a direction in the residual stream. Where most steering in the corpus happens.',
  'sae-latent': 'Clamp or scale sparse-autoencoder features read off the residual stream.',
  'weights': 'Steering compiled into the weights: abliteration, rank-one safety edits. Permanent, no inference-time cost.',
  'logits': 'Decoding-time steering: reweight the output distribution or roll back unsafe spans.'
};
const an = { stance: '', modality: '', sel: 'residual-stream' };
function anatPool() {
  return PAPERS.filter(p => (!an.stance || (p.stance || []).includes(an.stance)) &&
    (!an.modality || (an.modality === 'vl' ? p.modality !== 'text' : p.modality === 'text')));
}
function buildAnatomy() {
  const y0 = 500, y1 = 150, L = 6, gap = 8, bh = (y0 - y1 - gap * (L - 1)) / L;
  const yd = d => y0 - d * (y0 - y1);
  let s = '';
  // vision branch
  s += `<g id="visBranch"><rect class="blk" x="20" y="586" width="104" height="30" rx="3"/><text class="lbl" x="72" y="605" text-anchor="middle">image</text>
    <rect class="blk" x="20" y="536" width="104" height="34" rx="3"/><text class="lbl" x="72" y="557" text-anchor="middle">vision enc.</text>
    <path class="wire" d="M72 586 V570 M72 536 V526 H150"/><text class="lbl-s" x="72" y="524" text-anchor="middle">projector</text></g>`;
  // embedding + stream
  s += `<rect class="blk" x="150" y="512" width="180" height="28" rx="3"/><text class="lbl" x="240" y="530" text-anchor="middle">embed</text>`;
  s += `<path class="wire" d="M240 586 V540"/>`;
  s += `<path class="wire" d="M240 512 V108" stroke-width="3"/><path class="stream" d="M240 512 V108"/>`;
  // blocks
  const attn = [], mlp = [];
  for (let i = 0; i < L; i++) {
    const top = y0 - (i + 1) * bh - i * gap;
    s += `<rect class="blk" x="92" y="${top}" width="300" height="${bh}" rx="3" fill-opacity=".6"/>`;
    s += `<text class="lbl-s" x="86" y="${top + bh / 2 + 3}" text-anchor="end">L${i === L - 1 ? 'n' : i}</text>`;
    for (let h = 0; h < 4; h++) attn.push(`<rect x="${104 + h * 27}" y="${top + 9}" width="21" height="${bh - 18}" rx="2"/>`);
    mlp.push(`<rect x="262" y="${top + 9}" width="118" height="${bh - 18}" rx="2"/>`);
    s += `<path class="wire" d="M212 ${top + bh / 2} H240 M262 ${top + bh / 2} H240"/>`;
  }
  const hot = (site, inner, ring, bx, by) => `<g class="hot" data-site="${site}" tabindex="0" role="button" aria-label="${pretty(site)}">${inner}${ring}<g class="badge" transform="translate(${bx},${by})"><rect x="-17" y="-10" width="34" height="18" rx="9"/><text text-anchor="middle" y="3">0</text></g></g>`;
  const asRing = shapes => shapes.map(r => r.replace('<rect ', '<rect class="ring" ')).join('');
  const asFill = shapes => shapes.map(r => r.replace('<rect ', '<rect fill="#142017" stroke="#2a3a2d" ')).join('');
  s += hot('attention-head', asFill(attn) + attn.map(r => r.replace('<rect ', '<rect class="hit" ')).join(''), asRing(attn), 158, 128);
  s += `<text class="lbl-s" x="158" y="${y0 + 2}" text-anchor="middle">attn heads</text>`;
  s += hot('mlp', asFill(mlp) + mlp.map(r => r.replace('<rect ', '<rect class="hit" ')).join(''), asRing(mlp), 321, 128);
  s += `<text class="lbl-s" x="321" y="${y0 + 2}" text-anchor="middle">mlp</text>`;
  s += hot('residual-stream', `<rect class="hit" x="226" y="108" width="28" height="404"/>`, `<rect class="ring" x="228" y="108" width="24" height="404" rx="4"/>`, 240, 128);
  // SAE bubble at mid depth
  const ys = yd(.5);
  s += `<path class="wire" d="M392 ${ys} H430" stroke-dasharray="3 3"/>`;
  s += hot('sae-latent', `<circle cx="470" cy="${ys}" r="34" fill="#0f1510" stroke="#2a3a2d"/><text class="lbl" x="470" y="${ys - 3}" text-anchor="middle">SAE</text><text class="lbl-s" x="470" y="${ys + 11}" text-anchor="middle">latents</text>`,
    `<circle class="ring" cx="470" cy="${ys}" r="37"/>`, 470, ys - 48);
  // weights bracket
  s += hot('weights', `<path d="M48 ${y1} H38 V${y0} H48" fill="none" stroke="#5f725e" stroke-width="1.5"/><rect class="hit" x="16" y="${y1}" width="40" height="${y0 - y1}"/><text class="lbl-s" transform="translate(30 ${(y0 + y1) / 2}) rotate(-90)" text-anchor="middle">weights</text>`,
    `<rect class="ring" x="18" y="${y1 - 4}" width="36" height="${y0 - y1 + 8}" rx="4"/>`, 36, y1 - 14);
  // logits / decoding
  s += hot('logits', `<rect class="blk" x="150" y="62" width="180" height="30" rx="3"/><text class="lbl" x="240" y="81" text-anchor="middle">unembed → logits</text>
    <rect class="blk" x="150" y="16" width="180" height="28" rx="3"/><text class="lbl" x="240" y="34" text-anchor="middle">decode → tokens</text><path class="wire" d="M240 62 V44"/>`,
    `<rect class="ring" x="146" y="12" width="188" height="84" rx="5"/>`, 360, 62);
  s += `<path class="wire" d="M240 108 V92"/>`;
  // prompt
  s += hot('prompt', `<rect class="blk" x="170" y="586" width="140" height="30" rx="3"/><text class="lbl" x="240" y="605" text-anchor="middle">prompt tokens</text>`,
    `<rect class="ring" x="166" y="582" width="148" height="38" rx="5"/>`, 340, 601);
  // vision badge (not a site: a modality shortcut)
  s += `<g class="hot" id="visHot" tabindex="0" role="button" aria-label="Vision-language papers"><rect class="hit" x="16" y="520" width="112" height="100"/><rect class="ring" x="16" y="532" width="112" height="88" rx="5"/><g class="badge" transform="translate(142,601)"><rect x="-17" y="-10" width="34" height="18" rx="9"/><text text-anchor="middle" y="3">0</text></g></g>`;
  // mid-depth band, drawn last as an overlay so it sits above the blocks
  s += `<g pointer-events="none"><rect class="band" x="84" y="${yd(.6)}" width="316" height="${yd(.4) - yd(.6)}" rx="3"/>
    <text x="386" y="${yd(.6) + 12}" text-anchor="end" font-size="10" fill="#e8b549">mid-depth 40–60%</text></g>`;
  $('anatSvg').innerHTML = s;

  $('anatSvg').querySelectorAll('.hot[data-site]').forEach(g => {
    const pick = () => { an.sel = g.dataset.site; renderAnatomy(); };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  const vis = $('visHot');
  const visPick = () => { an.modality = an.modality === 'vl' ? '' : 'vl'; seg($('anatModality'), MOD_OPTS, an.modality, setMod); renderAnatomy(); };
  vis.addEventListener('click', visPick);
  vis.addEventListener('keydown', e => { if (e.key === 'Enter') visPick(); });
  vis.dataset.tip = "<span class='tt'>Vision-language papers</span><br>click to toggle the VL filter";

  seg($('anatStance'), [['', 'all'], ...STANCES.map(s => [s, s])], an.stance, v => { an.stance = v; renderAnatomy(); });
  seg($('anatModality'), MOD_OPTS, an.modality, setMod);
}
const MOD_OPTS = [['', 'all'], ['text', 'text only'], ['vl', 'vision-language']];
const setMod = v => { an.modality = v; renderAnatomy(); };
function renderAnatomy() {
  const pool = anatPool();
  const bySite = count(pool, p => [p.intervention_site]);
  $('anatSvg').querySelectorAll('.hot[data-site]').forEach(g => {
    const n = bySite.get(g.dataset.site) || 0;
    const b = g.querySelector('.badge'); b.querySelector('text').textContent = n; b.classList.toggle('zero', !n);
    g.classList.toggle('sel', g.dataset.site === an.sel);
    g.dataset.tip = `<span class='tt'>${pretty(g.dataset.site)}</span>: ${n} papers`;
  });
  const vlN = PAPERS.filter(p => p.modality !== 'text' && (!an.stance || p.stance.includes(an.stance))).length;
  $('visHot').querySelector('.badge text').textContent = vlN;
  $('visBranch').classList.toggle('dimmed', an.modality === 'text');
  $('visHot').classList.toggle('sel', an.modality === 'vl');

  const ps = pool.filter(p => p.intervention_site === an.sel).sort((a, b) => (b.citations || 0) - (a.citations || 0));
  const fam = [...count(ps, p => [p.method_family]).entries()].sort((a, b) => b[1] - a[1]);
  const filt = [an.stance && `role=${an.stance}`, an.modality && `modality=${an.modality}`].filter(Boolean).join(' ');
  const na = pool.filter(p => p.intervention_site === 'n/a').length;
  $('siteInfo').innerHTML = `<div class="cmd" style="margin-top:0">${cmdLine('inspect', `${an.sel}${filt ? ' ' + filt : ''}`)}</div>
    <h3>${pretty(an.sel)} <span class="note">${ps.length} of ${pool.length} papers</span></h3>
    <p class="desc">${SITE_DESC[an.sel] || ''}</p>
    ${fam.length ? `<div class="hbars" id="siteFam" style="margin-bottom:14px"></div>` : '<p class="note">No papers match these filters.</p>'}
    <div class="panel" style="max-height:330px;overflow:auto"><ul class="plist">${ps.map(plistRow).join('')}</ul></div>
    <p class="note" style="margin-top:8px">Shaded band: the most steerable safety signal sits at mid depth, reported independently for LLMs (${refLink('nanfack-2026-optimal-transport')}), video diffusion (${refLink('kundu-2026-reins')}) and masked diffusion LMs (${refLink('shnaidman-2025-mdlm-steering')}).${na ? ` ${na} analysis-only papers intervene nowhere and are not drawn.` : ''}</p>`;
  if (fam.length) {
    const host = $('siteFam');
    hbars(host, fam.map(([k, v]) => [pretty(k), v, { method_family: k, intervention_site: an.sel }]));
  }
}
const refLink = id => BY_ID[id] ? `<a href="#" data-open="${id}" data-pid="${id}">${esc(shortRef(BY_ID[id]))}</a>` : id;

// ---------------------------------------------------------------- 5. debates
function renderDebates() {
  $('consensus').innerHTML = VIEWSDATA.consensus.map(c => `<li><span class="ck">✓</span><span><b>${c.lead}</b> <span class="bd">${c.body}</span></span></li>`).join('');
  const side = (cls, name, list) => {
    const ps = list.map(x => [BY_ID[x.id], x.note]);
    return `<div class="${cls}"><div class="side"><span>side ${name}</span><span class="pips">${'●'.repeat(ps.length)}</span><span>${ps.length} paper${ps.length > 1 ? 's' : ''}</span></div>` +
      ps.map(([p, note]) => `<button class="chip" data-open="${p.id}" data-pid="${p.id}">${p.central ? '<span class="st">★</span>' : ''}${esc(shortRef(p))}${p.checked ? '<span class="ok">✓</span>' : ''}${note ? `<span class="nt">${esc(note)}</span>` : ''}</button>`).join('') + '</div>';
  };
  $('debates').innerHTML = VIEWSDATA.debates.map((d, i) => `
    <div class="panel debate">
      <div class="panel-h"><span class="q"><span class="n">@@ ${i + 1} @@</span> ${esc(d.question)}</span></div>
      <div class="diff">${side('A', 'A', d.a)}${side('B', 'B', d.b)}</div>
      <div class="cause"><span class="ar">&gt;&gt; likely cause:</span> <b>${d.cause}</b> ${d.cause_detail}${d.cause_refs.length ? ' ' + d.cause_refs.map(refLink).join(' ') : ''}</div>
    </div>`).join('');
}

// ---------------------------------------------------------------- 6. gaps
const GAP_KEY = 'steering-survey.gapOrder.v2';
let gapOrder = [];
function loadGapOrder() {
  const def = [...GAPS.gaps].sort((a, b) => a.proposed_rank - b.proposed_rank).map(g => g.id);
  try {
    const saved = JSON.parse(localStorage.getItem(GAP_KEY) || 'null');
    if (Array.isArray(saved) && saved.length === def.length && def.every(id => saved.includes(id))) return saved;
  } catch (e) { /* storage unavailable */ }
  return def;
}
function saveGapOrder() { try { localStorage.setItem(GAP_KEY, JSON.stringify(gapOrder)); } catch (e) { /* ignore */ } }
const THEME_ALPHA = (n, of) => .10 + .85 * (n / of);
function renderGaps(openIds = new Set()) {
  const byId = Object.fromEntries(GAPS.gaps.map(g => [g.id, g]));
  $('themeKey').innerHTML = '<span class="note">theme strip order:</span>' + THEMES.map((t, i) => `<span>${i + 1}·${pretty(t)}</span>`).join('');
  const moved = gapOrder.some((id, i) => byId[id].proposed_rank !== i + 1);
  $('gapState').textContent = moved ? 'your order differs from the proposed one (saved in this browser)' : 'showing the proposed order';
  $('gapList').innerHTML = gapOrder.map((id, i) => {
    const g = byId[id], ps = g.supporting_papers.map(x => BY_ID[x]).filter(Boolean);
    const strip = THEMES.map(t => {
      const n = ps.filter(p => (p.themes || []).includes(t)).length;
      return `<i style="background:${n ? `rgba(95,224,138,${THEME_ALPHA(n, ps.length).toFixed(2)})` : 'var(--line)'}" data-tip="${esc(`<span class='tt'>${pretty(t)}</span>: ${n} of ${ps.length} supporting papers`)}"></i>`;
    }).join('');
    const ev = g.evidence_density === 'thin' ? '<span class="ev-thin">⚠ thin evidence</span>' : `<span class="ev-moderate">● ${esc(g.evidence_density)} evidence</span>`;
    return `<div class="panel gap${openIds.has(id) ? ' open' : ''}" data-id="${id}">
      <div class="gap-h">
        <span class="rk">#${i + 1}</span>
        <div><div class="gt">${esc(g.title)}</div>
          <div class="meta">${ev}<span>${ps.length} papers</span><span class="strip">${strip}</span>${g.proposed_rank !== i + 1 ? `<span class="moved">proposed #${g.proposed_rank}</span>` : ''}</div></div>
        <div class="mv"><button data-mv="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>▲</button><button data-mv="1" aria-label="Move down" ${i === gapOrder.length - 1 ? 'disabled' : ''}>▼</button></div>
      </div>
      <div class="gap-b">
        <h4>why it is a gap</h4><p>${esc(g.why)}</p>
        <h4>testable experiment</h4><p>${esc(g.testable_experiment)}</p>
        ${g.verification_note ? `<h4>verification note</h4><p>${esc(g.verification_note)}</p>` : ''}
        <h4>derived by</h4><p>${esc(g.derivation)}</p>
        <h4>supporting papers</h4><div>${ps.map(chip).join('')}</div>
      </div></div>`;
  }).join('');
  $('gapList').querySelectorAll('.gap').forEach(el => {
    el.querySelector('.gap-h').addEventListener('click', e => { if (!e.target.closest('.mv')) el.classList.toggle('open'); });
    el.querySelectorAll('[data-mv]').forEach(b => b.addEventListener('click', () => {
      const i = gapOrder.indexOf(el.dataset.id), j = i + +b.dataset.mv;
      [gapOrder[i], gapOrder[j]] = [gapOrder[j], gapOrder[i]]; saveGapOrder();
      const open = new Set([...$('gapList').querySelectorAll('.gap.open')].map(x => x.dataset.id));
      renderGaps(open);
      const moved = $('gapList').querySelector(`[data-id="${el.dataset.id}"] [data-mv="${b.dataset.mv}"]`);
      (moved && !moved.disabled ? moved : $('gapList').querySelector(`[data-id="${el.dataset.id}"] .gt`)).focus?.();
    }));
  });
}
function exportGaps() {
  const out = JSON.parse(JSON.stringify(GAPS));
  out.gaps.forEach(g => g.rank = gapOrder.indexOf(g.id) + 1);
  out.gaps.sort((a, b) => a.rank - b.rank);
  const blob = new Blob([JSON.stringify(out, null, 1) + '\n'], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'gaps.json' });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  cli.print('exported gaps.json with your rank order; replace data/gaps.json with it to commit the ranking');
}

// ---------------------------------------------------------------- 7. explorer
const FACETS = [
  { key: 'method_family', label: 'method family', alias: 'method' },
  { key: 'stance', label: 'role', multi: true, alias: 'role' },
  { key: 'theme', label: 'theme', field: 'themes', multi: true, alias: 'theme' },
  { key: 'intervention_site', label: 'intervenes at', alias: 'site' },
  { key: 'needs_training', label: 'training needed', alias: 'training' },
  { key: 'modality', label: 'modality', alias: 'modality' },
  { key: 'year', label: 'year', alias: 'year' },
  { key: 'evidence_strength', label: 'evidence', alias: 'evidence' },
  { key: 'verified', label: 'verification', alias: 'verified' }
];
const ex = { q: '', sel: {}, sort: 'citations' };
FACETS.forEach(f => ex.sel[f.key] = new Set());
const valuesOf = (p, f) => { const v = p[f.field || f.key]; return v == null ? [] : (Array.isArray(v) ? v : [v]); };
function matches(p, skip) {
  if (ex.q) {
    const hay = [p.id, p.title, p.venue, (p.authors || []).join(' '), (p.models || []).join(' '), (p.benchmarks || []).join(' '), p.headline_result, p.layers].join(' ').toLowerCase();
    if (!ex.q.split(/\s+/).every(t => hay.includes(t))) return false;
  }
  return FACETS.every(f => f.key === skip || !ex.sel[f.key].size || valuesOf(p, f).some(v => ex.sel[f.key].has(v)));
}
function applyFilters(obj) {
  FACETS.forEach(f => ex.sel[f.key].clear()); ex.q = ''; $('search').value = '';
  Object.entries(obj).forEach(([k, v]) => { if (ex.sel[k]) ex.sel[k].add(v); });
}
function renderFacets() {
  $('facetHost').innerHTML = '';
  FACETS.forEach(f => {
    const pool = PAPERS.filter(p => matches(p, f.key));
    const counts = new Map();
    PAPERS.forEach(p => valuesOf(p, f).forEach(v => counts.set(v, 0)));
    pool.forEach(p => valuesOf(p, f).forEach(v => counts.set(v, counts.get(v) + 1)));
    const box = document.createElement('div'); box.className = 'facet';
    box.innerHTML = `<h2>${f.label}</h2>`;
    const entries = [...counts.entries()];
    entries.sort(f.key === 'year' ? (a, b) => b[0] - a[0] : (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
    entries.forEach(([val, n]) => {
      const id = `fx-${f.key}-${val}`.replace(/\W+/g, '-');
      const lab = document.createElement('label');
      lab.className = 'facet-opt' + (n ? '' : ' zero'); lab.htmlFor = id;
      lab.innerHTML = `<input type="checkbox" id="${id}" ${ex.sel[f.key].has(val) ? 'checked' : ''}><span>${esc(pretty(val))}</span><span class="n">${n}</span>`;
      lab.querySelector('input').addEventListener('change', e => { e.target.checked ? ex.sel[f.key].add(val) : ex.sel[f.key].delete(val); renderExplorer(); });
      box.appendChild(lab);
    });
    $('facetHost').appendChild(box);
  });
}
function card(p) {
  return `<article class="card">
    <h3>${p.central ? '<span style="color:var(--amber)">★</span> ' : ''}<button data-open="${p.id}">${esc(p.title)}</button></h3>
    <div class="mt">${esc(firstAuthor(p))} · ${p.year} · ${esc(p.venue || 'preprint')} · ${p.citations ?? 0} citations${p.checked ? ' · <span class="ok">✓ checked vs. source</span>' : ''}</div>
    <p class="res">${esc(p.headline_result)}</p>
    <div class="tags">${(p.stance || []).map(s => `<span class="tag st st-${s}">${pretty(s)}</span>`).join('')}
      <span class="tag">${pretty(p.method_family)}</span><span class="tag">${pretty(p.intervention_site)}</span>
      <span class="tag">${pretty(p.modality)}</span>${p.evidence_strength !== 'empirical' ? `<span class="tag">${pretty(p.evidence_strength)}</span>` : ''}</div>
  </article>`;
}
function renderExplorer() {
  const hits = PAPERS.filter(p => matches(p));
  const dir = { citations: (a, b) => (b.citations || 0) - (a.citations || 0), year: (a, b) => b.year - a.year || (b.citations || 0) - (a.citations || 0),
    'year-asc': (a, b) => a.year - b.year || (b.citations || 0) - (a.citations || 0), title: (a, b) => a.title.localeCompare(b.title) }[ex.sort];
  hits.sort(dir);
  $('count').textContent = `${hits.length} ${hits.length === 1 ? 'paper' : 'papers'}`;
  $('countNote').textContent = hits.length === PAPERS.length ? '' : `of ${PAPERS.length}`;
  $('results').innerHTML = hits.length ? hits.map(card).join('') : '<p class="empty">find: no papers match these filters</p>';
  renderFacets();
}

// ---------------------------------------------------------------- command line
const cli = {
  hist: [], hi: 0,
  print(msg, cls = '') { const o = $('cliOut'); o.innerHTML += `<div class="${cls}">${msg}</div>`; o.scrollTop = o.scrollHeight; },
  clear() { $('cliOut').innerHTML = ''; }
};
const HELP = [
  'help                 this list',
  'ls                   list views',
  'cd <view|1-7>        switch view            e.g. cd gaps',
  'grep <text>          search papers          e.g. grep circuit breakers',
  'open <id|title>      open a paper record    e.g. open arditi',
  'filter <facet>=<v>   filter the explorer    e.g. filter role=attack',
  '                     facets: ' + FACETS.map(f => f.alias).join(', '),
  'gaps                 show the ranked gaps',
  'crt                  toggle scanlines',
  'clear                clear this output',
  'keys: 1-7 views · / focus here · ↑↓ history · tab completes · q/Esc closes a record'
];
function runCmd(raw) {
  const line = raw.trim(); if (!line) return;
  cli.hist.push(line); cli.hi = cli.hist.length;
  cli.print(`$ ${esc(line)}`, 'echo');
  const [cmd, ...rest] = line.split(/\s+/); const arg = rest.join(' ');
  switch (cmd.toLowerCase()) {
    case 'help': case '?': cli.print(esc(HELP.join('\n'))); break;
    case 'ls': cli.print(VIEWS.map(([v], i) => `${i + 1}  ${v}/`).join('\n')); break;
    case 'cd': case 'view': {
      const v = /^\d$/.test(arg) ? (VIEWS[+arg - 1] || [])[0] : VIEWS.find(([x]) => x.startsWith(arg.toLowerCase()))?.[0];
      v ? (show(v), scrollTo({ top: 0 })) : cli.print(`cd: no such view: ${esc(arg)}`, 'e'); break;
    }
    case 'gaps': show('gaps'); break;
    case 'grep': case 'find': case 'search':
      applyFilters({}); ex.q = arg.toLowerCase(); $('search').value = arg; show('papers'); renderExplorer();
      cli.print(`grep: ${PAPERS.filter(p => matches(p)).length} papers match "${esc(arg)}"`); break;
    case 'open': case 'less': case 'cat': {
      const q = arg.toLowerCase();
      const hits = PAPERS.filter(p => p.id.startsWith(q)).concat(PAPERS.filter(p => !p.id.startsWith(q) && (p.id.includes(q) || p.title.toLowerCase().includes(q))));
      if (!q || !hits.length) cli.print(`open: no paper matches "${esc(arg)}"`, 'e');
      else { openPaper(hits[0].id); if (hits.length > 1) cli.print(`opened ${hits[0].id}; also matched: ${hits.slice(1, 6).map(p => p.id).join(', ')}${hits.length > 6 ? ' …' : ''}`); }
      break;
    }
    case 'filter': {
      const m = arg.match(/^(\w+)\s*=\s*(.+)$/);
      const f = m && FACETS.find(x => x.alias === m[1].toLowerCase() || x.key === m[1]);
      if (!f) { cli.print('filter: usage filter <facet>=<value>; facets: ' + FACETS.map(x => x.alias).join(', '), 'e'); break; }
      const want = m[2].toLowerCase();
      const vals = [...new Set(PAPERS.flatMap(p => valuesOf(p, f)))];
      const v = vals.find(x => String(x).toLowerCase() === want) ?? vals.find(x => String(x).toLowerCase().startsWith(want) || pretty(x).toLowerCase().startsWith(want));
      if (v == null) { cli.print(`filter: ${f.alias} has no value "${esc(m[2])}"; try: ${vals.map(esc).join(', ')}`, 'e'); break; }
      ex.sel[f.key].add(v); show('papers'); renderExplorer();
      cli.print(`filter: ${f.alias}=${esc(v)} → ${PAPERS.filter(p => matches(p)).length} papers`); break;
    }
    case 'crt': document.body.classList.toggle('crt'); cli.print('crt ' + (document.body.classList.contains('crt') ? 'on' : 'off')); break;
    case 'clear': cli.clear(); break;
    default: cli.print(`${esc(cmd)}: command not found. type help`, 'e');
  }
}
function completions(v) {
  const words = v.split(/\s+/);
  if (words.length <= 1) return ['help', 'ls', 'cd', 'grep', 'open', 'filter', 'gaps', 'crt', 'clear'].filter(c => c.startsWith(words[0])).map(c => c + ' ');
  const [c, a] = [words[0], words.slice(1).join(' ')];
  if (c === 'cd') return VIEWS.map(x => x[0]).filter(x => x.startsWith(a)).map(x => 'cd ' + x);
  if (c === 'open') return PAPERS.map(p => p.id).filter(x => x.startsWith(a)).slice(0, 30).map(x => 'open ' + x);
  if (c === 'filter') return FACETS.map(f => f.alias + '=').filter(x => x.startsWith(a)).map(x => 'filter ' + x);
  return [];
}
function bindCli() {
  const inp = $('cliIn');
  $('cliForm').addEventListener('submit', e => { e.preventDefault(); runCmd(inp.value); inp.value = ''; });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && cli.hi > 0) { inp.value = cli.hist[--cli.hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { cli.hi = Math.min(cli.hist.length, cli.hi + 1); inp.value = cli.hist[cli.hi] || ''; e.preventDefault(); }
    else if (e.key === 'Tab') {
      e.preventDefault();
      const c = completions(inp.value);
      if (c.length === 1) inp.value = c[0];
      else if (c.length > 1) {
        let pre = c[0]; c.forEach(x => { while (!x.startsWith(pre)) pre = pre.slice(0, -1); });
        if (pre.length > inp.value.length) inp.value = pre; else cli.print(esc(c.slice(0, 12).join('   ')) + (c.length > 12 ? ' …' : ''));
      }
    } else if (e.key === 'Escape') inp.blur();
  });
}

// ---------------------------------------------------------------- keys + hero
function bindKeys() {
  document.addEventListener('keydown', e => {
    const typing = /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
    if ((e.key === 'Escape' || (e.key === 'q' && !typing)) && $('drawer').classList.contains('on')) { closePaper(); return; }
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[1-7]$/.test(e.key)) { show(VIEWS[+e.key - 1][0]); scrollTo({ top: 0 }); }
    else if (e.key === '/') { e.preventDefault(); $('cliIn').focus(); }
    else if (e.key === '?') { runCmd('help'); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && document.activeElement.getAttribute('role') === 'tab') {
      const i = VIEWS.findIndex(v => v[0] === current) + (e.key === 'ArrowRight' ? 1 : -1);
      const v = VIEWS[(i + VIEWS.length) % VIEWS.length][0]; show(v); $('tab-' + v).focus();
    }
  });
  $('scrim').addEventListener('click', closePaper);
  $('drawerClose').addEventListener('click', closePaper);
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); closePaper(); show(g.dataset.goto); scrollTo({ top: 0 }); }
  });
  addEventListener('hashchange', () => show(location.hash.replace(/^#\/?/, '').split('/')[0], false));
}
function typeHero() {
  const text = 'cat README.md';
  const el = $('typed');
  if (REDUCED) { el.textContent = text; return; }
  let i = 0; const t = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t); }, 55);
}

// ---------------------------------------------------------------- boot
Promise.all(['data/papers.json', 'data/gaps.json', 'data/views.json'].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); })))
  .then(([papers, gaps, views]) => {
    PAPERS = (papers.papers || []).map(p => Object.assign(p, { verified: p.verification ? p.verification.status : 'unchecked', checked: !!p.verification && p.verification.status === 'abstract-verified' }));
    BY_ID = Object.fromEntries(PAPERS.map(p => [p.id, p]));
    GAPS = gaps; VIEWSDATA = views;
    if (PAPERS.some(p => p.id.startsWith('fixture-'))) $('fixtureBanner').classList.add('on');
    tip.el = $('tip');
    buildTabs(); bindTips(); bindKeys(); bindCli(); typeHero();

    renderOverview();
    seg($('colSeg'), Object.entries(COLS).map(([k, c]) => [k, c.label]), tx.col, v => { tx.col = v; tx.sel = null; $('cellPanel').hidden = true; $('cellCmd').innerHTML = ''; renderTaxonomy(); });
    seg($('normSeg'), [['count', 'count'], ['share', '% of row']], tx.norm, v => { tx.norm = v; renderTaxonomy(); });
    renderTaxonomy();
    renderTimeline();
    buildAnatomy(); renderAnatomy();
    renderDebates();
    gapOrder = loadGapOrder(); renderGaps();
    $('gapExport').addEventListener('click', exportGaps);
    $('gapReset').addEventListener('click', () => { try { localStorage.removeItem(GAP_KEY); } catch (e) { } gapOrder = loadGapOrder(); renderGaps(); });
    $('gapExpand').addEventListener('click', () => {
      const all = $('gapList').querySelectorAll('.gap'); const open = [...all].some(g => !g.classList.contains('open'));
      all.forEach(g => g.classList.toggle('open', open)); $('gapExpand').textContent = open ? 'collapse all' : 'expand all';
    });
    $('search').addEventListener('input', e => { ex.q = e.target.value.trim().toLowerCase(); renderExplorer(); });
    $('sort').addEventListener('change', e => { ex.sort = e.target.value; renderExplorer(); });
    $('reset').addEventListener('click', () => { applyFilters({}); renderExplorer(); });

    const [v, pid] = location.hash.replace(/^#\/?/, '').split('/');
    show(v || 'overview', false);
    if (pid && BY_ID[pid]) openPaper(pid);
    cli.print(`loaded ${PAPERS.length} papers · ${GAPS.gaps.length} gaps · ${VIEWSDATA.debates.length} debates. type help`);
  })
  .catch(err => {
    document.querySelector('.hero').insertAdjacentHTML('beforeend', `<p class="fixture-banner on">Could not load data (${esc(err.message)}). Serve over HTTP, not file://.</p>`);
    console.error(err);
  });
