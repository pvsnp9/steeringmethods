"""Build data/views.json (summary, consensus, debates) from survey.md.

Run after editing survey.md sections 1 or 4:  python3 -I tools/build_views.py
Every paper a debate names must resolve to an id in data/papers.json; the script
fails loudly otherwise, so the page can never link to a paper that is not in the corpus.
"""
import io, json, re, sys

ROOT = __file__.rsplit('/tools/', 1)[0]
survey = io.open(ROOT + '/survey.md', encoding='utf-8').read()
ids = {p['id'] for p in json.load(io.open(ROOT + '/data/papers.json'))['papers']}

def section(start, end):
    a = survey.index(start); b = survey.index(end, a)
    return survey[a + len(start):b]

def md_inline(s):
    s = re.sub(r'\s+', ' ', s).strip()
    s = s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'\*(.+?)\*', r'<i>\1</i>', s)
    return re.sub(r'`(.+?)`', r'<code>\1</code>', s)

# --- executive summary bullets: "- **lead** body" ---
summary = []
for item in re.split(r'\n- ', '\n' + section('## 1. Executive summary', '\n---').strip())[1:]:
    m = re.match(r'\*\*(.+?)\*\*\s*(.*)', item.strip(), re.S)
    summary.append({'lead': md_inline(m.group(1)), 'body': md_inline(m.group(2))})

# --- consensus: numbered list ---
cons_txt = section('### Consensus', '### Open disagreements')
consensus = []
for item in re.split(r'\n\d+\. ', '\n' + cons_txt.strip())[1:]:
    m = re.match(r'\*\*(.+?)\*\*\s*(.*)', item.strip(), re.S)
    consensus.append({'lead': md_inline(m.group(1)), 'body': md_inline(m.group(2))})

# --- debates table. Names in the survey are "Surname YYYY (note)"; resolve by hand-checked map. ---
NAME = {
  'Arditi 2024': 'arditi-2024-refusal-direction', 'Shnaidman 2025': 'shnaidman-2025-mdlm-steering',
  'Wollschläger 2025': 'wollschlager-2025-concept-cones', 'Piras 2026': 'piras-2026-som',
  'Hildebrandt 2025': 'hildebrandt-2025-nonlinear', 'Braun 2025': 'braun-2025-unreliability',
  'Bhattarai 2026': 'bhattarai-2026-signatures', 'Bas & Novak 2025': 'bas-2025-what-can-we-steer',
  'Nanfack 2026': 'nanfack-2026-optimal-transport', 'Chen 2025': 'chen-2025-safety-neurons',
  'Cakar 2026': 'cakar-2026-activation-guided-gcg', 'Ponkshe 2026': 'ponkshe-2026-not-linearly-distinct',
  'Assogba 2026': 'assogba-2026-cc-delta', 'Arad 2025': 'arad-2025-sae-feature-selection',
  'Yeon 2025': 'yeon-2025-gsae', "O'Brien 2024": 'obrien-2024-sae-refusal',
  'Sprejer 2026': 'sprejer-2026-performance-gap', 'Ronge 2026': 'ronge-2026-coffee-coffins',
  'Rimsky 2024': 'rimsky-2024-caa', 'Jin 2026': 'jin-2026-flas', 'Yang 2026': 'yang-2026-steerscope',
  "D'Incà 2026": 'dinca-2026-mars', 'Li 2026': 'li-2026-vlm-safety-neurons',
  'Mukhametgali 2026': 'mukhametgali-2026-modality-cones', 'Phute 2025': 'phute-2025-visor',
  'Zhang 2026': 'zhang-2026-steerprobe', 'Mishra 2026': 'mishra-2026-non-surjective',
}
CAUSE_REFS = {  # papers named inside the "likely cause" column
  'Wang 2026: safety-alignment': 'wang-2026-steering-dimensionality',
  'Wang 2026 shows interpretability': 'wang-2026-interpretability-utility',
}

def side(cell):
    out = []
    for part in re.split(r';\s*', cell.strip()):
        m = re.match(r"(.+?\d{4})\s*(?:\((.+)\))?$", part.strip())
        if not m: sys.exit(f'unparsed debate cell: {part!r}')
        key = m.group(1).strip()
        if key not in NAME: sys.exit(f'no id for {key!r}')
        out.append({'id': NAME[key], 'label': key, 'note': m.group(2) or ''})
    return out

debates = []
rows = [l for l in section('### Open disagreements', '\n---').splitlines() if l.startswith('|')][2:]
for r in rows:
    q, a, b, cause = [c.strip() for c in r.strip('|').split('|')]
    m = re.match(r'\*\*(.+?)\*\*\s*(.*)', cause)
    refs = [v for k, v in CAUSE_REFS.items() if k in cause]
    debates.append({'question': q, 'a': side(a), 'b': side(b),
                    'cause': md_inline(m.group(1)), 'cause_detail': md_inline(m.group(2)),
                    'cause_refs': refs})

bad = [x['id'] for d in debates for x in d['a'] + d['b'] if x['id'] not in ids] + \
      [i for d in debates for i in d['cause_refs'] if i not in ids]
if bad: sys.exit(f'ids not in corpus: {bad}')

# --- taxonomy table (section 2) -> keyed by method_family ---
FAM = ['activation-steering', 'refusal-direction', 'repe', 'iti', 'sae-steering', 'conditional-steering',
       'representation-rerouting', 'decoding-time', 'probing-analysis', 'finetuning-baseline']
trows = [l for l in section('## 2. Taxonomy of steering methods for safety', '\n---').splitlines()
         if l.startswith('|')][2:]
if len(trows) != len(FAM): sys.exit(f'taxonomy rows {len(trows)} != {len(FAM)}')
taxonomy = {}
for key, r in zip(FAM, trows):
    name, site, train, use, papers = [c.strip() for c in r.strip('|').split('|')]
    taxonomy[key] = {'name': md_inline(name.strip('*')), 'site': md_inline(site), 'training': md_inline(train),
                     'use': md_inline(use), 'papers': md_inline(papers)}

out = {'_comment': 'Generated by tools/build_views.py from survey.md sections 1 and 4. Do not edit by hand.',
       'summary': summary, 'taxonomy': taxonomy, 'consensus': consensus, 'debates': debates}
io.open(ROOT + '/data/views.json', 'w', encoding='utf-8').write(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
print(f'summary {len(summary)} | taxonomy {len(taxonomy)} | consensus {len(consensus)} | debates {len(debates)} | all ids resolve')
