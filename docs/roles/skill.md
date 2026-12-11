# Scientific skill (rainfall onset)

**What it is:** a registered, deterministic calculation with a fixed definition, run only by the controller.
New scientific workflows need reviewed profiles; models cannot create tools.

**The full system's onset skill** (not included here), as the authors describe it, computes rainfall onset over a cached daily rainfall product, with a
pinned definition (a trigger window total, then a confirmation window), a declared missing-data policy, and
an optional map. It ends at the event: a released result states that onset occurred under the named
definition and thresholds, and carries no advice.

**The demo's toy skill** (`onsetCalc` in `js/engine.js`): over a 70-day synthetic season, onset is the first
day in days 1 to 47 that is wet (at least 1 mm), starts a 3-day total at or above the threshold, and is not
followed by 7 or more consecutive dry days in the 21 days after the 3-day trigger window. A trigger that fails the dry-spell test is a
false start.

**Toy results** (reproduced by `node tests/run.js`):

| Threshold | Toy District A | Toy District B |
|---|---|---|
| 15 mm | day 24 | day 40 |
| 20 mm | day 29 | no onset |
| 25 mm | day 29 | no onset |
| 30 mm | day 30 | no onset |

District A has a false start on day 10. These are toy numbers for an invented place.

**Data.** Invented by hand for this demo and labelled synthetic in the dataset id. No real rainfall data is
included, so no data licence applies beyond this repository's.

**In the demo:** COMPUTED. Principles [P1](../principles.md#p1), [P12](../principles.md#p12).

---
Fenek Kit v0.1.0. See [MIRROR.md](../../MIRROR.md). Principles: [principles.md](../principles.md).
