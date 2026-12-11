# Human

**Who:** the person asking, and the person authorizing (often the same person).

**Two distinct steps.** First the person chooses a workflow (in the full system, an item from a fixed menu).
Later, once the goal has been compiled, checked and planned, the person approves that exact goal, quoted by its
fingerprint. Choosing a workflow approves nothing; the recorded runs show both steps as separate rows.

**Allowed to:** ask a question in their own words; choose the workflow; state the values they want used (here,
the onset threshold); approve or decline the exact goal the system shows them, with its fingerprint.

**Not allowed to be replaced:** authorization is human-reserved. No model can write it, and no model can
change the request ledger the goal is built from.

**What the system guarantees, and what it does not.** The authors report that the full system (not included
here) checks that the authorization names a
real message from the requesting person, the exact goal fingerprint and the one action the task allows. Its
guarantees are deliberately stated narrowly: a quoted approval is matched as text, and a speaker label is a
label in a file the operator controls, not an authenticated identity. Custody of the request file is
therefore the operator's job.

**In the demo:** steps CAPTURED and AUTHORIZED. CAPTURED builds a real attributed request record (a message id,
the speaker, and ledger entries that quote the message) and code validates it. AUTHORIZED is a simulated approval:
it is the choice set in the controls, applied to the goal and its fingerprint, with no separate confirmation step. Set "The person" to "Declines" to see the run stop before
anything is computed. Principle [P3](../principles.md#p3).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
