# System 1

**What it is in Fenek:** a pinned, fast small model (described here as the authors report it for the full system) that gives a typed observation at a point the task has
declared. It observes; it does not decide. It is not a planner and not a general assistant. It never runs tools.

**What it observes.** Only the points a task declares, each with a closed set of options that includes an
abstain option. Its observations are collected separately from everything else in the run.

**What code decides.** The declared point's policy, applied by code, decides whether to act, escalate, ask or
hold; an abstain is never acted on. The authors report that on the confidence route in the full system, code acts
only when the observation came in time, is one of the options, is the top option and is confident enough;
otherwise code defers that step to the declared role ladder, exactly as if System 1 were absent. Other points use
other policies: missing evidence stops, ambiguity can ask, a hold stops the current step with the goal pending.
Deferral does not cancel the goal, and it does not guarantee that the goal continues. Code also decides whether
System 1 may be asked at a point at all (a pinned configuration, checked by hash, never an environment variable
or a default file), and keeps the record. The model id
must be exact, never a floating alias. Data reaches System 1 only when the run's data markers allow it to
leave; a missing marker refuses.

**Recorded first, where code acts on it.** The authors report that a live observation that code acts on needs a
durable record (point, model, outcome, reason, timing) before any fallback or action; if that record cannot be
written, the unit stops. A shadow observation that fails to record is reported and grants no action. This is not a
guarantee that every call on every adapter is recorded one by one.

**Shadow points.** A point can be placed in shadow mode: System 1 answers, the answer is recorded, and nothing
acts on it. This is how a point is measured before it goes live.

**Limits.** A final observation, such as a block, is never re-asked of a bigger model. No System 1
observation can authorize a release: code is the release authority.

**In the recorded runs:** the outgoing privacy check and the next-skill choice. Code acted on most observations
and deferred a few steps to a WORKHORSE or EFFICIENT model; in the privacy hold, the observation "possibly
personal" made code stop the send, and that block was final.

**In the what-if view:** VERIFIED. The scripted observer reports a category, never a number. "Confident" (sure):
code acts on the observation; "Unsure": code defers the step to the verifier; "Flags a mismatch": a final observation, so the run is held for a person. System 1 is always scripted, also in Live mode. Principles
[P9](../principles.md#p9), [P10](../principles.md#p10).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
