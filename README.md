# Steering Methods for AI Safety — literature survey

A data-driven survey of inference-time and representation-level steering for refusal behaviour and
harm prevention in LLMs and vision-language models.

| File | What it is |
|---|---|
| `survey.md` | The written survey: executive summary, taxonomy, thematic sections, consensus vs. disagreements, gaps, reading list, full references |
| `data/papers.json` | 146 paper records, one per paper — the source of truth for the page |
| `data/gaps.json` | Research gaps, kept separate so they can be re-ranked or rewritten without regenerating anything else |
| `data/schema.json` | JSON Schema for a paper record |
| `data/papers.sample.json` | Hand-written fixtures used to validate the schema and renderer; not real papers |
| `index.html` + `assets/` | Faceted paper explorer, zero build step |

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

## Still to do

Phase 2 of the page: taxonomy matrix (method × intervention site), timeline, an intervention-site
diagram of the transformer, a consensus-vs-disagreement view, and a gaps panel rendered from
`data/gaps.json`.
