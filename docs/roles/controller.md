# Controller (deterministic code)

This page describes the private full system as its authors report it; none of it is included or testable here
except where a line starts "In the demo".

**What it is:** one domain-free control loop that runs every task of every domain pack. A pack supplies
declarative stages and named hooks (goals, admitted plans, how to build a tool's arguments, source admission,
gates, the release contract). The engine owns the rest and imports no pack.

**It reads and runs the pack skills.** The controller loads a pack's skills and runs each planned step itself;
every model call gets only the slice of the request it needs (a compiler sees the request and the pack's profile,
not the data).

**It owns:** the stage order and state machine; the role and tool policy; running the scientific tools as
bounded child processes with arguments it builds itself (the demo's toy skill runs in the browser instead);
checkpoints and resume, which keeps completed work after validation; admission of inputs and of
another pack's released result; the gates; the strict replay; the release decision; the run report.

**A gate's output must prove itself.** Gate evidence must be machine-readable, match the process's real exit
code, name the expected schema and artifact, and contain no failed or unverifiable check. A gate's text alone
never authorizes anything. For final artifacts, a successful replay comparison is required.

**Release authority.** Either a verifier role's receipt must be last, or (when code is the authority) code
recomputes the verdict from the replayed gates and appends its own receipt. Either way: a minimum number of
compiler receipts, every required role present, distinct sessions, and no empty receipt list.

**What it is not:** an operating-system sandbox against malicious processes running as the same user. Replay
checks that the stated calculation reproduces the stored result from the stated inputs; it does not prove the
calculation correct (an error shared by the run and the replay reproduces exactly), and it says nothing about
rendered pictures or observational truth.

**In the demo:** every step whose actor is "Deterministic code". A configured profile decides which recipes a
particular installation can run. Principles [P2](../principles.md#p2),
[P6](../principles.md#p6), [P7](../principles.md#p7), [P8](../principles.md#p8).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
