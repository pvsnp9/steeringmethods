# Steering Methods for AI Safety — literature survey

A data-driven survey of inference-time and representation-level steering for refusal behaviour and
harm prevention in LLMs and vision-language models.

**Live site:** https://pvsnp9.github.io/steeringmethods/

| File | What it is |
|---|---|
| `survey.md` | The written survey: executive summary, taxonomy, thematic sections, consensus vs. disagreements, gaps, reading list, full references |
| `data/papers.json` | 147 paper records, one per paper — the source of truth for the page |
| `data/gaps.json` | Research gaps, kept separate so they can be re-ranked or rewritten without regenerating anything else |
| `data/views.json` | Summary, taxonomy, consensus and debates for the page — generated from `survey.md` by `tools/build_views.py`; do not edit by hand |
| `data/schema.json` | JSON Schema for a paper record |
| `data/papers.sample.json` | Hand-written fixtures used to validate the schema and renderer; not real papers |
| `index.html` + `assets/` | The interactive page (terminal theme), zero build step |
| `tools/build_views.py` | Regenerates `data/views.json`; fails if a debate names a paper that is not in the corpus |

## Provenance

Records were built from Consensus search results on 2026-12-18 (22 searches). `get_full_text` and
`get_citations` were refused on this account — both require a paid Consensus plan — so **every field
is derived from abstracts only** and `full_text_verified` is `false` on every record. Verify specific
figures before citing them.

## Running the page

GitHub Pages serves it as-is from the repository root. Locally:

```bash
python3 -m http.server 4173 -d .
```

Then open http://127.0.0.1:4173/ . It must be served over HTTP — `file://` blocks the `fetch` of
`data/papers.json`.

> On macOS, serving from a folder under `~/Documents` can fail with `PermissionError` unless the
> interpreter has Files & Folders access. Starting the server from another directory with
> `-d <absolute path>` avoids it.

## Adding a paper

Append a record to `data/papers.json` following `data/schema.json`. The page picks it up on reload;
no build, no HTML edits. Keep `url` exactly as the search tool returned it.

## Scope

Refusal and harm prevention only. Truthfulness and hallucination steering (ACT, TruthX, DoLa,
Truth Forest, hallucination-detection probing) is deliberately out of scope — see the scope boundary
note in `survey.md`. ITI and Geometry of Truth are kept as methodological ancestors.

## The page

Seven views, switched with the tabs or keys `1`–`7`:

| View | What it shows |
|---|---|
| overview | Corpus stats, the executive summary, papers by year and by method family |
| taxonomy | Method family × role / site / training / modality / theme / year heatmap; empty cells are hatched; click a cell to list its papers |
| timeline | A `git log --graph` of milestone papers (reading list + ≥500 citations), and a one-square-per-paper chart by family and year with role highlighting |
| anatomy | A schematic transformer with each intervention site's paper count, filterable by role and modality |
| debates | Points of consensus, and each open disagreement as a side-by-side diff with its likely cause |
| gaps | The ranked gaps. Reorder with the arrows (saved in the browser); **export gaps.json** writes the file with `rank` filled in |
| papers | The faceted explorer |

Click any paper anywhere to open its full record. The command line at the bottom (`/` to focus)
takes `help`, `grep <text>`, `open <id or title>`, `filter role=attack`, `cd <view>`, `crt`.

After editing sections 1, 2 or 4 of `survey.md`, regenerate the page data:

```bash
python3 -I tools/build_views.py
```

## Verification status

Twelve records were checked on 2026-12-18 — the ten reading-list papers, Labunets 2026 (the keystone of gap 1) and Russinovich 2025 (Crescendo). A thirteenth, Templeton 2024 (Scaling Monosemanticity), had only its metadata checked; Consensus had returned the wrong year (2026) and venue (arXiv), now corrected. The ten reading-list papers were checked against their canonical pages (arXiv API by
title, ACL Anthology, publisher DOI). Titles, author counts, venues and every recorded claim held.
Three corrections came out of it:

- **CAST** is ICLR 2025 **Spotlight**, not a plain ICLR paper.
- **Tan et al.** qualify the spurious-bias claim with "depending on the concept"; the qualifier had
  been dropped.
- **SteerScope**'s prompting comparison and its no-method finding are separate clauses in the
  abstract; the record had merged them.

The bigger finding is that **none of the ten abstracts names any model**. Model names previously in
those records were inferences and have been removed. A corpus audit flags 64 of the 134 unverified
records as carrying only generic model placeholders. Filter the page by Verification → "Not checked"
to see them, and treat their `models` field as unconfirmed.
