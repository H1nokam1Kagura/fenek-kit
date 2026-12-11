# Where Fenek is going

**What it is for.** Fenek answers numerical questions about the world, such as when the rains began or how
many days of heat stress a forecast holds, with answers you can check. Models do the language work: reading
the request, proposing a plan, drafting the answer. The authors describe the full system as using code
to run reviewed tools, check outputs, replay runs and determine release. The aim is to connect a released number to its inputs, calculation, checks and release.
This illustration shows selected recorded traces; it does not reproduce their underlying scientific inputs.

**Three different kinds of model work.** Typed probabilistic inference produces observations about a
defined question: which option the text supports, which quantity a phrase refers to, or where evidence is
uncertain. Deliberative inference explores possibilities through reasoning, search or simulation. Decision
optimization selects an action under objectives, constraints and uncertainty. These are different jobs, not
a claim that every illustrated workflow implements all three.

**The referee checks the play against the rules; it does not pick the winner.** The original source is kept
alongside every observation; an EFFICIENT language model interprets. Paths: *goal-fidelity check:* source → System 1 typed observation → language model interprets → a small-model referee checks;
*field extraction:* source → System 1 typed observation → language model interprets; no referee; *evidence support:* source → System 1 typed observation → language model interprets; no referee.
The referee is kept for the goal-fidelity check as a design choice, not a finding: it is an advisory check recorded in the trace, with no demonstrated benefit so far. Its verdict is a recorded observation; code and the person decide, and a pass does not grant authority. In a targeted test it passed a case known to be wrong, it wrongly rejected some good results, and its scores are uncalibrated. Unknown stays unknown.
Code applies only an authorised choice; otherwise one focused question goes to the person, and a hold stays pending without one. People retain substantive trade-offs. A design direction, not executed in the browser and not a live demo claim. In the full system the referee is advisory where a route configures it. It does not gate release.

**Small models plus code.** The aim is comparable useful outcomes with fewer unnecessary model calls and
escalations. A small observation or deterministic check should earn its place by catching failures, improving
the result or reducing human effort. Compare those benefits on the same tasks and inspect failures; fewer
calls alone are not an improvement. Prefer a small test that resolves a concrete uncertainty over more machinery.

**Towards your own models and hardware.** The tiers are slots, not vendors: a run names a large, a medium and a
small model by placeholder, and you fill each slot with a model you can reach, including one you serve
yourself through a compatible endpoint. Two slots, or all three, may point at the same model. Code remains
the release authority whichever models fill the slots, so changing a model changes cost and speed, not what
counts as a checked answer. Running outside the full system this way is a design in progress, not a finished
path.

**Principles that do not move.**

- *Unknown is never a pass.* A missing record, a skipped check or an answer that cannot be read counts as not
  observed, never as success.
- *Four roles, kept apart (author-reported protocol).* The authors describe separate ownership of test cases,
  implementation, test integration and expected outcomes, with separately authorized scored runs. This
  illustration does not independently demonstrate that separation or the historical evaluation protocol.
