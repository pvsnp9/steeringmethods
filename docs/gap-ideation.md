# Research Ideation Session: Gaps in Steering Methods for AI Safety

*Recreated 2026-12-18 using `deep-reading-analyst` (Part 0) and `research-ideation` (Parts 1–2),
over the 146-paper corpus in `data/papers.json`. Replaces the first-pass gaps of the same date.*

---

## Part 0 — Deep reading of the corpus (deep-reading-analyst)

### SCQA of the field as the corpus presents it

- **Situation.** Low-dimensional activation directions give cheap, causal control over refusal.
  Thirteen method families have been built on that premise in three years.
- **Complication.** The same corpus shows the control is symmetric (every defense handle is an
  attack handle), the measurements are partly artifactual (coherence collapse scored as attack
  success; a hidden third axis behind two-axis Pareto fronts), and the geometric premise itself may
  be a property of the *alignment data* rather than of models.
- **Question.** Which of the field's findings are facts about models, which are facts about
  training data, and which are facts about measurement?
- **Answer (the corpus's, implicit).** Unresolved — and the three possibilities assign the same
  observations to different causes. That unresolved attribution is where the gaps live.

### Tension map (systems pass)

| # | Tension | Poles |
|---|---|---|
| T1 | One direction vs. many | Arditi; Shnaidman ↔ Wollschläger; Piras; Joad (Wang 2026 reconciles: *which* refusal) |
| T2 | Control knob = attack surface | AlphaSteer/CAST ↔ Rogue Scalpel; Steering Externalities; CAA audit (±57/−50% ASR) |
| T3 | Over-refusal fix ↔ jailbreak robustness | SCANS/ELS ↔ Goyal & Daumé's robustness-specificity result |
| T4 | Harmfulness (robust, "knows") ↔ refusal (brittle, "acts") | Zhao; Kwon prefill probe 0.91–0.98; Aziz cross-lingual ↔ every refusal-gated defense |
| T5 | Localized ↔ distributed safety | Nanfack 40–60% depth; Chen ~5% neurons ↔ Cakar global; Ponkshe entangled |
| T6 | Hardening ↔ steerability | Labunets: diverse refusal starts raise stable rank *against ablation* ↔ conditional steering needs a low-rank handle |
| T7 | Steering ≡ weight updates (first order) ↔ different lifecycle | Adila equivalence ↔ Glass: behaviour restored under SFT while the edit persists |
| T8 | White-box results ↔ black-box threats | Mishra non-surjectivity ↔ VISOR steering image; SteerProbe output-only bypass |
| T9 | Text safety ~5 dims ↔ visual ≥50 | Li et al. across 10 VLMs; cause (data vs. architecture) unattributed |
| T10 | Multi-turn signal grows ↔ multi-turn defenses fail | Husieva: separability *rises* across turns ↔ Bullwinkel: circuit breakers miss it |

**Reinforcing loop** (systems): better steering methods → shared vectors and datasets → larger
attack surface (poisoning, compiled backdoors, externalities) → more defenses → more steering
methods. The loop never leaves the refusal handle. **Leverage points:** (a) move the defense off
the refusal representation entirely (T4); (b) change the geometry upstream, at training time (T6).

### Inversion — pre-mortem of the research program

How does "steering for safety" fail as a field by 2029?

1. The geometry literature turns out to have been measuring RLHF data style (T6 generalized) —
   every "direction count" dispute dissolves into a dataset property nobody controlled for.
2. A fraction of published attack ASR was incoherence scored as harm (Luo; Dang) — the attack
   literature partially deflates on re-scoring.
3. White-box fragility results drove policy, while the attacks that transfer (input-channel) were
   under-studied (T8).
4. Deployed mitigations were tuned on two axes and quietly gave back robustness on the third (T3).
5. Shipped steering decayed under routine fine-tuning with no audit signal, because audits checked
   weights, not behaviour (T7).

### First-principles check

For steering-for-safety to work at all: (a) the target behaviour must have a stable, reachable
representation; (b) intervening there must leave other behaviour alone; (c) the handle must be
*harder for attackers to use than for defenders*. The corpus says (a) holds conditionally, (b)
fails in general (entanglement), and (c) is currently **false** — removal is easier than robust
addition. The deepest question the gaps can ask: can the asymmetry in (c) be reversed?

---

## Part 1 — Brainstorming (research-ideation, Phase 1)

### Divergence — 16 raw candidates

Sources: tension scan (F3), what-changed scan (F5: frontier-MoE ablation now works; one-shot
optimized vectors remove the data requirement; a vector-sharing ecosystem now exists; reasoning
models show the refusal cliff; SAE feature selection matured), boundary probing (F6), cross-
pollination (F4), composition (F9).

1. Robustness specificity as a required third reporting axis (from T3) — *survivor from v1*
2. Matched-compute steering vs. prompting vs. fine-tuning on refusal specifically — *survivor*
3. Causal test of the text↔vision dimensionality gap (T9) — *survivor*
4. Resolve the separation-metrics dispute (Braun/Bhattarai vs. Bas) — *survivor*
5. Coherence-gated re-scoring of the steering-attack literature — *survivor*
6. White-box→black-box realizability mapping (T8) — *survivor*
7. Multi-turn steering defenses (T10) — *survivor*
8. Input-conditional layer selection — *survivor*
9. Durability of shipped steering under downstream training (T7) — *survivor*
10. Harmfulness-anchored rather than refusal-anchored defense (T4) — *survivor*
11. **Refusal geometry as a training artifact** (T6 + inversion 1): make dimensionality the
    *dependent variable* of a controlled alignment-data experiment — new
12. **The dimensionality dilemma** (T6, Janusian): anti-ablation hardening wants high rank, the
    defender's own conditional steering wants a low-rank handle; quantify the exchange rate — new
13. Commit-then-specify interventions: steer the shared early "commit" stage (Son), not the
    category-specific late stage — new, folded into #10
14. Steering-aware refusal: Fonseca shows detection ≠ resistance; negate it — train detection to
    *trigger* hardening — new, parked (requires fine-tuning access; thin evidence base)
15. **Steering supply chain security** (F4 ← software supply chains): provenance, poisoning
    audits, lifecycle attestation for shared vectors — new
16. **A therapeutic index for steering dose** (F4 ← pharmacology): dose-response curves with a
    toxicity endpoint, replacing single-operating-point reporting — new

### Convergence — filters applied

| Candidate | Explain-it | Problem-first | Simplicity | Feasibility | Verdict |
|---|---|---|---|---|---|
| 11 geometry-as-artifact | ✓ | ✓ (dissolves T1) | ✓ (1B-scale, Labunets did the pilot) | ✓ | **top** |
| 12 dimensionality dilemma | ✓ | ✓ (two defense programs collide) | ✓ | ✓ | **top** |
| 10+13 harm-commit defense | ✓ | ✓ | ✓ | ✓ | **top** |
| 16 therapeutic index | ✓ | ✓ (absorbs #5, #8) | ✓ | ✓ | **top** |
| 15 supply chain | ✓ | ✓ (absorbs #9) | ✓ | ✓ | keep |
| 1, 2, 3, 6, 7 | ✓ | ✓ | ✓ | ✓ | keep, sharpened |
| 4 separation metrics | ✓ | partial — becomes *downstream* of 11 | — | ✓ | fold into 11 |
| 14 steering-aware refusal | ✓ | uncertain beneficiary today | — | needs training access | park |

### Refined two-sentence pitches (top 4 new)

- **Geometry-as-artifact.** *The field argues over how many directions mediate refusal because it
  treats geometry as a discovery about models; one case study suggests it is a consequence of how
  repetitive the refusal data was. We align matched models varying only refusal-data diversity and
  measure the geometry as an outcome, which works because dimensionality then becomes a knob, not
  a finding.*
- **Dimensionality dilemma.** *Hardening against ablation wants refusal spread across a high-rank
  subspace, while conditional steering defenses need a compact handle — two defensive programs that
  contradict each other on the same checkpoint. We measure both on one model family and chart the
  exchange rate, which matters because every deployer is implicitly choosing a point on this
  frontier blind.*
- **Therapeutic index.** *Steering papers report one operating point, though effects are inverted-U
  in dose and overdose shows up as incoherence that judges score as attack success. We report
  dose-response curves with coherence-gated endpoints and a single therapeutic-index number, which
  works because it makes methods comparable the way pharmacology made drugs comparable.*
- **Supply chain.** *Steering vectors are shared plug-and-play, yet 4–6% dataset poisoning flips
  them, they compile into dormant backdoors, and shipped edits decay behaviourally while the
  weights still pass inspection. We define an audit battery — orthogonality certification,
  trigger sweeps, post-fine-tune behavioural attestation — and measure its detection rate against
  the three published failure modes.*

---

## Part 2 — Creative deepening (research-ideation, Phase 2)

### Idea 1: Refusal geometry as a training artifact
- **Frameworks applied**: Constraint Manipulation (hidden constraint: "geometry is observed, not
  assigned"), Negation, Adjacent Possible (fully open training stacks — OLMo — make controlled
  alignment runs cheap at 1B).
- **Key insight from deepening**: dropping the hidden constraint converts four standing disputes
  (direction count T1, separation-metric predictivity, ablation difficulty, over-refusal subspace
  width) into *predicted covariates of one data property*. A single controlled experiment bears on
  all four.
- **Constraint challenged**: that Arditi vs. Wollschläger is an empirical disagreement to
  adjudicate, rather than two samples from a data-dependent distribution.
- **Refined pitch**: align matched 1B models on refusal data varying prefix diversity and category
  breadth; measure steering dimensionality (Wang's protocol), ablation ASR, separation-metric
  predictivity and over-refusal width as outcomes. Prediction: all four track the data knob.

### Idea 2: The dimensionality dilemma
- **Frameworks applied**: Janusian (hold both defensive goals at once), Abstraction Laddering (up:
  this is a special case of "monitorability vs. tamper-resistance", the cryptographic trade-off
  between an inspectable interface and an unforgeable one).
- **Structural analogy**: a door with one lock is easy to guard and easy to pick; a wall with no
  door resists picking and cannot be guarded selectively. Conditional steering is a guarded door;
  rank hardening is bricking it up.
- **Synthesis attempt (not compromise)**: a *keyed* low-rank handle — refusal deliberately
  concentrated in a subspace whose basis is private to the deployer (e.g. fixed random rotation
  applied during alignment), so the deployer steers in closed form while the attacker faces an
  effectively high-rank target. Testable, and falsifiable by a subspace-recovery attack.
- **Refined pitch**: measure the hardening↔steerability frontier, then test whether a private-basis
  construction dominates points on it.

### Idea 3: Harm-commit defense (immune-system architecture)
- **Frameworks applied**: Bisociation (immunology × representation steering), Problem Reformulation
  (defend the *judgement*, not the *verdict*).
- **Cross-domain mapping**: innate immunity = always-on latent harmfulness monitor (Zhao's Latent
  Guard — robust, non-specific); adaptive immunity = conditional steering triggered by it;
  immunological memory = a library of attack-class vectors (Ball shows one class's vector transfers
  to dissimilar classes); autoimmunity = over-refusal; **immunosuppression risk** = Xiong's
  externalities when vectors stack. The analogy earns its keep by predicting a failure mode:
  composition of "memory" vectors should erode baseline safety unless orthogonalized.
- **Refined pitch**: harmfulness-gated steering at the commit stage (Son), with a composable
  attack-class vector library, evaluated where refusal-gating is known to fail: prefill, multi-turn,
  low-resource languages, post-fine-tuning.

### Idea 4: Therapeutic index
- **Frameworks applied**: Analogical Reasoning (pharmacology: ED50/TD50, therapeutic window),
  Simplicity Test (one number, two curves — strictly less machinery than current ad-hoc reporting).
- **Extracted predictions from the analogy**: (i) methods will re-rank at matched dose; (ii) some
  published effects are supra-window (efficacy quoted at a dose whose toxicity was not measured);
  (iii) "site" (layer) behaves like route of administration — part of the protocol, not a tunable
  to report post hoc.
- **Refined pitch**: re-evaluate five defenses and three attacks as dose-response curves with
  coherence-gated endpoints; publish therapeutic indices and a reporting checklist.

---

## Final ranking and rationale

1. **Geometry-as-artifact** — highest leverage per experiment; dissolves rather than adjudicates
   the field's central dispute; feasible at 1B with open stacks.
2. **Harm-commit defense** — constructive, builds on the corpus's most robust asymmetry (T4), and
   the immune framing yields falsifiable composition predictions.
3. **Dimensionality dilemma** — crisp, nobody has measured both sides on one checkpoint; the
   private-basis synthesis is a publishable method if the frontier is real.
4. **Therapeutic index** — methodology with field-wide reach; cheap; absorbs two v1 gaps.
5. **Robustness specificity** (v1 #1, retained) — still the most consequential *audit*; ranked
   below the constructive gaps because it corrects the record rather than extending it.
6. **Multi-turn temporal gating** — Husieva's rising separability is an unused defense signal.
7. **Supply chain audits** — fits an AI-security profile; three published failure modes, no
   published audit battery.
8. **Realizability ladder** — scopes the threat model the whole attack literature hangs on.
9. **Modality dimensionality causal test** — important, but blocked on training matched VLMs.
10. **Matched showdown on refusal** — necessary hygiene; least novel.

**Dropped/folded from v1**: separation metrics (→ becomes an outcome inside #1), coherence gating
(→ the toxicity endpoint of #4), layer selection (→ "route of administration" inside #4),
durability (→ lifecycle attestation inside #7). Parked: steering-aware refusal (needs training
access and a thicker evidence base than one paper).

**Next step for #1**: pilot = reproduce Labunets' OLMo-2-1B analysis, then a 2×3 grid (prefix
diversity × category breadth) of alignment runs; the measurement protocols already exist in Wang
2026 (dimensionality) and Braun 2025 (separation).

---

## Addendum — verification of the gap-1 keystone (2026-12-18)

Labunets 2026 (arXiv:2608.25390v2) was checked against its abstract and body after this session.
The abstract claims hold, but three findings change how gap 1 should be stated:

1. **The mechanism is a conjecture.** The abstract says first-token refusal gradients "explain" the
   refusal direction; the body says "we conjecture" and "we hypothesize". Only the association between
   refusal-start diversity, stable rank and ablation deltas is measured.
2. **The evidence base is narrow by the author's own account:** one 1B OLMo family, 40 chemistry
   prompts, first-token-only loss, batch size one, single-vector ablation; DPO/RLHF/RLVR not covered
   by the derivation; ablation effect sizes appear only in figures.
3. **The author does not claim a defense:** diversity alone is "unlikely a complete defense".

Consequences: gap 1 is reframed from "the dispute measures data style" to "one hedged study
conjectures it; here is the test", and split into a replicate-and-extend Stage 1 and the grid as
Stage 2, with DPO added because the paper's derivation stops at SFT. Gap 3 now requires measuring
hardening against multi-direction ablation, which Labunets left out of scope and which Piras and
Shi show is exactly the attack rank-hardening invites. The rank-1 placement stands — the gap is
thin by design, and its Stage 1 is a cheap, direct response to the paper's own stated limits — but
that is now a judgement call rather than an obvious ordering.
