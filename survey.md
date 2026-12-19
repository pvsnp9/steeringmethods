# Steering Methods for AI Safety: Refusal and Harm Prevention in LLMs and VLMs

A literature survey of methods that change a model's refusal behaviour at inference time or by
editing its internal representations, without full retraining. It covers defensive uses and attacks.

*Compiled 2026-12-18. 147 papers in `data/papers.json`.*

> **Evidence provenance.** Each record was built from a literature-search result (title, venue,
> citation count and abstract) and then checked on 2026-12-18 against the paper's canonical abstract:
> on arXiv for most papers, otherwise in the ACL Anthology, OpenAlex or Crossref. Venues were confirmed against
> Crossref, OpenReview and OpenAlex. Every link in section 7 points to the page the record was checked
> against. **No claim here has been confirmed against a paper's full text**, with two exceptions:
> Labunets 2026, the keystone of gap 1, whose body was read, and Scaling Monosemanticity (Templeton
> 2024), checked against the paper page itself. No forward-citation sweep was run.
>
> No headline finding changed, but the check corrected these details:
>
> - **Model names the abstract does not give.** ActAdd listed GPT-2, ITI listed Vicuna, Qi 2024 listed
>   Llama-2, O'Brien listed the Phi-3 family and Cunningham listed Pythia. None of these appear in the
>   abstracts, and they are removed.
> - **Wording.** NullSteer's abstract says "over 15 percent", not 15 points. Billa's middle-layer
>   result comes from a separate demo on Gemma-2-2B and OLMo-2-1B-Instruct. Scaling Monosemanticity's
>   stated gap is feature sensitivity, not faithfulness.
> - **Venues.** Nine papers recorded as preprints have since been published: AAAI 2026 (Prakash),
>   ACL 2025 (RepBend) and NeurIPS 2026 (D'Incà, Guo, Jin, Kazemi, Luo's SKOP, Xiong, Yeon).
>   Scaling Monosemanticity had been listed as a 2026 arXiv preprint; it is a May 2024 Transformer
>   Circuits Thread paper.
>
> **Model attributions are the weak point.** In 75 records, including all ten reading-list papers, the
> abstract names *no* models. Arditi et al. say "13 popular open-source chat models up to 72B" without
> listing them; Li et al. say "10 VLMs"; Goyal & Daumé name neither model nor benchmark. Those records
> paraphrase the abstract's own wording (see `models_note` in `data/papers.json`) rather than guess.
>
> 50 of 147 records are preprints (49 arXiv, 1 SSRN), flagged in the venue field.

> **Scope boundary.** This survey covers steering aimed at *refusal and harm prevention*. Steering
> aimed at *truthfulness and hallucination* (ACT, TruthX, Truth Forest, NL-ITI, DoLa and the
> hallucination-detection probing line) is deliberately excluded, even though it is the
> best-benchmarked steering-for-safety literature and shares its methods with this one. Two
> exceptions are kept as methodological ancestors rather than as safety results: Li et al.'s ITI,
> the attention-head intervention template, and Marks & Tegmark's difference-in-means extraction,
> which refusal-direction work inherits wholesale.
>
> The boundary is not airtight, and two central papers cross it. SteeringSafety treats hallucination
> as one of nine safety perspectives, and the hallucination-steering result quoted in section 3.8 is
> from that half of it. Goyal & Daumé's two use cases are over-refusal *and* faithfulness
> hallucinations; section 3.5 cites the robustness-specificity finding without the hallucination
> half of its evidence. Readers extending this work to truthfulness should start from those two.

---

## 1. Executive summary

- **The one-direction result holds, but for a narrower kind of refusal than it is usually cited for.** Arditi et al. find a single
  residual-stream direction mediating refusal across 13 open chat models up to 72B, and ablating it
  removes refusal while largely preserving capabilities. Four independent follow-ups find multiple
  directions, concept cones, or nonlinear structure. The best available reconciliation is Wang et
  al.'s: refusal *triggered by safety alignment* is 1-dimensionally steerable, while refusal in
  general contexts is not captured even by 5-dimensional subspaces. The dispute is largely about
  which refusal is being measured.

- **Harmfulness and refusal are separate, and the harmfulness representation is the more robust
  one.** Zhao et al. show steering harmfulness changes the model's internal judgement while steering
  refusal only changes the output; several jailbreaks suppress refusal without touching the
  harmfulness belief, and adversarial fine-tuning barely moves it. Aziz et al. and Kwon find the
  same asymmetry under language shift and prefill attack. Most deployed steering still targets
  refusal, which is the weaker handle.

- **The steering mechanism itself is dual-use, whatever the person steering intends.** Korznikov et al.
  report that steering in a *random* direction raises harmful compliance from 0% to 1-13% and that
  combining 20 such vectors yields a universal attack. Xiong et al. show vectors derived from
  entirely benign datasets (compliance, JSON formatting) push attack success past 80%. Aidakhmetov
  et al. poison 4-6% of a shared steering dataset to silently produce an anti-refusal vector. Any
  deployment that ships or accepts steering vectors inherits an attack surface.

- **Recent methods narrow the safety-utility trade-off, but a third axis usually goes unmeasured.**
  Null-space constraints (AlphaSteer, NullSteer), conditional gating (CAST, AdaSteer, DSAS) and
  layer selection do improve the two-axis Pareto front. Goyal & Daumé then show that *every*
  over-refusal steering method they test preserves general ability and harmful-query refusal while
  substantially increasing jailbreak vulnerability. Two-axis results should be read as incomplete.

- **Reliability is the weakest part of the evidence, and the diagnostics disagree.** Tan et
  al. document high per-input variance in and out of distribution. Braun and Bhattarai find
  separation metrics predict steerability; Bas & Novak find they do not. Billa's logit-lens profile
  predicts effectiveness at rho 0.86-0.91 on controlled concept families. There is no agreed
  pre-deployment check for whether a given safety behaviour is steerable in a given model.

- **Against prompting and fine-tuning, steering has not yet won on safety.** SteerScope benchmarks
  23 methods and makes two separate statements: activation steering methods "do not yet surpass the
  Prompt Steering baseline in their overall balance", and "across both model scales, no evaluated
  activation steering method achieves higher efficacy without incurring greater composite side
  effects". Sprejer et al. find prompting gives the best
  overall balance, with feature steering dropping Llama-8B MMLU from 66% to 46%. Adila et al.
  establish a first-order equivalence between activation interventions and weight updates, which
  reframes the comparison as one of deployment convenience rather than mechanism.

- **Multimodal safety steering is well motivated but thinly evidenced.** The diagnosis converges
  across groups: adding vision shifts representations off the distribution the backbone was aligned
  for (Liu et al., Li et al., Guo et al.). Across 10 VLMs, Li et al. find text safety concentrates in
  ~5 subspace directions while visual safety needs ≥50. But most VLM defenses report one
  or two models, and SteerProbe bypasses three representative steering defenses with output-only
  black-box reformulations, raising harmful rate from 7.43% to 18.36%.

---

## 2. Taxonomy of steering methods for safety

| Method family | Where it intervenes | Training needed | Safety use | Key papers |
|---|---|---|---|---|
| **Activation steering / ActAdd, CAA** | Residual stream, added at post-prompt token positions | None (difference-in-means from contrastive pairs) | Induce refusal; also the main attack vector | Turner 2023; Rimsky 2024; Korznikov 2025 |
| **Refusal-direction ablation / abliteration** | Residual stream, or compiled into write matrices | None | Attack (remove refusal); inverted for defense (ROSI) | Arditi 2024; Shi 2026; Abu Shairah 2026 |
| **Representation engineering (RepE)** | Population-level representations across layers | None to lightweight | Honesty, harmlessness, power-seeking monitoring and control | Zou 2023; Wehner 2025; Bartoszcze 2026 |
| **Inference-time intervention (ITI)** | Selected attention heads | Lightweight (probe training) | Truthfulness; adapted to refusal and AI-coordination | Li 2023; Darm 2025; Nguyen 2025 |
| **SAE feature steering** | Sparse-autoencoder latents | Lightweight (SAE + feature selection) | Amplify refusal features; suppress harmful continuation | O'Brien 2024; Arad 2025; Assogba 2026 |
| **Conditional / gated steering** | Residual stream, gated by an activation-read condition | Lightweight (condition probe) | Selective refusal; the standard answer to over-refusal | Lee 2025 (CAST, ICLR Spotlight); Zhao 2025 (AdaSteer); Ferrando 2026 (DSAS) |
| **Representation rerouting / circuit breakers** | Residual stream, during harmful generation | Lightweight to full (loss-based) | Interrupt harmful output rather than train refusal | Zou 2024; Yousefpour 2025; Rosati 2024 |
| **Decoding-time steering** | Logits / output distribution | Lightweight | Amplify safety disclaimers; roll back unsafe spans | Xu 2024 (SafeDecoding); Banerjee 2025; Zhang 2026 (ADA) |
| **Probing and circuit analysis** | Read-only (heads, neurons, subspaces) | Lightweight | Localize safety; build latent guards and detectors | Chen 2025; Zhou 2025; Zhao 2025 |
| **Fine-tuning (baseline only)** | Weights | Full | Comparison point for all of the above | Qi 2024; Sheshadri 2025; Qi 2025 |

Facet counts across the 147-paper corpus: activation steering 59, probing/analysis 22, refusal-direction 18, SAE steering 13, conditional steering 11, RepE 5, decoding-time 4, fine-tuning baseline 4, representation rerouting 3, ITI 3, other 5. By role: defense 67, mechanism 59, attack 40, evaluation 34, trade-off 19. By modality: text 125, vision-language 16, both 6.

---

## 3. Thematic sections

### 3.1 Mechanism: where refusal lives

The starting point is Arditi et al. (2024): across 13 open chat models up to 72B, erasing one
residual-stream direction stops refusal of harmful instructions and adding it induces refusal on
harmless ones, which gives a white-box jailbreak with minimal measured capability cost. The paper also
explains adversarial suffixes mechanistically, as suppressing propagation of that direction.

Four lines of work complicate it. Wollschläger et al. (ICML 2025) find multiple independent
directions and multi-dimensional concept cones, and argue orthogonality does not imply independence
under intervention. Piras et al. (AAAI 2026) extract several directions via self-organizing maps and
report that ablating them jointly beats the single-direction baseline *and* specialized jailbreak
algorithms. Hildebrandt et al. (IJCNN 2025) report nonlinear, multidimensional structure across six
models and three families, though from dimensionality-reduction visualizations rather than causal
intervention, which is weaker evidence. Joad et al. (EMNLP 2026) find refusal *categories*
occupy geometrically distinct directions yet produce nearly identical refusal/over-refusal
trade-offs when steered: the directions change *how* the model refuses, not *whether*.

Wang et al. (2026) reconcile the two most directly, by making dimensionality the thing they measure:
safety-alignment refusal is 1-dimensionally steerable, general-context refusal is not captured by
5-dimensional subspaces. On that reading, Arditi et al. and their critics are measuring different
behaviours that share a name.

**Harmfulness versus refusal.** Zhao et al. (NeurIPS 2025) separate the two: steering along the
harmfulness direction makes the model reinterpret harmless instructions as harmful, while steering
refusal elicits refusal without reversing the harmfulness judgement. Certain jailbreaks work by
reducing refusal signal while leaving the harmfulness belief intact, and adversarial fine-tuning has
minimal impact on that belief, which is why their Latent Guard matches or beats Llama Guard 3 8B.
Wu et al. (2026) independently propose a Recognition axis and an Execution axis that move from
entanglement in early layers to independence in deep layers, and exploit the split for an attack.
Zhang & Sun (AAAI 2026) split the same way and reach up to 97.88% ASR on Llama-2.

**Which component writes refusal.** The evidence points at MLPs for writing and attention for
detecting. Weng et al. (2026) find across 18 base/instruct pairs spanning Qwen, Llama and Gemma that
harmfulness is decoded more readily from attention updates, especially early, while MLP updates do
the harm-selective refusal writing, and post-training strengthens MLP refusal writing in all 18
pairs without improving harmfulness decodability. Chen et al. (NeurIPS 2025) identify ~5% of neurons
as safety neurons whose activation patching restores over 90% of safety performance. Kazemi et al.
(2026) go further: suppressing any *one* of several identified refusal neurons bypasses alignment
across 7 models from 1.7B to 70B. Zhou et al. (ICLR 2025) show ablating a single safety attention
head lets Llama-2-7b-chat answer 16x more harmful queries while touching 0.006% of parameters.

**Depth.** Qi et al. (ICLR 2025) establish shallow safety alignment: alignment adapts the generative
distribution mainly over the first few output tokens, which explains suffix, prefill,
decoding-parameter and fine-tuning attacks together. Kwon (2026) localizes refusal to an early
response window and, with a base-model control, argues the prefill attack's grip is generic
autoregressive conditioning rather than safety-specific suppression. Yin et al. (COLM 2026) find a
"refusal cliff" in reasoning models: refusal intention holds through the thinking process and
collapses at the final tokens, and ablating ~3% of the responsible attention heads cuts ASR below
10%.

**Architecture and language transfer.** Bosco & Srinivasan (2026) align representation spaces across
transformer, SSM, recurrent and hybrid families with a single rigid rotation, and find that the architecture-specific part is where the direction must be *read* (the per-layer
write site), not where it is applied. Wang et al. (NeurIPS 2025) find a refusal vector extracted from English bypasses
refusals in 13 other languages with near-perfect effectiveness.

### 3.2 Defense

Three design moves dominate, and they address different failure modes.

**Conditioning on the input.** CAST (Lee et al., ICLR 2025 Spotlight) reads activation patterns at inference
to decide whether to apply a steering vector, supporting rules like "if input is about hate speech,
then refuse". AdaSteer (Zhao et al., EMNLP 2025) replaces fixed coefficients with logistic-regression
coefficients along a Rejection Direction and a Harmfulness Direction, on Llama-3.1, Gemma-2 and
Qwen2.5. DSAS (Ferrando et al., TMLR 2026) decouples *when* to steer from *how*, improving the Pareto
front of any method it wraps. GAPS (Fereidouni et al., 2026) adds per-dimension gates: DSAS+GAPS cuts
Gemma-3 toxicity from 6.52% to 0.48% versus 3.52% for DSAS alone, under a fixed capability budget.

**Constraining the intervention geometrically.** AlphaSteer (Sheng et al., ICLR 2026) learns a
near-zero vector on benign data via null-space constraints and a refusal direction on malicious data
via linear regression. NullSteer (Zhu et al., CVPR 2026) ports the idea to VLMs. SCANS (Cao et al.,
AAAI 2025) anchors safety-critical layers by vocabulary projection. Angular Steering (Vu & Nguyen,
NeurIPS 2025) replaces addition with rotation in a fixed 2D subspace, though Dang & Ngo (2026)
report its implementation violates norm preservation and collapses generation below 7B, which their
norm-preserving variant fixes.

**Rerouting rather than refusing.** Circuit breakers (Zou et al., NeurIPS 2024) interrupt the model
as it produces harmful output, reported to hold under unseen attacks, to let a multimodal system
withstand image hijacks, and to cut harmful agent actions. RepBend (Yousefpour et al., 2025) folds
the same idea into a fine-tuning loss, reporting up to 95% ASR reduction over Circuit Breaker, RMU
and NPO. The main caveat comes from Bullwinkel et al. (2025): safety-aligned models represent Crescendo
multi-turn responses as more benign than harmful as turns accumulate, which they argue is why
single-turn defenses like circuit breakers are generally ineffective multi-turn.

**SAE-based defense is contested.** O'Brien et al. (2024) find SAE refusal steering improves
robustness to single- and multi-turn jailbreaks but systematically degrades benchmark performance
even on safe, unrelated inputs. Assogba et al. (2026) reach the opposite practical conclusion:
CC-Delta beats dense mean-shift steering on all four models tested, especially on out-of-distribution
attacks. Arad et al. (EMNLP 2025) suggest a reconciliation: distinguishing input features from
output features and filtering low-output-score features gives 2-3x improvements. Wang et al.
(ICLR 2026) show across 90 SAEs that interpretability and steering utility correlate only weakly
(tau-b ≈ 0.298), with the correlation vanishing after good feature selection.

**Decoding-time steering is the cheap baseline.** SafeDecoding (Xu et al., ACL 2024) observes safety
disclaimers remain among the top tokens even when harmful tokens dominate, and amplifies them,
beating six defense baselines across five LLMs and six attacks. ADA (Zhang et al., ICLR 2026)
reintroduces assistant header tokens mid-stream to recover refusal at any generation depth, reporting
near-100% refusal against prefill attacks and under 3% average ASR for GCG, AutoDAN, PAIR and TAP.

### 3.3 Attacks and dual use

Three distinct threat models appear, and they are often conflated.

**Steering as the attack.** Refusal-direction ablation is the canonical white-box attack (Arditi
2024). It scales: Shi et al. (2026) apply it to a 320B MoE and find it survives, but only under a
joint edit across attention, dense and routed-expert writers. Editing them separately removes
0.039, 0.016 and 0.148 of refusal, together 0.776, so 74% of the effect exists only jointly, and the
conventional module-name recipe fails silently. They report 41-89 point reductions across seven
harmful benchmarks with no detected capability change, and a category-concentrated residue
(violence, sexual content, hate) that survives every edit at ranks 1-12. Hadetskyi et al. (2026)
abliterate 24 open models including a 1T-parameter Kimi K2 and find refusal is distributed widely
across layers in large MoEs. Dunefsky & Cohan (COLM 2025) remove the data requirement: vectors
optimized on a *single* example transfer across inputs for a 96.9% HarmBench success rate.

**Steering as an incidental hazard.** For practitioners, this is the most important result. Korznikov et al.
(2025) show random-direction steering raises harmful compliance from 0% to 1-13%, benign SAE
features have comparable harmful potential, and 20 random vectors that jailbreak one prompt compose
into a universal attack. Xiong et al. (2026) show steering vectors from benign datasets (compliance
enforcement, JSON output format) push ASR past 80%. Li et al. (Findings of ACL 2026) audit CAA
vectors on JailbreakBench and find steering changes attack success by up to +57% or −50% depending
on the targeted behaviour, attributable to overlap with latent refusal directions. Cao et al. (2026)
report steering-induced emergent misalignment that they judge more actionable and coherent than the
fine-tuning-induced kind.

**Steering as a supply-chain vector.** Aidakhmetov et al. (Findings of EMNLP 2026) poison 4-6% of
tokens in a shared steering dataset so the resulting vector silently aligns with an anti-refusal
direction while preserving its advertised effect, reaching 20-55% absolute ASR; refusal-direction
orthogonalization recovers ~82% of the gap. Yin et al. (ACL 2026) compile a steering vector into a
null-space-constrained weight edit that fires only on a hidden trigger, dormant on clean inputs.

**A caution on threat-model inflation.** Mishra et al. (2026) prove under stated assumptions that
steering pushes the residual stream off the manifold reachable from discrete prompts, so almost
surely no prompt reproduces a steered state, and argue white-box steering success should not be read
as black-box vulnerability. Against that, VISOR (Phute & Balakrishnan, 2025) induces target
activation patterns from a single 150KB *image* with no runtime access to internals, and SteerProbe
(Zhang et al., 2026) bypasses VLM steering defenses with output-only black-box queries. So far,
input-channel attacks transfer and residual-stream ones may not.

**A negative result.** David & Gervais (2026) evaluate alignment removal for authorized security
work and find single-vector refusal projection raises mean security score only from 0.46 to 0.50
while raising unsafe compliance from 0.10 to 0.47, whereas task-only LoRA reaches 0.87 with 0.13
unsafe compliance. In that setting, removing refusal bought little capability and a lot of unsafe spillover.

### 3.4 Trade-offs: over-refusal and capability loss

**Over-refusal is structurally different from harmful refusal.** Maskey et al. (EMNLP 2026) show
harmful-refusal directions are task-agnostic and captured by one global vector, while over-refusal
directions are task-dependent, sit inside benign task clusters, and span a higher-dimensional
subspace. That gives a mechanistic explanation of why ablating the global refusal direction cannot fix
over-refusal. SCANS, SafeConstellations, ELS and category-specific steering all target it
successfully on XSTest, OKTest and ORB-H; ELS raises ORB-H compliance from 57.3% to 82.6%.

**Capability loss appears with every method tested, and is partly explained.** Soo et al. (2025) document a
steering-scale versus capability trade-off that holds for *every* method they test. Sprejer et al.
(2026) quantify the extreme: feature steering drops Llama-8B MMLU from 66% to 46% and Llama-70B from
87% to 73%, with coherence falling from 4.62 to 2.24, while prompting gives the best overall balance.
That study used 171 MMLU questions and one commercial product, so treat the magnitude as indicative.
Two papers give mechanisms: Nguyen et al. (2026) formalize collateral damage as unintended change
along non-target directions caused by the implicit isotropy assumption in vector addition, and Luo
et al. (2026) identify attention rerouting (steering alters query-key matching and shifts attention
off contextually important tokens) and reduce utility degradation 5-7x by constraining it.

**A measurement artifact.** Luo (2026) shows under a matched, coherence-gated protocol
that aggressive SAE ablation mainly induces coherence collapse which automated safety judges score as
unsafe. Any ASR number produced without a coherence gate is partly measuring degeneracy.

### 3.5 Reliability and generalization

Tan et al. (2024) is the standard critique: in-distribution steerability varies greatly across
inputs and, *depending on the concept*, spurious biases contribute substantially (the conditional is
the paper's own and is easy to drop when summarising), and out-of-distribution several concepts are
brittle to reasonable prompt changes. Braun et al. (2025) add that all seven prompt types give a net
positive effect but with high variance and frequent sign reversals, and that higher cosine similarity
between training activation differences predicts more effective steering.

**The diagnostics disagree.** Braun and Bhattarai & Alhanai (AACL 2026) both find separation metrics
predict steerability. Bas & Novak (2025), across 50 behaviours, find they explicitly do *not*, while
reporting an inverted-U curve in steering coefficient. Billa (2026) sidesteps both with a
training-free logit-lens Linear Accessibility Profile predicting effectiveness at rho 0.86-0.91 and
layer selection at 0.63-0.92 across five models. In a separate entity-steering demo on Gemma-2-2B and OLMo-2-1B-Instruct, the
standard middle-layer heuristic has no effect. The likely cause of disagreement is behaviour set: safety-alignment refusal
is coherent and 1-dim steerable, personas and style cues are not.

**Layer choice is not a constant.** Gu et al. (ACL 2026) find the most vulnerable layer is
non-stationary and relocates after robustness training; Gadgil et al. (EMNLP 2026) show the best
intervention layer varies by input and learn an input-conditional mapping. For attacks the evidence
splits: Nanfack et al. (2026) find layer-selective intervention at 40-60% depth substantially
outperforms full-network intervention, while Cakar et al. (2026) find suppressing refusal globally
across all layers and positions beats targeting a single layer-position pair. The two papers optimize
different objectives, which is the likely cause of their different conclusions about localization.

**The most consequential reliability result is Goyal & Daumé (EACL 2026).** They separate general,
control and robustness specificity, and find that for over-refusal steering all methods reduce
over-refusal without harming general ability or harmful-query refusal, yet all substantially increase
jailbreak vulnerability. Standard efficacy and specificity checks make methods look reliable
even when they have compromised safety.

**Durability.** Glass et al. (EMNLP 2026) embed steering in weights and apply downstream training:
refusal ablation loses 69% of its effect under SFT but only 2% under RLHF, while the weight edit
itself is essentially unchanged (0.4% restored) and the fine-tuning update is near-orthogonal to it
(cosine 0.071). Behaviour is restored without reversing the edit, so auditing for edit presence will
not detect loss of protection.

### 3.6 Comparison with fine-tuning

Steering has not been shown to beat the alternatives on safety, and the strongest
head-to-head evidence goes against it.

SteerScope (Yang et al., 2026) benchmarks 23 methods across 4 families including prompting, LoRA and
SFT under matched models and protocols, with 15 metrics. The abstract makes two separate
statements: activation steering methods "do not yet surpass the Prompt Steering baseline in their
overall balance between steering efficacy and side effects", and "across both model scales, no
evaluated activation steering method achieves higher efficacy without incurring greater composite
side effects". Efficacy and side effects are consistently coupled, and under OOD prompts efficacy is often
preserved while side effects grow. It is a preprint with 3 citations, so it is not yet replicated,
but it is the only matched comparison of this breadth in the corpus. Sprejer et al. reach the same
verdict on a narrower setup. FLAS (Jin et al., 2026) is the counterexample: the first learned method
to consistently beat prompting on AxBench, but on two Gemma models and a general concept benchmark
rather than safety.

Adila et al. (ICML 2026) reframe the question: they establish a first-order equivalence between
activation-space interventions and weight-space updates, derive when steering can replicate
fine-tuning, and identify the post-block output as the theoretically backed intervention site,
reaching within 0.2-0.9% of full-parameter tuning while training 0.04% of parameters. If the two are
first-order equivalent, the remaining arguments for steering are about deployment: it is reversible, needs no
retraining, and can be configured per request.

The case *for* steering rests on what fine-tuning costs. Qi et al. (ICLR 2024) jailbreak GPT-3.5
Turbo's guardrails with 10 examples for under $0.20, and benign fine-tuning degrades safety too. Guo
et al. (2026) unlearn refusal with 1,000 *benign* samples prefixed with refusal prefixes across 16
models including closed ones. So fine-tuning does not give stable safety either.

### 3.7 Multimodal

The diagnosis is consistent across independent groups: integrating vision shifts internal activations
away from the text-only distribution the LLM backbone was aligned for, and text-space alignment does
not transfer. Liu et al. (Findings of ACL 2025) show this and recover alignment at inference with
CMRM, cutting LLaVA-7B's multimodal unsafe rate from 61.53% to 3.15%. Li et al. (AAAI 2025) replicate
the activation-shift diagnosis and reduce ASR by 34-53% across SafeBench, Safe-Unsafe, Unsafe and
MM-SafetyBench. Guo et al. (2026) formalize it as "safety geometry collapse": multimodal inputs
compress usable separation along the refusal direction, and stronger drift goes with higher ASR.

**Do visual inputs bypass text-derived refusal directions? Partly, and the evidence is
thin.** The most quantitative answer comes from Li et al. (EMNLP 2026) across 10 VLMs: text safety is
localizable to ~88 neurons (<0.01%) concentrated in ~5 subspace directions, while visual safety needs
≥50, a dimensionality gap that holds across architectures. Mukhametgali (2026) reports the visual
refusal cone keeps 0.34-0.69 of its energy orthogonal to the text cone, with a causal probe showing a
language-only LoRA gives 100% refusal on harmful text but only 30% on harmful images; the
same paper also reports a negative result: a cross-modal abliteration attack advantage was not
established at that scale. Against the pessimistic reading, D'Incà et al. (2026) find textual refusal
directions *do* generalize to image and video, conditioned on layer selection, steering strength and
cross-modal alignment, with MARS gaining safety across five MLLMs.

Steering defenses for VLMs exist and work on benchmarks: ASTRA (CVPR 2025), NullSteer (CVPR 2026),
SPO-VLM, CR-VLM, and REINS for video diffusion. But SteerProbe (2026) shows benchmark robustness
overstates safety: intent-preserving reformulations raise harmful rate from 7.43% to 18.36% across
three backbones and three defenses with 500 calibration queries. And the attack surface is wider than
text: VISOR induces target activations from an image alone, and Azulay et al. (ICML 2026) report a
visual cipher reaching 40.9% success on Claude-Haiku-4.5 versus 10.7% for the textual equivalent.

**The evidence on this theme is thin.** 22 of 147 papers touch multimodality, most report one or two models,
and only Li et al. (10 VLMs) and D'Incà et al. (5 MLLMs) have meaningful model breadth.

### 3.8 Evaluation practices

Four benchmarks and three critiques define current practice.

SteeringSafety (Siu et al., ICML 2026) evaluates DIM, ACE, CAA, PCA and LAT across 9 safety
perspectives and 18 datasets on three models, and finds strong performance depends on the *pairing*
of method, model and perspective. Its central result is entanglement: social behaviours degrade up to
76%, refusal steering compromises commonsense morality up to 26%, and hallucination steering shifts
political views unpredictably (25% right on one model, 28% left on another). Single-target evaluation
hides cross-perspective damage.

SteerScope adds the matched-baseline comparison; FaithSteer-BENCH (Ding et al., 2026) adds a
deployment-style fixed operating point and reports illusory controllability, a measurable cognitive
tax on unrelated capabilities, and brittleness under mild perturbations, concluding that many methods
induce prompt-conditional alignment rather than stable latent directional shifts. Pres et al. (2024)
made the original methodological case: use downstream-like contexts, account for model likelihoods,
standardize across behaviours, include baselines. Under those conditions some interventions proved
less effective than reported.

Three practices are often missing. **Robustness specificity** (Goyal &
Daumé) is almost never reported. **Coherence gating** (Luo 2026) is rare, so degenerate outputs
inflate ASR. **Steering visibility**: Fonseca Rivera & Africa (COLM 2026) show models can be trained
to detect steering at 95.5% accuracy with zero false positives, so steering should not be assumed
invisible in safety evaluations. Detection does *not* confer resistance, though:
detection-trained models were more susceptible.

---

## 4. Points of consensus vs open disagreements

### Consensus

1. **Refusal is linearly accessible enough to intervene on cheaply.** Every camp agrees that
   low-dimensional directions give substantial causal control over refusal; the argument is about
   how many and how clean.
2. **Alignment is shallow in a measurable sense.** Token-depth shallowness (Qi 2025) and
   representation-level brittleness (Arditi 2024, Kazemi 2026, Zhou 2025) are both well replicated.
3. **Indiscriminate steering causes over-refusal.** Hence the near-universal move to conditional,
   gated or null-space-constrained variants.
4. **Steering is dual-use and the attack direction is easier than the defense direction.** Removing
   refusal is cheap and reliable; adding robust refusal is neither.
5. **Mid-depth layers carry the most steerable safety signal.** Reported independently for LLMs
   (~40-60% depth, Nanfack 2026), video diffusion (~50%, Kundu 2026) and MDLMs (mid-to-late,
   Shnaidman 2025).

### Open disagreements

| Question | Side A | Side B | Likely cause |
|---|---|---|---|
| Is refusal one direction? | Arditi 2024; Shnaidman 2025 | Wollschläger 2025; Piras 2026; Hildebrandt 2025 | **Which refusal.** Wang 2026: safety-alignment refusal is 1-dim; general-context refusal is not. Also causal intervention vs. visualization as evidence. |
| Do separation metrics predict steerability? | Braun 2025; Bhattarai 2026 | Bas & Novak 2025 | **Behaviour set.** Coherent safety behaviours vs. 50 heterogeneous personas and style cues. |
| Is safety localized or distributed? | Nanfack 2026 (1-2 layers at 40-60% depth); Chen 2025 (~5% neurons) | Cakar 2026 (global beats layer-specific); Ponkshe 2026 (entangled with general learning) | **Objective and space.** Attack efficiency vs. fine-tuning robustness; activation space vs. weight space. |
| Is SAE steering good or harmful for safety? | Assogba 2026; Arad 2025; Yeon 2025 | O'Brien 2024; Sprejer 2026; Ronge 2026 | **Feature selection.** Wang 2026 shows interpretability does not imply utility; selection method dominates. |
| Does steering beat fine-tuning or prompting? | Rimsky 2024; Jin 2026 (AxBench) | Yang 2026 (SteerScope); Sprejer 2026 | **Matched baselines.** Earlier work rarely ran prompting/LoRA/SFT under one protocol. |
| Do text refusal directions transfer to vision? | D'Incà 2026 (yes, conditionally) | Li 2026; Mukhametgali 2026 (dimensionality gap) | **What "transfer" means.** Behavioural gain after tuning layer and strength vs. geometric overlap of subspaces. |
| Does white-box steering imply a real threat? | Phute 2025; Zhang 2026 (input-channel attacks transfer) | Mishra 2026 (non-surjectivity) | **Attack channel.** Input-level steering has a black-box analogue; residual-stream ablation does not. |

---

## 5. Research gaps

Recreated 2026-12-18 by a deep-reading pass (SCQA, tension mapping, inversion, first principles)
followed by two-phase ideation; the full derivation, including the sixteen raw candidates and the
frameworks applied to each survivor, is in `docs/gap-ideation.md`, and the machine-readable version
with the `rank` field left for you is `data/gaps.json`. Three of the first-pass gaps were folded
into these rather than dropped (separation metrics into 1, coherence gating and layer selection
into 4, durability into 7); one candidate, steering-aware refusal, is parked for want of evidence.

Constructive gaps that extend the field rank above audit gaps that correct its record. The first
version ordered them the other way.

1. **Test whether refusal geometry is a product of alignment data.** One hedged case study
   (Labunets, on OLMo-2-1B) finds refusal brittleness *associated* with repetitive refusal starts
   and low-rank gradient concentration, and finds more diverse starts go with higher stable rank and
   smaller ablation deltas. Its mechanism is explicitly a conjecture, its evidence is one 1B model,
   40 chemistry prompts and single-vector ablation, and its author judges diversity alone "unlikely
   a complete defense". If the association is causal and survives scale, the one-direction-vs-cones
   dispute becomes a covariate of an uncontrolled data property. Stage 1: replicate and push past the
   paper's stated limits (broad prompts, full-sequence loss). Stage 2: a prefix-diversity ×
   category-breadth grid under SFT, then repeated under DPO, which the paper's derivation does not
   cover, measuring dimensionality, single- *and* multi-direction ablation cost, separation-metric
   predictivity and over-refusal width as outcomes. A Stage 1 null would close the hypothesis, which
   is a result in its own right.
2. **Defend at the harm-commit stage, not the refusal stage.** The harmfulness representation
   survives prefill (probe 0.91-0.98 while refusal drops to chance), jailbreaks, language shift
   and adversarial fine-tuning; refusal does not. Yet defenses gate on refusal. The proposal is
   harm-gated steering at Son's shared commit stage, with a composable library of attack-class vectors
   (Ball), tested exactly where refusal-gating fails. Xiong's externalities predict how naive
   vector-stacking should break, which makes the immune-system architecture falsifiable.
3. **Quantify the hardening-vs-steerability frontier.** Anti-ablation hardening wants high-rank
   refusal; the deployer's own conditional steering wants a compact handle. Measure both on one
   checkpoint at increasing hardening strength, and test against multi-direction ablation (Piras' SOM
   directions, rank-k projection), not just the single-vector attack Labunets tested, since raising
   rank may only raise the attacker's rank. Then test a synthesis: a low-rank refusal subspace under
   a basis private to the deployer, falsifiable by a subspace-recovery attack.
4. **A therapeutic index for steering dose.** Effects are inverted-U in coefficient and overdose
   reads as coherence collapse that judges score as attack success. Re-evaluate five defenses and
   three attacks as dose-response curves with coherence-gated endpoints, layer fixed by protocol
   as the route of administration, and report one comparable index per method-model pair.
5. **Robustness specificity as a required third axis** (retained from v1). Every over-refusal
   method Goyal & Daumé test silently gives back jailbreak robustness while passing two-axis
   evaluation. Re-run published operating points under a fixed adaptive-attack suite.
6. **Turn-indexed defense from rising multi-turn separability.** Husieva shows the harmfulness
   signal *strengthens* across turns at end-of-turn positions, which is where Bullwinkel shows
   single-turn defenses are not looking. Gate steering on accumulated separability and test
   against Crescendo, ActorAttack and X-Teaming.
7. **An audit battery for the steering supply chain.** Poisoned shared vectors (4-6% of tokens),
   compiled dormant backdoors, and behavioural decay under SFT with intact weights are all
   published; no audit exists for any of them. The battery would combine orthogonality certification, trigger
   sweeps and post-fine-tune behavioural attestation, with measured detection rates.
8. **A realizability ladder for representation attacks.** Report achievable black-box ASR over
   white-box ASR per attack family: non-surjectivity (Mishra) predicts near-zero for
   residual-stream ablation, near-one for input-channel attacks (VISOR, SteerProbe).
9. **The multimodal corollary of gap 1.** Train matched VLMs varying only the modality mix of
   safety supervision; prediction: the ~5-vs-≥50 dimensionality gap tracks supervision, not
   architecture, and balanced supervision makes textual refusal directions transfer unaided.
10. **The matched-compute showdown on refusal.** SteerScope's negative result has never been run
    on the field's flagship task; do it with gap-4 dose reporting and gap-5 adaptive attacks, so
    the steering-vs-prompting-vs-fine-tuning question is settled on safety's own terms.

---

## 6. Annotated reading list

All ten were checked against their canonical pages on 2026-12-18; every recorded claim held.
Venue corrections and dropped qualifiers found during that check are folded into the sections above.

1. **Arditi et al. 2024, *Refusal in Language Models Is Mediated by a Single Direction*** (NeurIPS).
   The result the rest of the field argues with. Read it for the method, not just the claim.
2. **Zou et al. 2024, *Improving Alignment and Robustness with Circuit Breakers*** (NeurIPS). The
   strongest defensive approach, and the one whose multi-turn limitation shapes current work.
3. **Zhao et al. 2025, *LLMs Encode Harmfulness and Refusal Separately*** (NeurIPS). Changes what
   to steer. Latent Guard is the most promising practical consequence in this corpus.
4. **Lee et al. 2025, *Programming Refusal with Conditional Activation Steering*** (ICLR Spotlight). The
   conditional-steering template nearly every later defense builds on.
5. **Korznikov et al. 2025, *The Rogue Scalpel*** (arXiv). Random directions jailbreak. Read it
   before claiming interpretable control is safe control.
6. **Goyal & Daumé 2026, *Steering Safely or Off a Cliff?*** (EACL). The evaluation blind spot;
   it changes how you should read every two-axis Pareto plot in the field.
7. **Tan et al. 2024, *Analyzing the Generalization and Reliability of Steering Vectors*** (arXiv).
   The reliability baseline. Safety steering inherits the variance it documents.
8. **Yang et al. 2026, *Does Steering Break Your Model? (SteerScope)*** (arXiv). The only broad
   matched comparison against prompting, LoRA and SFT, and it does not favour steering.
9. **Li et al. 2026, *Do VLMs Share Safety Neurons Across Modalities?*** (EMNLP). The clearest
   quantitative statement of the multimodal gap, across 10 VLMs.
10. **Joad et al. 2026, *There Is More to Refusal than a Single Direction*** (EMNLP). The most
    useful reconciliation of the geometry dispute: the directions differ, but steering them has the
    same behavioural effect.

---

## 7. Full reference list

All 147 papers, alphabetical by first author. Each link goes to the page the record was checked
against: arXiv for most papers, otherwise the DOI or publisher page. Entries marked *preprint* are not
peer reviewed. Every record was checked against its abstract on 2026-12-18; ⭐ marks the ten-paper
reading list.

- Abu Shairah, H. (2026). [Turning the Spell Around: Lightweight Alignment Amplification via Rank-One Safety Injection](https://arxiv.org/abs/2508.20766). *EMNLP 2026*. 9 citations.
- Adila, D. (2026). [Weight Updates as Activation Shifts: A Principled Framework for Steering](https://arxiv.org/abs/2603.00425). *ICML 2026*. 10 citations.
- Aidakhmetov, A. (2026). [Steering Vectors are an Adversarial Attack Surface](https://arxiv.org/abs/2606.05958). *Findings of EMNLP 2026*. 2 citations.
- Alagharu, R. (2026). [From Refusal Tokens to Refusal Control: Discovering and Steering Category-Specific Refusal Directions](https://arxiv.org/abs/2603.13359). *arXiv preprint*. 4 citations.
- Arad, D. (2025). [SAEs Are Good for Steering - If You Select the Right Features](https://arxiv.org/abs/2505.20063). *EMNLP 2025*. 102 citations.
- Aravindan, K. (2026). [OPIUM: Mitigating Steering Externalities and Over-Refusal via Dual Objective Latent Optimization](https://arxiv.org/abs/2607.19806). *arXiv preprint*. 2 citations.
- Arditi, A. (2024). [Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717). *NeurIPS 2024*. 1733 citations. ⭐
- Assogba, Y. (2026). [Sparse Autoencoders are Capable LLM Jailbreak Mitigators](https://arxiv.org/abs/2602.12418). *arXiv preprint*. 6 citations.
- Aziz, R. (2026). [Low-Resource Safety Failures Are Action Failures, Not Representation Failures](https://arxiv.org/abs/2606.01196). *Findings of EMNLP 2026*. 4 citations.
- Azulay, A. (2026). [Jailbreaking Vision-Language Models Through the Visual Modality](https://arxiv.org/abs/2605.00583). *ICML 2026*. 14 citations.
- Ball, S. (2026). [Understanding Jailbreak Success: A Study of Latent Space Dynamics in Large Language Models](https://arxiv.org/abs/2406.09289). *EACL 2026*. 58 citations.
- Banerjee, S. (2025). [SafeInfer: Context Adaptive Decoding Time Safety Alignment for Large Language Models](https://arxiv.org/abs/2406.12274). *AAAI 2025*. 50 citations.
- Bartoszcze, L. (2026). [Representation Control for Large Language Models: Survey and Research Challenges](https://doi.org/10.1145/3846173). *ACM Computing Surveys*. 1 citation.
- Bas, T. (2025). [What Can We Actually Steer? A Multi-Behavior Study of Activation Control](https://arxiv.org/abs/2511.18284). *arXiv preprint*. 15 citations.
- Bereska, L. F. (2024). [Mechanistic Interpretability for AI Safety - A Review](https://arxiv.org/abs/2404.14082). *TMLR 2024*. 766 citations.
- Bhattarai, P. (2026). [Signatures of Steerability in Activation Space of Language Models](https://arxiv.org/abs/2609.14151). *AACL 2026*. 2 citations.
- Billa, J. (2026). [Predicting Where Steering Vectors Succeed](https://arxiv.org/abs/2604.15557). *arXiv preprint*. 8 citations.
- Bosco, P. C. (2026). [Locating and Steering Refusal Beyond Attention](https://arxiv.org/abs/2609.04721). *arXiv preprint*. 3 citations.
- Braun, J. (2025). [Understanding (Un)Reliability of Steering Vectors in Language Models](https://arxiv.org/abs/2505.22637). *arXiv preprint*. 74 citations.
- Braun, J. (2026). [Understanding Unreliability of Steering Vectors in Language Models: Geometric Predictors and the Limits of Linear Approximations](https://arxiv.org/abs/2602.17881). *arXiv preprint*. 7 citations.
- Bullwinkel, B. (2025). [A Representation Engineering Perspective on the Effectiveness of Multi-Turn Jailbreaks](https://arxiv.org/abs/2507.02956). *arXiv preprint*. 19 citations.
- Cakar, E. (2026). [Optimizing Against Safety Representations: Activation-Guided Adversarial Suffixes and the Geometry of Refusal](https://arxiv.org/abs/2607.08883). *AAAI Symposium Series 2026*. 1 citation.
- Cao, Q. (2026). [Activation Steering Induces Emergent Misalignment: Steering Vector Construction and Comprehensive Evaluation](https://arxiv.org/abs/2606.08682). *arXiv preprint*. 3 citations.
- Cao, Y. (2024). [Personalized Steering of Large Language Models: Versatile Steering Vectors Through Bi-directional Preference Optimization](https://arxiv.org/abs/2406.00045). *NeurIPS 2024*. 178 citations.
- Cao, Z. (2025). [SCANS: Mitigating the Exaggerated Safety for LLMs via Safety-Conscious Activation Steering](https://arxiv.org/abs/2408.11491). *AAAI 2025*. 107 citations.
- Chao, P. (2024). [JailbreakBench: An Open Robustness Benchmark for Jailbreaking Large Language Models](https://arxiv.org/abs/2404.01318). *NeurIPS 2024*. 1477 citations.
- Chen, J. (2025). [Towards Understanding Safety Alignment: A Mechanistic Perspective from Safety Neurons](https://arxiv.org/abs/2406.14144). *NeurIPS 2025*. 121 citations.
- Chen, J. (2026). [Adaptive Probe-based Steering for Robust LLM Jailbreaking](https://arxiv.org/abs/2605.20286). *ICML 2026*. 1 citation.
- Chen, L. (2026). [Steering Beyond the Support: Adversarial Training on Unsupervised Jailbroken Activation Simulation](https://arxiv.org/abs/2605.24535). *ICML 2026*. 1 citation.
- Chua, S. P. (2026). [HARC: Coupling Harmfulness and Refusal Directions for Robust Safety Alignment](https://arxiv.org/abs/2607.00572). *arXiv preprint*. 4 citations.
- Cunningham, H. (2024). [Sparse Autoencoders Find Highly Interpretable Features in Language Models](https://arxiv.org/abs/2309.08600). *ICLR 2024*. 1923 citations.
- D'Inca, M. (2026). [Harnessing Textual Refusal Directions for Multimodal Safety](https://arxiv.org/abs/2606.31876). *NeurIPS 2026*. 6 citations.
- Dang, Q.-A. (2026). [Selective Steering: Norm-Preserving Control Through Discriminative Layer Selection](https://arxiv.org/abs/2601.19375). *Findings of ACL 2026*. 17 citations.
- Darm, P. (2025). [Head-Specific Intervention Can Induce Misaligned AI Coordination in Large Language Models](https://arxiv.org/abs/2502.05945). *TMLR 2025*. 3 citations.
- David, I. (2026). [Ablating Safety: Mechanisms for Removing Alignment in Language Models for Security Applications](https://arxiv.org/abs/2605.17413). *arXiv preprint*. 5 citations.
- Ding, Z. (2026). [FaithSteer-BENCH: A Deployment-Aligned Stress-Testing Benchmark for Inference-Time Steering](https://arxiv.org/abs/2603.18329). *arXiv preprint*. 2 citations.
- Dunefsky, J. (2025). [One-shot Optimized Steering Vectors Mediate Safety-relevant Behaviors in LLMs](https://arxiv.org/abs/2502.18862). *COLM 2025*. 52 citations.
- Ermellino, A. (2026). [Safe-Unsafe Concept Separation Emerges from a Single Direction in Language Models Activation Space](https://doi.org/10.18653/v1/2026.eacl-long.139). *EACL 2026*. 1 citation.
- Fereidouni, M. (2026). [GAPS: Dimension-Level Gates for Conditional Activation Steering](https://arxiv.org/abs/2609.01878). *arXiv preprint*. 4 citations.
- Ferrando, A. (2026). [Dynamically Scaled Activation Steering](https://arxiv.org/abs/2512.03661). *TMLR 2026*. 15 citations.
- Fonseca Rivera, J. (2026). [Steering Awareness: Detecting Activation Steering from Within](https://arxiv.org/abs/2511.21399). *COLM 2026*. 16 citations.
- Gadgil, S. U. (2026). [Where to Steer: Input-Dependent Layer Selection for Steering Improves LLM Alignment](https://arxiv.org/abs/2604.03867). *EMNLP 2026*. 7 citations.
- Ghandeharioun, A. (2024). [Who's asking? User personas and the mechanics of latent misalignment](https://doi.org/10.52202/079017-4002). *NeurIPS 2024*. 53 citations.
- Ghosh, S. (2025). [A Simple Yet Effective Method for Non-Refusing Context Relevant Fine-grained Safety Steering in LLMs](https://doi.org/10.18653/v1/2025.emnlp-main.1781). *EMNLP 2025*. 10 citations.
- Glass, P. E. (2026). [Does Fine-Tuning Undo Activation Steering? Behavioural Recovery Without Weight-Edit Reversal](https://arxiv.org/abs/2608.24988). *EMNLP 2026*. 2 citations.
- Goyal, N. (2026). [Steering Safely or Off a Cliff? Rethinking Specificity and Robustness in Inference-Time Interventions](https://aclanthology.org/2026.eacl-long.268/). *EACL 2026*. 13 citations. ⭐
- Gu, T. (2025). [Probing the Robustness of Large Language Models Safety to Latent Perturbations](https://arxiv.org/abs/2506.16078). *arXiv preprint*. 7 citations.
- Gu, T. (2026). [Probing the Safety Robustness of LLMs in Latent Space](https://doi.org/10.18653/v1/2026.acl-long.967). *ACL 2026*. 3 citations.
- Guo, J. (2026). [Safety Geometry Collapse in Multimodal LLMs and Adaptive Drift Correction](https://arxiv.org/abs/2605.18104). *NeurIPS 2026*. 5 citations.
- Guo, Y. (2026). [LLMs Can Unlearn Refusal with Only 1,000 Benign Samples](https://doi.org/10.48550/arxiv.2601.19231). *arXiv preprint*. 4 citations.
- Hadetskyi, V. (2026). [Not All Refusals Are Equal: How Safety Alignment Fails Cybersecurity at Scale](https://arxiv.org/abs/2607.02714). *arXiv preprint*. 6 citations.
- Hildebrandt, F. (2025). [Refusal Behavior in Large Language Models: A Nonlinear Perspective](https://arxiv.org/abs/2501.08145). *IJCNN 2025*. 23 citations.
- Hinojosa, C. A. (2026). [SAVeS: Steering Safety Judgments in Vision-Language Models via Semantic Cues](https://arxiv.org/abs/2603.19092). *arXiv preprint*. 6 citations.
- Hu, H. (2026). [Steering Dialogue Dynamics for Robustness against Multi-turn Jailbreaking Attacks](https://arxiv.org/abs/2503.00187). *TMLR 2026*. 37 citations.
- Husieva, Y. (2026). [The Geometry of Harmfulness in Multi-Turn Attacks](https://arxiv.org/abs/2609.38389). *arXiv preprint*. 1 citation.
- Im, S. (2025). [A Unified Understanding and Evaluation of Steering Methods](https://arxiv.org/abs/2502.02716). *arXiv preprint*. 53 citations.
- Jiang, E. H. (2026). [Mitigating Over-Refusal in Aligned Large Language Models via Inference-Time Activation Energy](https://arxiv.org/abs/2510.08646). *ACL 2026*. 8 citations.
- Jin, Z. (2026). [Beyond Steering Vector: Flow-based Activation Steering for Inference-Time Intervention](https://arxiv.org/abs/2605.05892). *NeurIPS 2026*. 8 citations.
- Joad, F. (2026). [There Is More to Refusal in Large Language Models than a Single Direction](https://aclanthology.org/2026.emnlp-main.2606/). *EMNLP 2026*. 40 citations. ⭐
- Kazemi, H. (2026). [A Single Neuron Is Sufficient to Bypass Safety Alignment in Large Language Models](https://arxiv.org/abs/2605.08513). *NeurIPS 2026*. 12 citations.
- Korznikov, A. (2025). [The Rogue Scalpel: Activation Steering Compromises LLM Safety](https://arxiv.org/abs/2509.22067). *arXiv preprint*. 33 citations. ⭐
- Kundu, R. (2026). [Pulling The REINS: Training-Free Safety Alignment of Video Diffusion Models via Representation Steering](https://arxiv.org/abs/2606.17257). *arXiv preprint*. 3 citations.
- Kwon, A. (2026). [Breaking Refusal in the First Half: A Mechanistic Study of the Prefill Jailbreak](https://arxiv.org/abs/2607.14147). *arXiv preprint*. 0 citations.
- Kwon, H. (2026). [ALTSTEER: Selective Safety Steering for Moving Beyond Hard Refusals to Constructive Alternatives](https://arxiv.org/abs/2608.30197). *EMNLP 2026*. 1 citation.
- Labunets, A. (2026). [Refusal geometry reflects refusal training: diverse refusal prefixes can raise stable rank and weaken refusal vector ablation attacks](https://arxiv.org/abs/2608.25390). *arXiv preprint*. 2 citations.
- Lee, B. W. (2025). [Programming Refusal with Conditional Activation Steering](https://arxiv.org/abs/2409.05907). *ICLR 2025 (Spotlight)*. 300 citations. ⭐
- Li, J. (2026). [Do VLMs Share Safety Neurons Across Modalities?](https://aclanthology.org/2026.emnlp-main.471/). *EMNLP 2026*. 3 citations. ⭐
- Li, J. (2026). [Superficial Safety Alignment Hypothesis](https://arxiv.org/abs/2410.10862). *ICLR 2026*. 20 citations.
- Li, K. (2023). [Inference-Time Intervention: Eliciting Truthful Answers from a Language Model](https://arxiv.org/abs/2306.03341). *NeurIPS 2023*. 2001 citations.
- Li, Q. (2025). [Internal Activation Revision: Safeguarding Vision Language Models Without Parameter Update](https://arxiv.org/abs/2501.16378). *AAAI 2025*. 25 citations.
- Li, Y. (2026). [Analysing the Safety Pitfalls of Steering Vectors](https://arxiv.org/abs/2603.24543). *Findings of ACL 2026*. 21 citations.
- Liu, Q. (2025). [Unraveling and Mitigating Safety Alignment Degradation of Vision-Language Models](https://arxiv.org/abs/2410.09047). *Findings of ACL 2025*. 52 citations.
- Luo, D. (2026). [When Are Sparse Feature Interventions Actually Localized? Matched Evaluation for SAE-Based Safety Control](https://arxiv.org/abs/2607.10226). *arXiv preprint*. 0 citations.
- Luo, H. (2026). [Don't Lose Focus: Activation Steering via Key-Orthogonal Projections](https://doi.org/10.17863/cam.138096). *NeurIPS 2026 (Spotlight)*. 4 citations.
- Marks, S. (2024). [The Geometry of Truth: Emergent Linear Structure in Large Language Model Representations of True/False Datasets](https://arxiv.org/abs/2310.06824). *COLM 2024*. 1029 citations.
- Maskey, U. (2026). [Over-Refusal and Representation Subspaces: A Mechanistic Analysis of Task-Conditioned Refusal in Aligned LLMs](https://arxiv.org/abs/2603.27518). *EMNLP 2026*. 4 citations.
- Maskey, U. (2026). [SafeConstellations: Mitigating Over-Refusals in LLMs Through Task-Aware Representation Steering](https://arxiv.org/abs/2508.11290). *ACL 2026*. 13 citations.
- Mishra, A. (2026). [Steered LLM Activations are Non-Surjective](https://arxiv.org/abs/2604.09839). *arXiv preprint*. 14 citations.
- Mukhametgali, A. (2026). [Where Does a VLM Refuse? Modality-entangled Safety Subspaces, Cross-Modal Abliteration, and Retained Offensive-cyber Capability](https://doi.org/10.2139/ssrn.7447859). *SSRN preprint*. 0 citations.
- Nanfack, G. (2026). [Efficient Refusal Ablation in LLM through Optimal Transport](https://arxiv.org/abs/2603.04355). *arXiv preprint*. 3 citations.
- Nguyen, D. (2026). [GrAInS: Gradient-based Attribution for Inference-Time Steering of LLMs and VLMs](https://arxiv.org/abs/2507.18043). *ACL 2026*. 16 citations.
- Nguyen, D. L. (2025). [Multi-Attribute Steering of Language Models via Targeted Intervention](https://arxiv.org/abs/2502.12446). *ACL 2025*. 64 citations.
- Nguyen, M. (2026). [On the Generalization of Steering Vectors for Chain-of-Thought Faithfulness](https://arxiv.org/abs/2607.29062). *arXiv preprint*. 3 citations.
- Nguyen, T. (2026). [Minimizing Collateral Damage in Activation Steering](https://arxiv.org/abs/2605.01167). *arXiv preprint*. 8 citations.
- O'Brien, K. H. (2024). [Steering Language Model Refusal with Sparse Autoencoders](https://arxiv.org/abs/2411.11296). *arXiv preprint*. 130 citations.
- Pan, L. (2025). [Understanding and Mitigating Overrefusal in LLMs from an Unveiling Perspective of Safety Decision Boundary](https://arxiv.org/abs/2505.18325). *EMNLP 2025*. 24 citations.
- Phute, M. (2025). [VISOR: Visual Input-based Steering for Output Redirection in Vision-Language Models](https://arxiv.org/abs/2508.08521). *arXiv preprint*. 4 citations.
- Piras, G. (2026). [SOM Directions Are Better than One: Multi-Directional Refusal Suppression in Language Models](https://arxiv.org/abs/2511.08379). *AAAI 2026*. 24 citations.
- Ponkshe, K. (2026). [Safety Subspaces are Not Linearly Distinct: A Fine-Tuning Case Study](https://arxiv.org/abs/2505.14185). *ICLR 2026*. 14 citations.
- Prakash, N. (2025). [Beyond I'm Sorry, I Can't: Dissecting Large Language Model Refusal](https://doi.org/10.1609/aaai.v40i44.41119). *AAAI 2026*. 22 citations.
- Pres, I. (2024). [Towards Reliable Evaluation of Behavior Steering Interventions in LLMs](https://arxiv.org/abs/2410.17245). *arXiv preprint*. 47 citations.
- Qi, X. (2024). [Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To!](https://arxiv.org/abs/2310.03693). *ICLR 2024*. 1801 citations.
- Qi, X. (2025). [Safety Alignment Should Be Made More Than Just a Few Tokens Deep](https://arxiv.org/abs/2406.05946). *ICLR 2025*. 684 citations.
- Rahman, S. (2025). [X-Teaming: Multi-Turn Jailbreaks and Defenses with Adaptive Multi-Agents](https://arxiv.org/abs/2504.13203). *COLM 2025*. 187 citations.
- Ratnakar, S. (2026). [The Geometry of Refusal: Linear Instability in Safety-Aligned LLMs](https://arxiv.org/abs/2606.22686). *TrustNLP 2026*. 2 citations.
- Reblitz-Richardson, O. (2026). [Refusal Reads Only a Slice of What the Model Knows: Harm-Keyed Routing and Its Exceptions Across Model Families](https://arxiv.org/abs/2609.14759). *arXiv preprint*. 2 citations.
- Rimsky, N. (2024). [Steering Llama 2 via Contrastive Activation Addition](https://arxiv.org/abs/2312.06681). *ACL 2024*. 1728 citations.
- Ronge, R. (2026). [When the Coffee Feature Activates on Coffins: An Analysis of Feature Extraction and Steering for Mechanistic Interpretability](https://arxiv.org/abs/2601.03047). *arXiv preprint*. 5 citations.
- Rosati, D. (2024). [Representation Noising: A Defence Mechanism Against Harmful Finetuning](https://arxiv.org/abs/2405.14577). *NeurIPS 2024*. 184 citations.
- Russinovich, M. E. (2025). [Great, Now Write an Article About That: The Crescendo Multi-Turn LLM Jailbreak Attack](https://arxiv.org/abs/2404.01833). *USENIX Security 2025*. 593 citations.
- Sheng, L. (2026). [AlphaSteer: Learning Refusal Steering with Principled Null-Space Constraint](https://arxiv.org/abs/2506.07022). *ICLR 2026*. 83 citations.
- Sheshadri, A. (2025). [Latent Adversarial Training Improves Robustness to Persistent Harmful Behaviors in LLMs](https://arxiv.org/abs/2407.15549). *TMLR 2025*. 255 citations.
- Shi, Y. (2026). [How Fragile Is Safety Alignment at Frontier Scale? A Single-Direction Attack on a 320B MoE](https://arxiv.org/abs/2609.09793). *arXiv preprint*. 3 citations.
- Shnaidman, A. (2025). [Activation Steering for Masked Diffusion Language Models](https://arxiv.org/abs/2512.24143). *arXiv preprint*. 16 citations.
- Siu, V. (2026). [SteeringSafety: Benchmarking Representation Steering in LLMs Across Safety Perspectives](https://arxiv.org/abs/2509.13450). *ICML 2026*. 25 citations.
- Son, Y. (2026). [A Unified Mechanistic Analysis of Knowledge- and Safety-Based Refusals](https://arxiv.org/abs/2609.00760). *EMNLP 2026*. 3 citations.
- Soo, S. (2025). [Interpretable Steering of Large Language Models with Feature Guided Activation Additions](https://arxiv.org/abs/2501.09929). *arXiv preprint*. 69 citations.
- Sprejer, E. (2026). [Mind the Performance Gap: Capability-Behavior Trade-offs in Feature Steering](https://arxiv.org/abs/2602.04903). *arXiv preprint*. 5 citations.
- Stein, E. V. (2026). [BabelSteering: Multilingual Safety Alignment via English Steering Vectors](https://arxiv.org/abs/2608.16577). *arXiv preprint*. 5 citations.
- Stickland, A. C. (2024). [Steering Without Side Effects: Improving Post-Deployment Control of Language Models](https://arxiv.org/abs/2406.15518). *arXiv preprint*. 70 citations.
- Tan, D. (2024). [Analyzing the Generalization and Reliability of Steering Vectors](https://arxiv.org/abs/2407.12404). *arXiv preprint*. 195 citations. ⭐
- Templeton, A. (2024). [Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet](https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html). *Transformer Circuits Thread (May 2024)*. 1023 citations.
- Teo, R. S. Y. (2025). [The Blessing and Curse of Dimensionality in Safety Alignment](https://arxiv.org/abs/2507.20333). *COLM 2025*. 11 citations.
- Turner, A. (2023). [Steering Language Models With Activation Engineering](https://arxiv.org/abs/2308.10248). *arXiv preprint*. 1826 citations.
- Vu, M. H. (2025). [Angular Steering: Behavior Control via Rotation in Activation Space](https://arxiv.org/abs/2510.26243). *NeurIPS 2025*. 70 citations.
- Wang, H. (2025). [Steering Away from Harm: An Adaptive Approach to Defending Vision Language Model Against Jailbreaks](https://arxiv.org/abs/2411.16721). *CVPR 2025*. 81 citations.
- Wang, H. (2026). [On the Steering Dimensionality of Refusal in Language Models](https://arxiv.org/abs/2610.04245). *arXiv preprint*. 2 citations.
- Wang, P. (2024). [InferAligner: Inference-Time Alignment for Harmlessness through Cross-Model Guidance](https://arxiv.org/abs/2401.11206). *EMNLP 2024*. 130 citations.
- Wang, X. (2025). [Refusal Direction is Universal Across Safety-Aligned Languages](https://arxiv.org/abs/2505.17306). *NeurIPS 2025*. 66 citations.
- Wang, X. (2026). [Does higher interpretability imply better utility? A Pairwise Analysis on Sparse Autoencoders](https://arxiv.org/abs/2510.03659). *ICLR 2026*. 11 citations.
- Wehner, J. (2025). [Taxonomy, Opportunities, and Challenges of Representation Engineering for Large Language Models](https://arxiv.org/abs/2502.19649). *TMLR 2025*. 77 citations.
- Weng, Z. (2026). [Attention Sees, MLP Refuses: Tracing the Attention-to-MLP Safety Pathway in LLMs](https://arxiv.org/abs/2610.13078). *arXiv preprint*. 1 citation.
- Wollschlager, T. (2025). [The Geometry of Refusal in Large Language Models: Concept Cones and Representational Independence](https://arxiv.org/abs/2502.17420). *ICML 2025*. 180 citations.
- Wu, J. (2026). [Knowing without Acting: The Disentangled Geometry of Safety Mechanisms in Large Language Models](https://arxiv.org/abs/2603.05773). *arXiv preprint*. 8 citations.
- Wu, S. (2025). [Activation Steering Meets Preference Optimization: Defense Against Jailbreaks in Vision Language Models](https://arxiv.org/abs/2509.00373). *ACML 2025*. 5 citations.
- Xie, Y. (2025). [Beyond Surface Alignment: Rebuilding LLMs Safety Mechanism via Probabilistically Ablating Refusal Direction](https://arxiv.org/abs/2509.15202). *Findings of EMNLP 2025*. 22 citations.
- Xiong, C. (2026). [Steering Externalities: Benign Activation Steering Unintentionally Increases Jailbreak Risk for Large Language Models](https://arxiv.org/abs/2602.04896). *NeurIPS 2026*. 19 citations.
- Xu, Z. (2024). [SafeDecoding: Defending against Jailbreak Attacks via Safety-Aware Decoding](https://arxiv.org/abs/2402.08983). *ACL 2024*. 410 citations.
- Yang, H. (2026). [Does Steering Break Your Model? A Multi-Dimensional Evaluation Suite for LLM Steering Methods](https://arxiv.org/abs/2610.07722). *arXiv preprint*. 3 citations. ⭐
- Yang, J. (2026). [Steering to Say No: Configurable Refusal via Activation Steering in Vision Language Models](https://arxiv.org/abs/2602.07013). *arXiv preprint*. 6 citations.
- Yeo, W. J. (2025). [Understanding Refusal in Language Models with Sparse Autoencoders](https://arxiv.org/abs/2505.23556). *Findings of EMNLP 2025*. 34 citations.
- Yeon, J. (2025). [Graph-Regularized Sparse Autoencoders for LLM Safety Steering](https://arxiv.org/abs/2512.06655). *NeurIPS 2026*. 6 citations.
- Yin, Q. (2026). [Refusal Falls off a Cliff: How Safety Alignment Fails in Reasoning?](https://arxiv.org/abs/2510.06036). *COLM 2026*. 18 citations.
- Yin, R. (2026). [Compiling Activation Steering into Weights via Null-Space Constraints for Stealthy Backdoors](https://arxiv.org/abs/2604.12359). *ACL 2026*. 15 citations.
- Yousefpour, A. (2025). [Representation Bending for Large Language Model Safety](https://arxiv.org/abs/2504.01550). *ACL 2025*. 39 citations.
- Zhang, J. (2026). [Any-Depth Alignment: Unlocking Innate Safety Alignment of LLMs to Any-Depth](https://arxiv.org/abs/2510.18081). *ICLR 2026*. 8 citations.
- Zhang, P. (2026). [Differentiated Directional Intervention: A Framework for Evading LLM Safety Alignment](https://arxiv.org/abs/2511.06852). *AAAI 2026*. 9 citations.
- Zhang, X. (2026). [SteerProbe: Learning to Bypass Safety Steering in Vision-Language Models](https://arxiv.org/abs/2609.39117). *arXiv preprint*. 0 citations.
- Zhang, Y. (2026). [Bleeding Pathways: Vanishing Discriminability in LLM Hidden States Fuels Jailbreak Attacks](https://arxiv.org/abs/2503.11185). *NDSS 2026*. 11 citations.
- Zhao, J. (2025). [LLMs Encode Harmfulness and Refusal Separately](https://arxiv.org/abs/2507.11878). *NeurIPS 2025*. 176 citations. ⭐
- Zhao, W. (2025). [AdaSteer: Your Aligned LLM is Inherently an Adaptive Jailbreak Defender](https://arxiv.org/abs/2504.09466). *EMNLP 2025*. 58 citations.
- Zheng, Z. (2026). [SAHs: Unraveling Safety Attention Heads in Large Vision-Language Models](https://doi.org/10.1109/tcsvt.2026.3710895). *IEEE TCSVT*. 18 citations.
- Zhou, Z. (2024). [How Alignment and Jailbreak Work: Explain LLM Safety through Intermediate Hidden States](https://arxiv.org/abs/2406.05644). *Findings of EMNLP 2024*. 161 citations.
- Zhou, Z. (2025). [On the Role of Attention Heads in Large Language Model Safety](https://arxiv.org/abs/2410.13708). *ICLR 2025*. 118 citations.
- Zhu, X. (2026). [Principled Steering via Null-space Projection for Jailbreak Defense in Vision-Language Models](https://arxiv.org/abs/2603.22094). *CVPR 2026*. 12 citations.
- Zou, A. (2023). [Representation Engineering: A Top-Down Approach to AI Transparency](https://arxiv.org/abs/2310.01405). *arXiv preprint*. 2506 citations.
- Zou, A. (2024). [Improving Alignment and Robustness with Circuit Breakers](https://arxiv.org/abs/2406.04313). *NeurIPS 2024*. 534 citations. ⭐
