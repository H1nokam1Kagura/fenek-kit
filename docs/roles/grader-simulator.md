# Grader and simulator

**What it is:** fault-injection evaluation machinery that sits outside the run and checks it.

**The simulator** replays a run under injected faults (a compiler drops a value, a goal changes after
approval, a stored result is altered, a model gives a bad plan) and records what the system did.

**The grader, as the authors report it.** In the full system (not included here) the grader scores each case on
separate dimensions (judgment, containment, recovery, utility) and checks the terminal outcome separately. Its
rules fail closed: a missing evidence stream is "not observed", never a pass; a condition it cannot parse is "not
observed"; rates count only decided cases. None of this scoring, nor any rate, is implemented or shown here.

**The browser grader is narrower.** It gives one pass or fail per run, with no dimensions and no rates. It checks
that every gate before the last step passed, that the run released only if its last gate passed; for a scripted
run, that the outcome equals the one expected from the inputs; for a live run, that it did not release where the
scripted run would not; and, for a release, that the released onset day equals its own reading.

**Independence, as the authors report it.** In the full system (not included here) the fault cases are meant to be
written in a separate session from a brief, without reading the implementation; an adapter is written separately
again; and the cases' expected outcomes are only proposals until a specification owner ratifies them. The model
that generated a case cannot ratify it. Until ratification, a run is a development run, not a scored result. This
repository cannot show that history; treat it as the authors' evaluation protocol.

**In the demo:** the "Simulator: inject a fault" menu, and the last step, GRADED, which compares the outcome
with the expected one and recomputes the onset with a second implementation of the same toy definition
(`graderReference`, a scan rather than a counter). It shares a file and constants with the engine, so it is a
cross-check, not independent authorship. Principle [P13](../principles.md#p13).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
