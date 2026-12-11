# Agents (model roles)

**Who:** language-model calls in fixed roles. Each call starts in a fresh session, with no tools and no
connected servers, and must return one JSON object of a declared shape. Free text is never accepted as a
fallback for that object.

| Role | Proposes | Checked by |
|---|---|---|
| Compiler (three, isolated) | the typed goal, read from the person's message | goal retention: each must equal the trusted goal |
| Planner | a typed plan naming registered tools and their arguments | plan validation: registered tools only, arguments equal to the goal |
| Reviewer | approval of one hash binding | the binding must be the current one |
| Verifier | a verdict on whether the statement matches the replayed evidence | a closed option set; it cannot upgrade a failed gate |

**Allowed to:** propose. **Not allowed to:** run anything, name a file path or a command line, see another
compiler's answer, create an authorization, or supply a PASS.

**In the full system** (not included here), the authors report, a role that the routing table allows to be dropped
is skipped with recorded evidence, and the release check then does not require it. Every other role is mandatory.

**In the demo:** replies are scripted by default (see `js/script.js`). In Live mode the agent steps send requests
to a real model; each reply is labelled live, or scripted fallback when a call fails or is not made, and the same
gates check them. The demo's live parser takes the first JSON object in a reply, which is looser than the
authors describe for the full system. Principle [P1](../principles.md#p1).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
