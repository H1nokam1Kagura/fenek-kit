# Explore FENEK

[Purpose, users and examples](../index.html) · [Question gallery](../gallery/index.html) · [Public packages](distribution.md)

## How Fenek works: the explainer

Fenek is a controlled agentic workflow for scientific questions. A person asks a question; language models
help turn it into a goal and a plan; deterministic code runs the science, checks it, recomputes it and decides
whether it may be released. The design aim is that no model output, however fluent, can by itself cause a
calculation to run, a number to change, or a result to be released.

This folder explains the parts. The site starts with a [purpose and examples page](../index.html) and a [question gallery](../gallery/index.html). Its technical walkthrough includes [`architecture.html`](../architecture.html), a six-tab pre-read
(it includes a scripted what-if fault simulator); [`runs.html`](../runs.html), a step-by-step playback of four
historical recorded runs; and [`examples.html`](../examples.html), worked examples on synthetic inputs. The
playback displays saved records; the examples compute on synthetic inputs. Optional live requests apply only to
the what-if model replies, which can fall back to labelled scripted replies. System 1 remains scripted there.

## The parts

```mermaid
flowchart TB
  H[Human: asks, authorizes] --> C
  A[Agents: compilers, planner, reviewer, verifier] <--> C
  T[Model tiers: EFFICIENT, WORKHORSE, REASONING, TYPED INFERENCE] --- A
  S1[System 1: observes; code acts] <--> C
  C[Controller: deterministic code<br/>stage order, gates, fingerprint, replay, release] --> K[Scientific skill]
  G[Grader and simulator] -.checks.-> C
```

| Part | Page | In one line |
|---|---|---|
| Human | [roles/human.md](roles/human.md) | Asks the question and alone authorizes the exact goal. |
| Task contract | [roles/task-contract.md](roles/task-contract.md) | The typed goal, its fingerprint, and the request ledger it is built from. |
| Agents | [roles/agents.md](roles/agents.md) | Model roles that propose: compilers, planner, reviewer, verifier. |
| Model tiers and cascades | [roles/model-tiers.md](roles/model-tiers.md) | Which model serves each role, and when a decision moves up a rung. |
| System 1 | [roles/system1.md](roles/system1.md) | A fast pinned model that observes at declared points; code applies the action policy. |
| Controller | [roles/controller.md](roles/controller.md) | Deterministic code that owns the stages, the gates, the replay and the release. |
| Scientific skill | [roles/skill.md](roles/skill.md) | A registered, deterministic calculation; here a toy rainfall-onset rule. |
| Grader and simulator | [roles/grader-simulator.md](roles/grader-simulator.md) | Injects faults and checks the outcome, independently of the engine. |

The [design principles](principles.md) tie the parts together; each one is linked to the demo step that shows it.
The whole-system diagram on the pre-read's sixth tab is explained box by box in [how-it-works.md](how-it-works.md).

## Packs

Five concepts: Weather, Geo, Agriculture (crops and livestock), Finance and Impact. See
[packs.md](packs.md).

## The stages of one run

`CAPTURED → SOURCE_CHECKED → GOAL_COMPILED → FINGERPRINTED → PLAN_VALIDATED → REVIEW_APPROVED → AUTHORIZED →
COMPUTED → CHECKED → REPLAYED → VERIFIED → RELEASED`, then the run is graded.

The authors report that the full system's rainfall onset track uses the same shape: capture, source check, goal check, plan validation, review,
authorization, calculation, its check, an optional map, a strict data replay, final verification and release.
The demo keeps that shape and drops the map.

## The recorded runs

Four author-reported runs of the full system, shown as sanitised recorded playback: an onset map (code defers two steps to larger models),
dry spells (no System 1 steps deferred), a privacy hold (System 1 observes the outgoing message as possibly personal and
code stops the send, so nothing is sent or released) and a livestock heat-stress run (System 1 is unavailable once, and
code defers that step to a WORKHORSE model). The pane displays the supplied records; it does not rerun the models or recompute the original science. The public files alone do not independently establish historical provenance. Beyond the parts above, the records describe
more checks: the outgoing privacy check before every model call, the scope check, the next-skill choice, and
after release an answer check that ties each number and claim in the drafted answer to the released result (watch
only in these runs: it records, it does not change the answer; the full system can set a route to block a
mismatched answer instead).

## Reading the evidence and uncertainty

A computational replay checks whether the stated calculation reproduces its result from the stated inputs. Browser playback of a recorded narrative does not perform that check. Computational replay does not
establish that the inputs are accurate, the assumptions fit the situation, or the model predicts the real
world well. Agreement between two models can share the same mistake. Read the inputs, assumptions, checks
and remaining uncertainty together. This site shows selected sanitised trace descriptions, not a scientific
bundle with everything a visitor needs to reproduce the original results.

The intended interaction is to make the unresolved choice clearer: what evidence supports each option,
where evidence conflicts, which trade-off remains, and what small next check could change the decision.
Asking, holding a step and using an authorized default are different actions; the applicable policy determines
which is appropriate. Holding a step need not discard the goal or completed work. This is an interaction
principle, not a claim that every illustrated adapter implements every action.

## Refereeing the rules, not choosing the winner

The selected paths differ by check. Each starts from the original source, which is kept alongside every
observation:

| Check | Selected path |
|---|---|
| **Goal-fidelity check** | source → System 1 typed observation → an EFFICIENT language model interprets → a small-model referee checks |
| **Field extraction** | source → System 1 typed observation → an EFFICIENT language model interprets; no referee |
| **Evidence support** | source → System 1 typed observation → an EFFICIENT language model interprets; no referee |

These paths are selected designs: they are not executed in the browser. In the full system the authors report the goal-fidelity check runs where a route configures it, as an advisory step. It does not gate release. Across all three, unknown stays unknown, the person keeps
authority, and code applies only an authorised choice; an unresolved choice returns to the person with one
focused question. An explicit hold or not-now response remains pending without another question. Model
agreement does not substitute for the person's authorization.

Where a referee is used, it compares the interpretation with the original request and agreed rules. It does
not vote for a preferred answer, choose the best investment or settle a person's trade-off. The referee is kept
for the goal-fidelity check as a design choice, not a finding: it is an advisory check recorded in the trace,
with no demonstrated benefit so far. Its verdict is a recorded observation; code and the person decide, and a
pass does not grant authority. In a targeted test it passed a case known to be wrong, it wrongly rejected some
good results, and its scores are uncalibrated.

In the maize example, the goal-fidelity check asks whether the requested county, seasons and maize duration
were kept, and whether a choice the person has not made stayed pending. Field extraction covers the index,
the GDD units and the return denominator; a field the request leaves out stays unknown. Evidence support
covers keeping synthetic results apart from observations, keeping missing years visible, and not treating an
excess-wetness index as proof of flood damage. Whether to choose short maize, long maize or insurance remains
a substantive choice. Passing a rules check is not proof of a good outcome. The local illustration uses
deterministic calculations; it does not run System 1, a language model or a referee.

## What the what-if view simplifies

- One task, one toy skill, two invented districts, a 70-day synthetic season.
- Model replies are scripted unless you switch on Live mode.
- The planner climbs three labelled tiers; the recorded runs show the full set: REASONING, WORKHORSE, EFFICIENT,
  TYPED INFERENCE (System 1) and CODE.
- Fingerprints and bindings are real SHA-256 hashes, but this browser toy has no checkpoints, no resume, no child
  processes and no metering. The authors report that the full system supports resume and reuse of eligible completed work.

---
Fenek Kit v0.1.0. See [MIRROR.md](../MIRROR.md).

## Recipe gallery

[Open the gallery](../gallery/index.html); [settings and replay limits](recipe-gallery.md).
