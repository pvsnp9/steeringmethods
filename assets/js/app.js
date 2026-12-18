'use strict';

const FACETS = [
  { key: 'method_family',     label: 'Method family' },
  { key: 'stance',            label: 'Role',           multi: true },
  { key: 'theme',             label: 'Theme',          field: 'themes', multi: true },
  { key: 'intervention_site', label: 'Intervenes at' },
  { key: 'needs_training',    label: 'Training needed' },
  { key: 'modality',          label: 'Modality' },
  { key: 'evidence_strength', label: 'Evidence' },
  { key: 'verified',          label: 'Verification' }
];

const PRETTY = {
  'activation-steering': 'Activation steering',
  'refusal-direction': 'Refusal direction',
  'repe': 'Representation engineering',
  'iti': 'Inference-time intervention',
  'sae-steering': 'SAE feature steering',
  'conditional-steering': 'Conditional steering',
  'representation-rerouting': 'Representation rerouting',
  'decoding-time': 'Decoding-time steering',
  'probing-analysis': 'Probing / analysis',
  'finetuning-baseline': 'Fine-tuning (baseline)',
  'residual-stream': 'Residual stream',
  'attention-head': 'Attention heads',
  'mlp': 'MLP',
  'sae-latent': 'SAE latent',
  'logits': 'Logits',
  'weights': 'Weights',
  'vision-language': 'Vision-language',
  'both': 'Text + vision-language',
  'none': 'None (inference-time)',
  'lightweight': 'Lightweight',
  'full': 'Full fine-tuning',
  'vs-finetuning': 'Vs. fine-tuning',
  'tradeoffs': 'Trade-offs',
  'n/a': 'n/a',
  'abstract-verified': 'Checked vs. source',
  'unchecked': 'Not checked'
};
const pretty = v => PRETTY[v] || (v ? v[0].toUpperCase() + v.slice(1) : '');

let PAPERS = [];
const state = { q: '', sel: {}, sort: 'citations' };
FACETS.forEach(f => state.sel[f.key] = new Set());

const valuesOf = (p, f) => {
  const v = p[f.field || f.key];
  return v == null ? [] : (Array.isArray(v) ? v : [v]);
};

function matches(p, skip) {
  if (state.q) {
    const hay = [p.title, p.venue, (p.authors || []).join(' '), (p.models || []).join(' '),
                 (p.benchmarks || []).join(' '), p.headline_result, p.layers]
                 .join(' ').toLowerCase();
    if (!state.q.split(/\s+/).every(t => hay.includes(t))) return false;
  }
  return FACETS.every(f => {
    if (f.key === skip) return true;
    const sel = state.sel[f.key];
    if (!sel.size) return true;
    return valuesOf(p, f).some(v => sel.has(v));
  });
}

function renderFacets() {
  const host = document.getElementById('facetHost');
  host.innerHTML = '';
  FACETS.forEach(f => {
    // counts computed with this facet's own selection relaxed, so options stay reachable
    const pool = PAPERS.filter(p => matches(p, f.key));
    const counts = new Map();
    pool.forEach(p => valuesOf(p, f).forEach(v => counts.set(v, (counts.get(v) || 0) + 1)));
    PAPERS.forEach(p => valuesOf(p, f).forEach(v => { if (!counts.has(v)) counts.set(v, 0); }));
    if (!counts.size) return;

    const box = document.createElement('div');
    box.className = 'facet';
    box.innerHTML = `<h2>${f.label}</h2>`;
    [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])))
      .forEach(([val, n]) => {
        const id = `${f.key}--${val}`.replace(/\W+/g, '-');
        const lab = document.createElement('label');
        lab.className = 'facet-opt' + (n ? '' : ' zero');
        lab.htmlFor = id;
        lab.innerHTML =
          `<input type="checkbox" id="${id}" ${state.sel[f.key].has(val) ? 'checked' : ''}>` +
          `<span>${pretty(val)}</span><span class="n">${n}</span>`;
        lab.querySelector('input').addEventListener('change', e => {
          e.target.checked ? state.sel[f.key].add(val) : state.sel[f.key].delete(val);
          render();
        });
        box.appendChild(lab);
      });
    host.appendChild(box);
  });
}

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function card(p) {
  const stance = (p.stance || []).map(s => `<span class="tag ${s}">${pretty(s)}</span>`).join('');
  const models = (p.models || []).slice(0, 4)
    .map(m => `<span class="tag mono neutral">${esc(m)}</span>`).join('');
  const more = (p.models || []).length > 4
    ? `<span class="tag neutral">+${p.models.length - 4} more</span>` : '';
  const bench = (p.benchmarks || [])
    .map(b => `<span class="tag neutral">${esc(b)}</span>`).join('');

  return `<article class="card">
    <h3>${p.central ? '<span class="star" title="Reading list">★</span> ' : ''}<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a></h3>
    <div class="meta">
      ${esc((p.authors || [])[0] || 'Unknown')}${(p.authors || []).length > 1 ? ' et al.' : ''}
      <span class="dot">·</span>${esc(p.year)}
      <span class="dot">·</span>${esc(p.venue || 'preprint')}
      ${p.citations != null ? `<span class="dot">·</span>${p.citations} citations` : ''}
      ${p.verified === 'abstract-verified' ? '<span class="dot">·</span><span class="ok">checked vs. source</span>' : ''}
    </div>
    ${p.headline_result ? `<p class="result">${esc(p.headline_result)}</p>` : ''}
    ${p.caveats ? `<p class="caveat"><b>Scope:</b> ${esc(p.caveats)}</p>` : ''}
    ${p.models_note ? `<p class="caveat"><b>Models:</b> ${esc(p.models_note)}</p>` : ''}
    ${p.verification ? `<p class="caveat verified"><b>Verified ${esc(p.verification.date)}:</b> ${esc(p.verification.notes || '')}</p>` : ''}
    <div class="tags">
      ${stance}
      <span class="tag neutral">${pretty(p.method_family)}</span>
      <span class="tag neutral">${pretty(p.intervention_site)}${p.layers ? ' · ' + esc(p.layers) : ''}</span>
      <span class="badge-ev ${p.evidence_strength}">${pretty(p.evidence_strength)}</span>
      ${models}${more}${bench}
    </div>
  </article>`;
}

function render() {
  const hits = PAPERS.filter(p => matches(p));
  const dir = { 'citations': (a, b) => (b.citations || 0) - (a.citations || 0),
                'year': (a, b) => b.year - a.year,
                'year-asc': (a, b) => a.year - b.year,
                'title': (a, b) => a.title.localeCompare(b.title) }[state.sort];
  hits.sort(dir);

  document.getElementById('count').textContent =
    `${hits.length} ${hits.length === 1 ? 'paper' : 'papers'}`;
  document.getElementById('countNote').textContent =
    hits.length === PAPERS.length ? '' : `of ${PAPERS.length}`;
  document.getElementById('results').innerHTML =
    hits.length ? hits.map(card).join('')
                : '<p class="empty">No papers match these filters.</p>';
  renderFacets();
}

document.getElementById('search').addEventListener('input', e => {
  state.q = e.target.value.trim().toLowerCase(); render();
});
document.getElementById('sort').addEventListener('change', e => {
  state.sort = e.target.value; render();
});
document.getElementById('reset').addEventListener('click', () => {
  state.q = ''; document.getElementById('search').value = '';
  FACETS.forEach(f => state.sel[f.key].clear()); render();
});

fetch('data/papers.json')
  .then(r => r.json())
  .then(d => {
    PAPERS = (d.papers || []).map(p => Object.assign(p, {
      verified: p.verification ? p.verification.status : 'unchecked'
    }));
    if (PAPERS.some(p => p.id.startsWith('fixture-')))
      document.getElementById('fixtureBanner').classList.add('on');
    render();
  })
  .catch(err => {
    document.getElementById('results').innerHTML =
      '<p class="empty">Could not load <code>data/papers.json</code>. Serve over HTTP, not file://.</p>';
    console.error(err);
  });
