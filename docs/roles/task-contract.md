# Task contract and goal fingerprint

**What it is:** the typed goal a run must achieve, and the evidence of where each of its values came from.

**The request.** An operator supplies a request with attributed messages (an id, a speaker and the text), a
constraint ledger, and an authorization. Each constraint carries its value, the id of the message it came from
and a verbatim quote. The trusted goal is built from this ledger by code.

**The goal.** A closed set of typed fields, fixed per task. In the demo: task, area, dataset, definition,
trigger threshold, search window and output. Anything outside the registered task (for example, advice) has
no profile and is refused.

**The fingerprint.** A SHA-256 hash of the canonical (key-sorted) goal. The person authorizes the fingerprint,
not a paraphrase. Any change to any field, at any later point, changes the fingerprint, and the controller
refuses to run a goal whose fingerprint was not authorized.

**Compilation and retention.** Each compiler sees the person's message and the profile's fixed values (dataset,
definition, search window, output), never the trusted goal; it must read the area, the threshold and the task from
the message. Each compiled goal must then equal the trusted goal field for field. A compiler that drops, adds or
changes a field is refused, and the refusal names the fields.

**In the demo:** GOAL_COMPILED, FINGERPRINTED, and the COMPUTED re-check. Principles
[P3](../principles.md#p3), [P4](../principles.md#p4).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
