# Steering Methods for AI Safety

A literature survey of steering methods for refusal and harm prevention in LLMs and
vision-language models, with an interactive page.

**Live site:** https://pvsnp9.github.io/steeringmethods/

## Contents

- `survey.md`: the written survey, from the executive summary to the full reference list
- `data/papers.json`: one record per paper (147), which the page reads from
- `data/gaps.json`: the research gaps, kept separate so they can be re-ranked
- `data/views.json`: page data generated from `survey.md`
- `index.html` and `assets/`: the page itself, with no build step
- `tools/build_views.py`: regenerates `data/views.json`

## Scope

Refusal and harm prevention only. Truthfulness and hallucination steering is out of scope; see the
scope note at the top of `survey.md`.

## Evidence

Paper summaries are taken from abstracts, and every record has been checked against the paper's
published abstract (arXiv, ACL Anthology, OpenAlex or Crossref). Claims have not been checked against
full texts. Where an abstract does not name the models tested, the record says so.

## Updating

To add a paper, append a record to `data/papers.json` that follows `data/schema.json`. After editing
sections 1, 2 or 4 of `survey.md`, regenerate the page data:

```bash
python3 -I tools/build_views.py
```
