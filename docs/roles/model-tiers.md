# Model tiers and cascades

**What it is,** as the authors describe the full system (not included here): a routing table that names, for
each role, a short ladder of models (rungs), and deterministic ways of moving up it. Which one applies is set by
the declared point's policy.

- **Confidence route (one route among several):** code acts on a cheap observation only if it is confident enough;
  otherwise the next rung is asked. No confidence figures are published here.
- **Agree, else escalate:** several cheap candidates are asked in order; if they all agree, code acts on that
  answer; otherwise the step goes to a bigger model.
- **Ladder:** at each rung code either acts on the observation (confident, and readable as one of the point's
  options) or defers the step with a recorded reason; the last rung must give a usable answer.

**The guard.** No cascade may escalate a final answer, such as a block or a reject. Re-asking a bigger model
after a block is answer shopping. The record enforces it too: no hop may follow one code acted on, or a final one.

**Every hop is recorded,** with its reason, so the cost and the path of every decision can be traced.

**The tiers:** REASONING (the largest, most capable language model), WORKHORSE (a mid-size language model),
EFFICIENT (a small, fast language model), TYPED INFERENCE (System 1, a small typed-inference model) and CODE (no model at
all).

**Currently runs on (December 2026).** This is a fact about the present build, not part of the design: REASONING runs on Claude Opus, WORKHORSE on Claude Sonnet, EFFICIENT on Claude Haiku; TYPED INFERENCE (System 1) runs on MD1.1, a small typed-inference model available publicly through OpenRouter. The design names roles, not models: each role has already been run on other models in testing, and any of them can be swapped.

In the
recorded runs, System 1 observes at the outgoing-privacy and next-skill points and code acts on most of those
observations; when it is unsure or
unavailable, code defers that step to a WORKHORSE or EFFICIENT model and the goal carries on; when System 1
observes a message as possibly personal, code stops the send and that block stands.

**In the what-if view:** you choose the planner's starting tier. In scripted mode, start the planner on EFFICIENT:
its first plan names an unregistered tool, the gate refuses it, and the WORKHORSE plan is accepted. In Live mode
the tiers are simulated roles: every rung calls the one model you picked, so a live reply may pass at once, fail
differently, or never pass; what happens is observed, not guaranteed. Principles [P11](../principles.md#p11),
[P10](../principles.md#p10).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
