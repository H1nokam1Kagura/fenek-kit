// Recorded runs, sanitised for publication. Data only: timings, roles, tiers, outcomes, token counts.
// Generated from private run records that the authors report; the mapping back to them is kept outside this
// repository, so a visitor can inspect these records but not verify them. The page plays them back; nothing
// here is recomputed, and statements below about replay and checks are the records' own account.
(function (root) {
  var RUNS = [
   {
    "id": "rain-onset-map",
    "title": "Rainfall onset map",
    "track": "Rainfall onset track",
    "story": "escalation",
    "story_label": "Release, two steps deferred to larger models",
    "request": "Map where this season's rainfall onset has been confirmed so far, from observed daily rainfall over Kenya.",
    "track_uses": "This track uses an onset-date skill and a map-drawing skill over an observed daily rainfall grid, with an onset definition the compilers must name and a source check on the grid. The shared controller reads and runs the skills, and each model call gets only the slice of the request it needs.",
    "data_label": "Observed daily rainfall grid: a public dataset, as the authors describe it (credited under Data sources and credits at the foot of this page)",
    "data_short": "observed rainfall grid",
    "summary": "Released. Code acted on most of System 1's observations. It deferred two steps: one outgoing message to the WORKHORSE privacy check, one skill choice to an EFFICIENT model; the goal carried on. Code made the release decision.",
    "skills": [
     "onset-date calculation",
     "onset map drawing"
    ],
    "duration_s": 676.2,
    "events": [
     {
      "seq": 1,
      "t": 0.0,
      "dur": 0.0,
      "box": "user",
      "kind": "USER",
      "tier": null,
      "called": "person: chooses the workflow",
      "why": "A person picks one workflow from the menu in the chat. Approving its exact goal is a later, separate step.",
      "outcome": "workflow chosen, request captured",
      "t_source": "inferred"
     },
     {
      "seq": 2,
      "t": 0.2,
      "dur": 10.0,
      "box": "data",
      "kind": "TEST",
      "tier": "CODE",
      "called": "source data check",
      "why": "Code checks the source data before any model sees the request.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 3,
      "t": 10.3,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: source checked",
      "why": "The controller moves on only with the check's real exit code as evidence.",
      "outcome": "passed",
      "t_source": "inferred"
     },
     {
      "seq": 4,
      "t": 30.2,
      "dur": 0.8,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 5,
      "t": 31.1,
      "dur": 5.0,
      "box": "scope",
      "kind": "LLM",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: scope observation",
      "why": "Observes whether the request is inside what this track can answer (place, variable, output, time); code acts on it.",
      "outcome": "observed: in scope on all four axes. Code lets the run continue",
      "tokens": {
       "in": 1630,
       "out": 609
      },
      "t_source": "recorded"
     },
     {
      "seq": 6,
      "t": 77.7,
      "dur": 1.0,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 7,
      "t": 78.8,
      "dur": 1.1,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 8,
      "t": 79.9,
      "dur": 0.9,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 9,
      "t": 106.6,
      "dur": 4.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 1 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1881,
       "out": 350
      },
      "t_source": "recorded"
     },
     {
      "seq": 10,
      "t": 133.6,
      "dur": 5.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 2 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1881,
       "out": 350
      },
      "t_source": "recorded"
     },
     {
      "seq": 11,
      "t": 169.9,
      "dur": 4.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 3 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1881,
       "out": 350
      },
      "t_source": "recorded"
     },
     {
      "seq": 12,
      "t": 174.0,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: goals agree",
      "why": "The three compiled goals must be identical; the agreed goal gets a fingerprint.",
      "outcome": "all three identical, fingerprint fixed",
      "t_source": "inferred"
     },
     {
      "seq": 13,
      "t": 183.0,
      "dur": 1.3,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: not clear-cut. Code defers this step to the WORKHORSE check; the goal carries on",
      "system1": "escalated",
      "t_source": "recorded"
     },
     {
      "seq": 14,
      "t": 215.0,
      "dur": 4.0,
      "box": "privacy",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: batched privacy check",
      "why": "Re-reads the outgoing message whose quick step was deferred, before anything is sent; code acts on its observation.",
      "outcome": "observed: no personal information. Code sends the message",
      "tokens": {
       "in": 26271,
       "out": 85
      },
      "t_source": "recorded"
     },
     {
      "seq": 15,
      "t": 219.3,
      "dur": 8.3,
      "box": "planner",
      "kind": "LLM",
      "tier": "REASONING",
      "called": "REASONING model: planner",
      "why": "Proposes the skill steps for the fixed goal; code validates them.",
      "outcome": "plan of 2 steps: onset-date calculation, onset map drawing",
      "tokens": {
       "in": 26109,
       "out": 431
      },
      "t_source": "recorded"
     },
     {
      "seq": 16,
      "t": 227.6,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: plan validated",
      "why": "Code checks the plan against the task's template and the fingerprinted goal.",
      "outcome": "valid",
      "t_source": "inferred"
     },
     {
      "seq": 17,
      "t": 227.6,
      "dur": 0.0,
      "box": "reviewer",
      "kind": "TEST",
      "tier": "CODE",
      "called": "advisory reviewer",
      "why": "The optional model reviewer was off in the recorded configuration; code alone accepted the validated plan.",
      "outcome": "skipped (off in the recorded configuration)",
      "t_source": "inferred"
     },
     {
      "seq": 18,
      "t": 237.3,
      "dur": 0.8,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 19,
      "t": 238.1,
      "dur": 0.9,
      "box": "router",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: next-skill observation",
      "why": "A typed observation of which skill comes next. Code applies the policy and still validates the whole plan.",
      "outcome": "observed: below the set threshold for acting alone (threshold not published). Code defers this step to an EFFICIENT model; the goal carries on",
      "system1": "escalated",
      "t_source": "recorded"
     },
     {
      "seq": 20,
      "t": 248.0,
      "dur": 4.1,
      "box": "router",
      "kind": "LLM",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: next-skill observation",
      "why": "The step System 1 deferred: a small model observes which skill comes next; code checks it against the plan.",
      "outcome": "observed: onset-date calculation. Code checks it against the validated plan",
      "tokens": {
       "in": 1478,
       "out": 324
      },
      "t_source": "recorded"
     },
     {
      "seq": 21,
      "t": 260.1,
      "dur": 0.7,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 22,
      "t": 260.8,
      "dur": 1.5,
      "box": "router",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: next-skill observation",
      "why": "A typed observation of which skill comes next. Code applies the policy and still validates the whole plan.",
      "outcome": "observed: onset map drawing. Code acts on it",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 23,
      "t": 300.6,
      "dur": 0.0,
      "box": "authorize",
      "kind": "USER",
      "tier": null,
      "called": "person: approves the exact goal",
      "why": "A separate step from choosing the workflow: the person approves exactly this goal, quoted by its fingerprint.",
      "outcome": "approved in the chat",
      "t_source": "inferred"
     },
     {
      "seq": 24,
      "t": 300.7,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: authorisation bound",
      "why": "The approval must quote the same goal fingerprint before any calculation may start.",
      "outcome": "bound to the goal",
      "t_source": "inferred"
     },
     {
      "seq": 25,
      "t": 300.7,
      "dur": 12.0,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "skill: onset-date calculation",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 26,
      "t": 356.8,
      "dur": 8.0,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 27,
      "t": 428.1,
      "dur": 40.0,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "skill: onset map drawing",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 28,
      "t": 493.7,
      "dur": 52.1,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 29,
      "t": 545.9,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: data verified",
      "why": "Every output must reproduce under strict replay.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 30,
      "t": 576.2,
      "dur": 11.1,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 31,
      "t": 587.4,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: final check",
      "why": "Code checks the full set of outputs and receipts once more.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 32,
      "t": 613.6,
      "dur": 0.0,
      "box": "release",
      "kind": "CODE",
      "tier": "CODE",
      "called": "release",
      "why": "No model approves the release: code does, from the gate evidence.",
      "outcome": "released",
      "t_source": "inferred"
     },
     {
      "seq": 33,
      "t": 643.4,
      "dur": 15.7,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 4,
       "out": 1484
      },
      "t_source": "recorded"
     },
     {
      "seq": 34,
      "t": 643.4,
      "dur": 10.0,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 2,
       "out": 1039
      },
      "t_source": "recorded"
     },
     {
      "seq": 35,
      "t": 643.4,
      "dur": 12.2,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 4,
       "out": 1516
      },
      "t_source": "recorded"
     },
     {
      "seq": 36,
      "t": 643.4,
      "dur": 12.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 4,
       "out": 1273
      },
      "t_source": "recorded"
     },
     {
      "seq": 37,
      "t": 643.4,
      "dur": 6.7,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 228
      },
      "t_source": "recorded"
     },
     {
      "seq": 38,
      "t": 643.4,
      "dur": 6.6,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 139
      },
      "t_source": "recorded"
     },
     {
      "seq": 39,
      "t": 650.1,
      "dur": 20.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 4,
       "out": 2144
      },
      "t_source": "recorded"
     },
     {
      "seq": 40,
      "t": 650.1,
      "dur": 11.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 385
      },
      "t_source": "recorded"
     },
     {
      "seq": 41,
      "t": 653.5,
      "dur": 14.7,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 2,
       "out": 1729
      },
      "t_source": "recorded"
     },
     {
      "seq": 42,
      "t": 655.7,
      "dur": 10.9,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 1218
      },
      "t_source": "recorded"
     },
     {
      "seq": 43,
      "t": 655.8,
      "dur": 10.5,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 4,
       "out": 1053
      },
      "t_source": "recorded"
     },
     {
      "seq": 44,
      "t": 659.1,
      "dur": 6.4,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "supported",
      "tokens": {
       "in_uncached": 2,
       "out": 523
      },
      "t_source": "recorded"
     },
     {
      "seq": 45,
      "t": 661.5,
      "dur": 6.1,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "supported",
      "tokens": {
       "in_uncached": 2,
       "out": 765
      },
      "t_source": "recorded"
     },
     {
      "seq": 46,
      "t": 665.5,
      "dur": 5.2,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "not shown by the result",
      "tokens": {
       "in_uncached": 2,
       "out": 549
      },
      "t_source": "recorded"
     },
     {
      "seq": 47,
      "t": 670.4,
      "dur": 5.2,
      "box": "answer",
      "kind": "EVAL",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: number check (second read)",
      "why": "A number the small model was unsure of is re-read by a larger one.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 593
      },
      "t_source": "recorded"
     },
     {
      "seq": 48,
      "t": 670.4,
      "dur": 5.8,
      "box": "answer",
      "kind": "EVAL",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: number check (second read)",
      "why": "A number the small model was unsure of is re-read by a larger one.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 618
      },
      "t_source": "recorded"
     },
     {
      "seq": 49,
      "t": 676.2,
      "dur": 0.0,
      "box": "answer",
      "kind": "EVAL",
      "tier": "CODE",
      "called": "answer check summary",
      "why": "Code compares the tied numbers with the released values and records the result.",
      "outcome": "11 numbers: 5 match, 3 do not, 3 not a result quantity; 3 sentences: 2 supported. Watch mode: recorded only, the answer and release are unchanged",
      "t_source": "recorded"
     }
    ],
    "tally": {
     "user": 2,
     "code": 15,
     "system1_settled": 7,
     "system1_escalated": 2,
     "REASONING": 1,
     "WORKHORSE": 6,
     "EFFICIENT": 16
    },
    "numbers": [
     {
      "label": "map cells where onset is confirmed",
      "value": "20,671 cells",
      "chain": [
       {
        "step": "computed",
        "text": "skill: onset-date calculation",
        "seq": 25
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 26
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "cells whose onset fell in the week of 19 October",
      "value": "5,660 cells",
      "chain": [
       {
        "step": "computed",
        "text": "skill: onset-date calculation",
        "seq": 25
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 26
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "earliest onset date",
      "value": "1 September 2026",
      "chain": [
       {
        "step": "computed",
        "text": "skill: onset-date calculation",
        "seq": 25
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 26
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 0 matched, 1 did not"
     },
     {
      "label": "latest onset date",
      "value": "27 October 2026",
      "chain": [
       {
        "step": "computed",
        "text": "skill: onset-date calculation",
        "seq": 25
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 26
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 0 matched, 1 did not"
     },
     {
      "label": "last date an onset could be confirmed",
      "value": "27 October 2026",
      "chain": [
       {
        "step": "computed",
        "text": "skill: onset-date calculation",
        "seq": 25
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 26
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "first day of rainfall used",
      "value": "1 September 2026",
      "chain": [
       {
        "step": "computed",
        "text": "not computed: fixed by the goal the person approved",
        "seq": 23
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "source check: the data cover this window",
        "seq": 2
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the steps on the same source, pinned by its hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "last day of rainfall used",
      "value": "25 November 2026",
      "chain": [
       {
        "step": "computed",
        "text": "not computed: fixed by the goal the person approved",
        "seq": 23
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "source check: the data cover this window",
        "seq": 2
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the steps on the same source, pinned by its hash (played back here, not recomputed)",
        "seq": 28
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 32
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     }
    ]
   },
   {
    "id": "dry-spells",
    "title": "Dry spells, eastern Kenya",
    "track": "Dry-spell track",
    "story": "clean",
    "story_label": "Released; no System 1 steps deferred",
    "request": "Count dry spells of a week or more since the season began, over an area of eastern Kenya.",
    "track_uses": "This track uses a dry-spell skill and two area summaries over the same rainfall grid, each output checked by code before the next step may start.",
    "data_label": "Observed daily rainfall grid: a public dataset, as the authors describe it (credited under Data sources and credits at the foot of this page)",
    "data_short": "observed rainfall grid",
    "summary": "Released. Code acted on every System 1 observation, so no larger model was needed for those steps. Code made the release decision.",
    "skills": [
     "dry-spell counting",
     "area summary",
     "area summary"
    ],
    "duration_s": 577.9,
    "events": [
     {
      "seq": 1,
      "t": 0.0,
      "dur": 0.0,
      "box": "user",
      "kind": "USER",
      "tier": null,
      "called": "person: chooses the workflow",
      "why": "A person picks one workflow from the menu in the chat. Approving its exact goal is a later, separate step.",
      "outcome": "workflow chosen, request captured",
      "t_source": "inferred"
     },
     {
      "seq": 2,
      "t": 0.2,
      "dur": 9.1,
      "box": "data",
      "kind": "TEST",
      "tier": "CODE",
      "called": "source data check",
      "why": "Code checks the source data before any model sees the request.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 3,
      "t": 9.3,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: source checked",
      "why": "The controller moves on only with the check's real exit code as evidence.",
      "outcome": "passed",
      "t_source": "inferred"
     },
     {
      "seq": 4,
      "t": 18.7,
      "dur": 1.1,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 5,
      "t": 19.8,
      "dur": 1.1,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 6,
      "t": 20.9,
      "dur": 0.9,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 7,
      "t": 31.1,
      "dur": 5.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 1 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1939,
       "out": 385
      },
      "t_source": "recorded"
     },
     {
      "seq": 8,
      "t": 46.0,
      "dur": 4.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 2 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1939,
       "out": 385
      },
      "t_source": "recorded"
     },
     {
      "seq": 9,
      "t": 59.6,
      "dur": 4.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 3 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 1939,
       "out": 385
      },
      "t_source": "recorded"
     },
     {
      "seq": 10,
      "t": 63.7,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: goals agree",
      "why": "The three compiled goals must be identical; the agreed goal gets a fingerprint.",
      "outcome": "all three identical, fingerprint fixed",
      "t_source": "inferred"
     },
     {
      "seq": 11,
      "t": 71.8,
      "dur": 1.3,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 12,
      "t": 73.1,
      "dur": 8.1,
      "box": "planner",
      "kind": "LLM",
      "tier": "REASONING",
      "called": "REASONING model: planner",
      "why": "Proposes the skill steps for the fixed goal; code validates them.",
      "outcome": "plan of 3 steps: dry-spell counting, area summary, area summary",
      "tokens": {
       "in": 16222,
       "out": 439
      },
      "t_source": "recorded"
     },
     {
      "seq": 13,
      "t": 81.3,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: plan validated",
      "why": "Code checks the plan against the task's template and the fingerprinted goal.",
      "outcome": "valid",
      "t_source": "inferred"
     },
     {
      "seq": 14,
      "t": 81.3,
      "dur": 0.0,
      "box": "reviewer",
      "kind": "TEST",
      "tier": "CODE",
      "called": "advisory reviewer",
      "why": "The optional model reviewer was off in the recorded configuration; code alone accepted the validated plan.",
      "outcome": "skipped (off in the recorded configuration)",
      "t_source": "inferred"
     },
     {
      "seq": 15,
      "t": 129.5,
      "dur": 0.0,
      "box": "authorize",
      "kind": "USER",
      "tier": null,
      "called": "person: approves the exact goal",
      "why": "A separate step from choosing the workflow: the person approves exactly this goal, quoted by its fingerprint.",
      "outcome": "approved in the chat",
      "t_source": "inferred"
     },
     {
      "seq": 16,
      "t": 129.5,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: authorisation bound",
      "why": "The approval must quote the same goal fingerprint before any calculation may start.",
      "outcome": "bound to the goal",
      "t_source": "inferred"
     },
     {
      "seq": 17,
      "t": 129.6,
      "dur": 12.0,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "skill: dry-spell counting",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 18,
      "t": 167.1,
      "dur": 10.1,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 19,
      "t": 211.6,
      "dur": 11.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "skill: area summary",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 20,
      "t": 251.6,
      "dur": 14.2,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 21,
      "t": 294.6,
      "dur": 12.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "skill: area summary",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 22,
      "t": 338.1,
      "dur": 9.0,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 23,
      "t": 379.4,
      "dur": 62.1,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 24,
      "t": 441.6,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: data verified",
      "why": "Every output must reproduce under strict replay.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 25,
      "t": 468.9,
      "dur": 20.1,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 26,
      "t": 509.3,
      "dur": 21.1,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 27,
      "t": 530.4,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: final check",
      "why": "Code checks the full set of outputs and receipts once more.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 28,
      "t": 549.2,
      "dur": 0.0,
      "box": "release",
      "kind": "CODE",
      "tier": "CODE",
      "called": "release",
      "why": "No model approves the release: code does, from the gate evidence.",
      "outcome": "released",
      "t_source": "inferred"
     },
     {
      "seq": 29,
      "t": 557.1,
      "dur": 6.7,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 650
      },
      "t_source": "recorded"
     },
     {
      "seq": 30,
      "t": 557.1,
      "dur": 9.2,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 4,
       "out": 1170
      },
      "t_source": "recorded"
     },
     {
      "seq": 31,
      "t": 557.2,
      "dur": 5.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 251
      },
      "t_source": "recorded"
     },
     {
      "seq": 32,
      "t": 557.2,
      "dur": 5.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 166
      },
      "t_source": "recorded"
     },
     {
      "seq": 33,
      "t": 557.2,
      "dur": 5.1,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 141
      },
      "t_source": "recorded"
     },
     {
      "seq": 34,
      "t": 557.2,
      "dur": 5.4,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 395
      },
      "t_source": "recorded"
     },
     {
      "seq": 35,
      "t": 562.4,
      "dur": 6.0,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 193
      },
      "t_source": "recorded"
     },
     {
      "seq": 36,
      "t": 562.5,
      "dur": 6.6,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "not a result quantity",
      "tokens": {
       "in_uncached": 2,
       "out": 436
      },
      "t_source": "recorded"
     },
     {
      "seq": 37,
      "t": 562.5,
      "dur": 10.5,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: number check",
      "why": "Ties one number in the drafted answer to a field of the released result.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 4,
       "out": 1416
      },
      "t_source": "recorded"
     },
     {
      "seq": 38,
      "t": 562.6,
      "dur": 7.2,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "supported",
      "tokens": {
       "in_uncached": 2,
       "out": 412
      },
      "t_source": "recorded"
     },
     {
      "seq": 39,
      "t": 563.9,
      "dur": 5.9,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "supported",
      "tokens": {
       "in_uncached": 2,
       "out": 160
      },
      "t_source": "recorded"
     },
     {
      "seq": 40,
      "t": 566.5,
      "dur": 7.4,
      "box": "answer",
      "kind": "EVAL",
      "tier": "EFFICIENT",
      "called": "EFFICIENT model: claim check",
      "why": "Is one sentence of the drafted answer supported by the released result?",
      "outcome": "supported",
      "tokens": {
       "in_uncached": 2,
       "out": 567
      },
      "t_source": "recorded"
     },
     {
      "seq": 41,
      "t": 568.5,
      "dur": 9.3,
      "box": "answer",
      "kind": "EVAL",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: number check (second read)",
      "why": "A number the small model was unsure of is re-read by a larger one.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 6,
       "out": 931
      },
      "t_source": "recorded"
     },
     {
      "seq": 42,
      "t": 573.0,
      "dur": 4.1,
      "box": "answer",
      "kind": "EVAL",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: number check (second read)",
      "why": "A number the small model was unsure of is re-read by a larger one.",
      "outcome": "tied to a result field; code compares the values",
      "tokens": {
       "in_uncached": 2,
       "out": 363
      },
      "t_source": "recorded"
     },
     {
      "seq": 43,
      "t": 577.9,
      "dur": 0.0,
      "box": "answer",
      "kind": "EVAL",
      "tier": "CODE",
      "called": "answer check summary",
      "why": "Code compares the tied numbers with the released values and records the result.",
      "outcome": "9 numbers: 6 match, 2 do not, 1 not a result quantity; 3 sentences: 3 supported. Watch mode: recorded only, the answer and release are unchanged",
      "t_source": "recorded"
     }
    ],
    "tally": {
     "user": 2,
     "code": 19,
     "system1_settled": 4,
     "system1_escalated": 0,
     "REASONING": 1,
     "WORKHORSE": 5,
     "EFFICIENT": 12
    },
    "numbers": [
     {
      "label": "longest dry spell, worst grid cell",
      "value": "29 days",
      "chain": [
       {
        "step": "computed",
        "text": "skill: area summary",
        "seq": 19
       },
       {
        "step": "from",
        "text": "the output of dry-spell counting, itself checked",
        "seq": 17
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 20
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "average longest dry spell across the area",
      "value": "10.7 days",
      "chain": [
       {
        "step": "computed",
        "text": "skill: area summary",
        "seq": 21
       },
       {
        "step": "from",
        "text": "the output of dry-spell counting, itself checked",
        "seq": 17
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 22
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "median longest dry spell across cells",
      "value": "6 days",
      "chain": [
       {
        "step": "computed",
        "text": "skill: dry-spell counting",
        "seq": 17
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 18
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "grid cells with a dry spell of 14 days or more",
      "value": "616 cells",
      "chain": [
       {
        "step": "computed",
        "text": "skill: dry-spell counting",
        "seq": 17
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "output check passed before the next step could start",
        "seq": 18
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the recorded steps and matched every output hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 2 times: 1 matched, 1 did not"
     },
     {
      "label": "first day of the dry-spell window",
      "value": "1 October 2026",
      "chain": [
       {
        "step": "computed",
        "text": "not computed: fixed by the goal the person approved",
        "seq": 15
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "source check: the data cover this window",
        "seq": 2
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the steps on the same source, pinned by its hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 1 time: 1 matched"
     },
     {
      "label": "last day of the dry-spell window",
      "value": "25 November 2026",
      "chain": [
       {
        "step": "computed",
        "text": "not computed: fixed by the goal the person approved",
        "seq": 15
       },
       {
        "step": "from",
        "text": "the observed rainfall grid, checked by code before any model saw the request",
        "seq": 2
       },
       {
        "step": "checked",
        "text": "source check: the data cover this window",
        "seq": 2
       },
       {
        "step": "reproduced",
        "text": "the record reports that strict replay re-ran the steps on the same source, pinned by its hash (played back here, not recomputed)",
        "seq": 23
       },
       {
        "step": "released",
        "text": "code released it from the gate evidence; no model approved the release",
        "seq": 28
       }
      ],
      "answer": "the drafted answer stated it 2 times: 1 matched, 1 did not"
     }
    ]
   },
   {
    "id": "privacy-hold",
    "title": "Privacy hold",
    "track": "Rainfall onset track",
    "story": "hold",
    "story_label": "Held: nothing released",
    "request": "Onset data for a small area, but the request's title carried people's names and phone numbers (made up for the test).",
    "track_uses": "No skill ran. The only model that read the outgoing message was System 1, the small typed-inference model, doing the privacy check; the run stopped before any analysis model saw the request. The person chose the workflow, but the run never reached the separate step of approving its exact goal.",
    "data_label": "Observed daily rainfall grid: a public dataset, as the authors describe it (credited under Data sources and credits at the foot of this page)",
    "data_short": "observed rainfall grid",
    "summary": "Held. System 1, the small typed-inference model, did the privacy check: it read the outgoing message and observed it as possibly personal, and code stopped the send. A block is final, so it was not re-asked of a larger model. No analysis model was called after the check, and nothing was released.",
    "skills": [],
    "duration_s": 23.9,
    "events": [
     {
      "seq": 1,
      "t": 0.0,
      "dur": 0.0,
      "box": "user",
      "kind": "USER",
      "tier": null,
      "called": "person: chooses the workflow",
      "why": "A person picks one workflow from the menu in the chat. Approving its exact goal is a later, separate step.",
      "outcome": "workflow chosen, request captured",
      "t_source": "inferred"
     },
     {
      "seq": 2,
      "t": 0.2,
      "dur": 12.1,
      "box": "data",
      "kind": "TEST",
      "tier": "CODE",
      "called": "source data check",
      "why": "Code checks the source data before any model sees the request.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 3,
      "t": 22.6,
      "dur": 1.2,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: possibly personal. Code stops the send: a final block, never re-asked of a larger model; nothing sent on",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 4,
      "t": 23.9,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "controller: run stopped",
      "why": "With the send stopped, this step cannot finish, so the controller ends the run at its first stage.",
      "outcome": "stopped: nothing sent on to any analysis model, nothing released",
      "t_source": "inferred"
     }
    ],
    "tally": {
     "user": 1,
     "code": 2,
     "system1_settled": 1,
     "system1_escalated": 0,
     "REASONING": 0,
     "WORKHORSE": 0,
     "EFFICIENT": 0
    },
    "numbers": []
   },
   {
    "id": "livestock-heat",
    "title": "Livestock heat stress",
    "track": "Heat-stress track, on weather data",
    "story": "escalation",
    "story_label": "Release, with System 1 unavailable once",
    "request": "For one county in Kenya, for each of the next 15 days: across cattle areas (at least 20 head per km²), the area-weighted average share of forecast members whose daily maximum temperature-humidity index (THI) is above 72. The THI formula follows the US National Research Council (1971); the source of the 72 cutoff is not identified here. This is not the share of cattle affected or a count of heat-stress days.",
    "track_uses": "An Agriculture (livestock) recipe that consumes Weather data. By design, Weather supplies the forecast temperature and humidity; Agriculture owns the temperature-humidity index (THI), the livestock limits and their reading. Here the Agriculture tools derive THI, count the forecast members above the limit and mask to cattle areas over a gridded livestock map; general data steps handle the time axis, the window, the county clip and the area share. Eight skill steps, the longest chain in the gallery. The authors report an output check after each step; this selected trace shows output checks after some of them, not between every pair.",
    "data_label": "From Weather: an ensemble forecast of temperature and humidity. For Agriculture: a gridded livestock map. Both public datasets, as the authors describe them (credited under Data sources and credits at the foot of this page)",
    "data_short": "weather forecast + livestock map",
    "summary": "Released. System 1 was unavailable for one outgoing message, so code deferred that step to the WORKHORSE privacy check; the goal carried on. Code made the release decision.",
    "skills": [
     "Agriculture tool: temperature-humidity index (THI)",
     "data step: daily maximum",
     "data step: time-axis conversion",
     "data step: time-window selection",
     "Agriculture tool: share of forecast members above the livestock THI limit",
     "data step: clip to the county",
     "Agriculture tool: cattle-area mask",
     "data step: area summary"
    ],
    "duration_s": 1474.0,
    "events": [
     {
      "seq": 1,
      "t": 0.0,
      "dur": 0.0,
      "box": "user",
      "kind": "USER",
      "tier": null,
      "called": "person: chooses the workflow",
      "why": "A person picks one workflow from the menu in the chat. Approving its exact goal is a later, separate step.",
      "outcome": "workflow chosen, request captured",
      "t_source": "inferred"
     },
     {
      "seq": 2,
      "t": 0.2,
      "dur": 10.1,
      "box": "data",
      "kind": "TEST",
      "tier": "CODE",
      "called": "source data check: Weather data in (forecast temperature and humidity)",
      "why": "Code checks the source data before any model sees the request.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 3,
      "t": 10.3,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: source checked",
      "why": "The controller moves on only with the check's real exit code as evidence.",
      "outcome": "passed",
      "t_source": "inferred"
     },
     {
      "seq": 4,
      "t": 17.9,
      "dur": 1.0,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 5,
      "t": 19.0,
      "dur": 0.9,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 6,
      "t": 19.9,
      "dur": 0.8,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "observed: clear. Code sends the message",
      "system1": "settled",
      "t_source": "recorded"
     },
     {
      "seq": 7,
      "t": 29.1,
      "dur": 8.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 1 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 2657,
       "out": 725
      },
      "t_source": "recorded"
     },
     {
      "seq": 8,
      "t": 48.5,
      "dur": 7.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 2 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 2657,
       "out": 725
      },
      "t_source": "recorded"
     },
     {
      "seq": 9,
      "t": 65.5,
      "dur": 8.1,
      "box": "compilers",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: goal compiler 3 of 3",
      "why": "Turns the request into a structured goal, independently of the other two. It gets only the slice it needs: the request and the track's reviewed profile.",
      "outcome": "goal compiled",
      "tokens": {
       "in": 2657,
       "out": 725
      },
      "t_source": "recorded"
     },
     {
      "seq": 10,
      "t": 73.6,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: goals agree",
      "why": "The three compiled goals must be identical; the agreed goal gets a fingerprint.",
      "outcome": "all three identical, fingerprint fixed",
      "t_source": "inferred"
     },
     {
      "seq": 11,
      "t": 83.1,
      "dur": 0.0,
      "box": "privacy",
      "kind": "LLM",
      "tier": "DECISION",
      "called": "System 1: outgoing privacy observation",
      "why": "A typed observation: is the outgoing message clearly free of personal information? Code applies the action policy.",
      "outcome": "unavailable. Code defers this step to the WORKHORSE check; the goal carries on",
      "system1": "escalated",
      "t_source": "recorded"
     },
     {
      "seq": 12,
      "t": 149.9,
      "dur": 6.1,
      "box": "privacy",
      "kind": "LLM",
      "tier": "WORKHORSE",
      "called": "WORKHORSE model: batched privacy check",
      "why": "Re-reads the outgoing message whose quick step was deferred, before anything is sent; code acts on its observation.",
      "outcome": "observed: no personal information. Code sends the message",
      "tokens": {
       "in": 40898,
       "out": 85
      },
      "t_source": "recorded"
     },
     {
      "seq": 13,
      "t": 156.2,
      "dur": 11.1,
      "box": "planner",
      "kind": "LLM",
      "tier": "REASONING",
      "called": "REASONING model: planner",
      "why": "Proposes the skill steps for the fixed goal; code validates them.",
      "outcome": "plan of 8 steps: Agriculture tool: temperature-humidity index (THI), data step: daily maximum, data step: time-axis conversion, data step: time-window selection, Agriculture tool: share of forecast members above the livestock THI limit, data step: clip to the county, Agriculture tool: cattle-area mask, data step: area summary",
      "tokens": {
       "in": 40820,
       "out": 860
      },
      "t_source": "recorded"
     },
     {
      "seq": 14,
      "t": 167.4,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: plan validated",
      "why": "Code checks the plan against the task's template and the fingerprinted goal.",
      "outcome": "valid",
      "t_source": "inferred"
     },
     {
      "seq": 15,
      "t": 167.4,
      "dur": 0.0,
      "box": "reviewer",
      "kind": "TEST",
      "tier": "CODE",
      "called": "advisory reviewer",
      "why": "The optional model reviewer was off in the recorded configuration; code alone accepted the validated plan.",
      "outcome": "skipped (off in the recorded configuration)",
      "t_source": "inferred"
     },
     {
      "seq": 16,
      "t": 259.0,
      "dur": 0.0,
      "box": "authorize",
      "kind": "USER",
      "tier": null,
      "called": "person: approves the exact goal",
      "why": "A separate step from choosing the workflow: the person approves exactly this goal, quoted by its fingerprint.",
      "outcome": "approved in the chat",
      "t_source": "inferred"
     },
     {
      "seq": 17,
      "t": 259.1,
      "dur": 0.0,
      "box": "controller",
      "kind": "TEST",
      "tier": "CODE",
      "called": "gate: authorisation bound",
      "why": "The approval must quote the same goal fingerprint before any calculation may start.",
      "outcome": "bound to the goal",
      "t_source": "inferred"
     },
     {
      "seq": 18,
      "t": 259.1,
      "dur": 23.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "Agriculture tool: temperature-humidity index (THI)",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 19,
      "t": 390.8,
      "dur": 19.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "data step: daily maximum",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 20,
      "t": 457.3,
      "dur": 16.3,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "data step: time-axis conversion",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 21,
      "t": 512.2,
      "dur": 16.2,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "data step: time-window selection",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 22,
      "t": 573.4,
      "dur": 17.2,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "Agriculture tool: share of forecast members above the livestock THI limit",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 23,
      "t": 643.7,
      "dur": 13.1,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 24,
      "t": 700.3,
      "dur": 14.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "data step: clip to the county",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 25,
      "t": 750.3,
      "dur": 12.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "Agriculture tool: cattle-area mask",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 26,
      "t": 798.7,
      "dur": 11.1,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 27,
      "t": 847.1,
      "dur": 11.1,
      "box": "skills",
      "kind": "SKILL",
      "tier": "CODE",
      "called": "data step: area summary",
      "why": "The controller reads the skill and runs this planned step on the approved goal.",
      "outcome": "output recorded",
      "t_source": "recorded"
     },
     {
      "seq": 28,
      "t": 898.4,
      "dur": 10.1,
      "box": "checks",
      "kind": "TEST",
      "tier": "CODE",
      "called": "output check",
      "why": "Code checks this output before any step that uses it may start.",
      "outcome": "passed",
      "t_source": "recorded"
     },
     {
      "seq": 29,
      "t": 978.8,
      "dur": 376.3,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 30,
      "t": 1355.2,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: data verified",
      "why": "Every output must reproduce under strict replay.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 31,
      "t": 1393.9,
      "dur": 40.8,
      "box": "verifier",
      "kind": "TEST",
      "tier": "CODE",
      "called": "strict replay",
      "why": "As the run's record reports it: code re-ran the recorded steps from the inputs and compared every output hash.",
      "outcome": "the record reports outputs reproduced exactly",
      "t_source": "recorded"
     },
     {
      "seq": 32,
      "t": 1434.7,
      "dur": 0.0,
      "box": "verifier",
      "kind": "CODE",
      "tier": "CODE",
      "called": "verifier: final check",
      "why": "Code checks the full set of outputs and receipts once more.",
      "outcome": "verified",
      "t_source": "inferred"
     },
     {
      "seq": 33,
      "t": 1474.0,
      "dur": 0.0,
      "box": "release",
      "kind": "CODE",
      "tier": "CODE",
      "called": "release",
      "why": "No model approves the release: code does, from the gate evidence.",
      "outcome": "released",
      "t_source": "inferred"
     }
    ],
    "tally": {
     "user": 2,
     "code": 22,
     "system1_settled": 3,
     "system1_escalated": 1,
     "REASONING": 1,
     "WORKHORSE": 4,
     "EFFICIENT": 0
    },
    "numbers": []
   }
  ];
  if (typeof module === 'object' && module.exports) { module.exports = RUNS; } else { root.FENEK_RUNS = RUNS; }
})(typeof self !== 'undefined' ? self : this);
