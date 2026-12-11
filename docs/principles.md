# Design principles

Each principle below is shown in the demo's side panel at the step that embodies it. The "See it" line says
how to reach that step in the demo.

<a id="p1"></a>
### P1. Models propose, code disposes

A model may suggest a goal, a plan or a verdict. Only code runs tools, builds command lines, writes files or
moves the run on. The authors report that in the full system (not included here) the model roles run with no
tools and return schema-constrained JSON, and the controller alone starts the allowlisted scientific processes,
with arguments it builds itself.

See it: the plan step (PLAN_VALIDATED) and the compute step (COMPUTED) of any run.

<a id="p2"></a>
### P2. Fixed stages, in a fixed order

Every run of a task passes through the same stages, in the same order, declared by the task's profile. No
stage is skipped or reordered. A file a model writes cannot advance the state. A new execution attempt cannot
silently reuse an old attempt's output; the authors report that a validated checkpoint resume in the full system
keeps completed work. (The demo has no resume.)

See it: the stage list under the diagram, and step 1 (CAPTURED).

<a id="p3"></a>
### P3. A person authorizes the exact goal

Authorization is human-reserved. The person sees the goal and its fingerprint (a hash of the canonical goal)
and approves that exact goal. If any field changes afterwards, the fingerprint changes and the run stops before
anything is computed. In this demo the approval is simulated: it is the choice you set in the controls, applied to
the goal and its fingerprint; there is no separate confirmation step.

See it: FINGERPRINTED and AUTHORIZED; then set "Simulator: inject a fault" to "The goal is edited after
approval" and step to COMPUTED.

<a id="p4"></a>
### P4. Redundant, isolated compilation

Three separate compiler calls, each in a fresh session, read the person's message (plus the profile's fixed values,
such as the dataset and definition) and each write the whole goal. Code compares each one with the goal it built
from the request ledger. One that drops or changes a value is caught by comparison, not by trust.

See it: GOAL_COMPILED; then inject "One compiler drops the threshold".

<a id="p5"></a>
### P5. Review is bound to a hash

An independent reviewer approves one binding: a hash over the goal, the plan, the definition, the tool's version
label and the input data. Code recomputes the binding from what is about to run before computing, and again
before release; any difference stops the run. In this demo the tool version is a label (`onset_calc/1`), not a
hash of the tool's code.

See it: REVIEW_APPROVED.

<a id="p6"></a>
### P6. Replay before release

In this demo the released onset is recomputed from its inputs and compared with the stored result; a mismatch
stops the release. The recorded runs report the same rule in the full system; the page plays their records back
and does not recompute them. Replay checks that the stated calculation reproduces the stored result from the
stated inputs; it does not prove the calculation correct (an error shared by the original run and the replay
reproduces exactly), and it does not show that the data are true to the world.

See it: REPLAYED; then inject "The stored result is tampered with".

<a id="p7"></a>
### P7. No receipt, no release

Release is decided by code from receipts: the required roles, the person's authorization, the replay and the
final verification, with the verification last. A model's say-so is not a receipt.

See it: RELEASED at the end of a clean run.

<a id="p8"></a>
### P8. Fail closed

Missing evidence is never a pass. An unregistered source, an unknown status or an absent check stops the run. An
unreadable reply is never accepted as evidence: the authors report that in the full system a permitted transport,
parse or validator failure may escalate to the next rung, and otherwise the step stops. In grading, a missing
evidence stream is "not observed", never "passed".

See it: SOURCE_CHECKED and CHECKED.

<a id="p9"></a>
### P9. System 1 observes; code decides

System 1 is a fast, pinned model that gives typed observations. It answers only at declared points, from a
closed set of options. The observations are collected separately, and code applies the declared point's policy,
which decides whether to act, escalate, ask or hold. In this demo code acts only on a real option that the
scripted observer reports as "sure"; otherwise it defers the step to the verifier. Deferral does not cancel the
goal, and it does not guarantee that the goal continues: a fallback can fail or return a final refusal. The
authors report that in the full system an observation that code acts on is recorded before the action.

See it: VERIFIED with System 1 "Confident" (code acts on it) and "Unsure" (code defers the step to the verifier).

<a id="p10"></a>
### P10. No answer shopping

A final verdict, such as "inconsistent" or a block, ends the cascade. It is never re-asked of a bigger model in
the hope of a pass. A false alarm costs a person's time; it never becomes a release.

See it: set System 1 to "Flags a mismatch" and step to VERIFIED.

<a id="p11"></a>
### P11. Climb a tier only on refusal

Each role starts on its configured model tier; in the demo, you choose the planner's starting tier. In the demo,
when a gate refuses that tier's output, the run moves one rung up. The authors report that the full system may also
escalate on an unreadable reply or a transport failure, while a final rejection never escalates. Every hop is
recorded, with the reason it moved on. In Live mode the tiers are simulated roles: every rung calls the one model
you picked.

See it: set the planner's tier to "EFFICIENT" and step to PLAN_VALIDATED.

<a id="p12"></a>
### P12. An event, not advice

The weather skill states that an event happened under a named definition and thresholds. What to do about it
is a different question, outside its scope. A request for advice is refused, not quietly reworded.

See it: pick "When should farmers in Toy District A plant?".

<a id="p13"></a>
### P13. Independent grading

The simulator injects faults and the grader checks that the run ended as it should. The authors report that in
the full system (not included here) the fault cases are meant to be written from a brief, without reading the
implementation, and that their expected outcomes count only once a specification owner ratifies them; this
repository cannot show that history. In this demo the grader recomputes the onset with a second implementation of
the same toy definition (`graderReference` in `js/engine.js`), written as a scan rather than the engine's counter
(`onsetCalc`, in the same file); both read the same definition constants and toy rainfall.

See it: the last step (GRADED) of any run.

---
Fenek Kit v0.1.0. See [MIRROR.md](../MIRROR.md).
