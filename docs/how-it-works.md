# How it works: the whole-system diagram, box by box

The pre-read's sixth tab ([`index.html`](../index.html)) shows one diagram of the full system
([`img/how-it-works.svg`](../img/how-it-works.svg)). This page reads it box by box. It is a design overview: the pages
in this kit run only part of the system, and the four recorded runs do not exercise every route the diagram shows.

## The idea in one line

For a complementary view of shared engine and domain-pack responsibilities, see
[Reading the kit as the system evolves](evolution.md). It does not replace the recorded-stage explanation here.

A person asks and approves the exact goal; models turn the question into a request and a plan; code fixes the goal,
runs the checks and releases the result. No model authorizes anything.

## How to read it

- **Box badges** say what kind of actor a box is: USER (a person), MODEL (a language model and its prompt), CODE
  (deterministic code), SKILL (a scientific method) and EVAL (evaluation, outside the run).
- **Chip colours** inside a box say which tier runs that step: REASONING, WORKHORSE, EFFICIENT, TYPED INFERENCE
  (System 1, the small typed-inference model) or CODE. The tiers are explained in [roles/model-tiers.md](roles/model-tiers.md).
- **Solid** boxes and chips are the core flow. **Dashed** ones are optional, advisory or evaluation roles.
- The numbers 1 to 4 follow the main flow. The grader, simulator and explainer are unnumbered: they are not stages
  of the calculation.

## The main flow

**Question.** A person asks in plain language.

**1 Assistant (models).** Turns the question into an explicit, typed request.
- Three goal compilers (WORKHORSE) each write the goal independently.
- A planner (REASONING) proposes the steps; a repairer (REASONING) can propose a fix when a step is refused.
- The next skill is chosen by System 1 when it is sure, otherwise by an EFFICIENT model.
- Optionally, System 1 notes simple facts about a person's reply (for example, whether it holds a step), and an
  EFFICIENT model can interpret it. An optional reply referee compares that reading with the original request; it
  is advisory and does not gate release. A reply that stays unresolved goes back to the person; it is never settled
  by a model.

**User authorizes.** The person approves the exact goal, quoted by its fingerprint (see the third tab).

**2 Task contract (code).** Code requires the three goals to be identical, then fixes the agreed goal with a
fingerprint, together with its scope and constraints. The approval is bound to that one request: if the goal changes,
the fingerprint no longer matches and nothing runs.

**3 Controller (code).** Owns the run:
- the fixed stage order and the validation of the plan;
- routing, cost limits and escalation between tiers;
- the outgoing privacy check: System 1 observes each outgoing message; when it is unsure, code defers that check to
  a WORKHORSE model; when it observes possibly personal information, code stops the send and that block stands;
- an optional scope check (EFFICIENT): is the request within what the workflow supports;
- reuse of saved work only for the same selection, and the required receipt checks.

A receipt is the recorded account of a step: its inputs, method, outputs and check outcomes.

**4 Scientific skills and data and tools.** Registered, contract-checked methods (see [roles/skill.md](roles/skill.md))
run over data and tools with typed inputs and outputs. The grey "checked run" area is everything the controller
checks before release.

**If a run stops.** A person replans within what they authorized. The checks still apply, and a changed goal needs a
fresh approval.

## Release and the written answer

**Released result.** The controller alone releases a calculation result, and only when the required receipts and
the configured final verdict agree. The final verdict comes from code, or from a model verifier where a route is
configured that way. In the four recorded runs, code gave it. A mismatch is held for review; a final block is never
re-asked of a bigger model.

**Explainer.** A model (WORKHORSE, where supported) drafts the written answer from the released result.

**Answer check after release.** EFFICIENT models tie each number and claim in the written answer to the released
result, with a larger model's second read where needed. On some routes System 1 also reads the source separately
and ties a number to its result field (a binding witness, dashed in the diagram); the recorded runs do not show it
separately. In the recorded runs these checks only recorded what they
found and did not change the answer or the release (the second reads there used WORKHORSE). The full system can set
a route to block a mismatched answer instead; whether a route watches or blocks is configuration.

## Outside the run

**Advisory models.** An optional rule referee compares an interpretation with the original request and agreed
rules; it does not pick a preferred answer and does not authorize work. Referees are advisory: they do not gate
release, in this kit or in the full system. The rule referee was not used in the recorded runs; see
[the explainer](README.md) for the selected design and what is not yet shown.

**Grader.** Reads the saved records after the run and checks the outcome.

**Simulator.** Injects faults into fixed test cases, outside any real run. The fault simulator on the pre-read's
fourth tab is a small illustration of the idea.

## Domains

Weather, Geo, Agriculture (crops and livestock), Finance and Impact are peers that share the same controller. Weather
supplies environmental inputs; Agriculture owns the crop and livestock limits, such as the temperature-humidity index
(THI) limit. See [packs.md](packs.md).

## What runs where today

As of December 2026 the authors report: REASONING runs on Claude Opus, WORKHORSE on Claude Sonnet, EFFICIENT on Claude
Haiku, and System 1 on MD1.1. The design names roles, not models, and other routes may use other tiers.

Cached data and privacy approval do not authorize paid work. Unknown stays unknown.

---
Fenek Kit v0.1.0. See [MIRROR.md](../MIRROR.md).
