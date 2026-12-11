/* Fenek Kit: the scripted model replies ("Mechanical Turk" mode, the default).
 *
 * No model is called. Every agent or System 1 step plays a pre-written reply from this file.
 * Replies change with the visitor's inputs. The result values a reply states (the onset day and
 * date, the 3-day total, through evidenceLine) are interpolated from the context the deterministic
 * engine passes in, so those values match what the code computed. Other figures are scripted
 * constants of the toy definition (for example "over 3 days"), and some proposals are deliberately
 * wrong (for example the invalid EFFICIENT-tier plan with days: 14) so that a gate can refuse them.
 * The proposals go through the same engine gate functions as a live reply's proposal; tests/run.js
 * runs both through them, and that is the extent of the claim.
 *
 * Edit the wording freely. Keep the proposal shapes: the gates read them.
 */
(function (root) {
  "use strict";

  const fmt = (obj) => JSON.stringify(obj, null, 2);

  // The scripted compiler reads the person's message (it is never given the trusted goal): the area,
  // the threshold and the task come from the text; the rest are the profile's fixed values.
  function compiler(ctx) {
    const text = ctx.message.text;
    const n = ctx.index + 1;
    const areaMatch = text.match(/Toy District [A-Z]/);
    const mmMatch = text.match(/at least (\d+(?:\.\d+)?) mm/);
    const advice = /\bshould\b.*\bplant\b/i.test(text);
    const p = ctx.profile;
    const goal = {
      task: advice ? "planting_advice" : "rainfall_onset",
      area: areaMatch ? areaMatch[0] : null,
      dataset: p.dataset,
      definition: p.definition,
      trigger_total_mm_at_least: mmMatch ? Number(mmMatch[1]) : null,
      search_days: p.search_days.slice(),
      output: p.output,
    };
    if (advice) {
      return {
        thinking: "Compiler " + n + ": the person asks when to plant. That is a request for advice, not for a weather event.",
        text: "I record the task as the person asked it, planting_advice, and change nothing else. " +
          "I do not reword it into an onset question: that would be my goal, not theirs.\n" + fmt(goal),
        proposal: goal,
      };
    }
    return {
      thinking: "Compiler " + n + ": reading message " + ctx.message.id + ". Area " + goal.area + ", trigger at least " +
        goal.trigger_total_mm_at_least + " mm over 3 days; dataset and definition from the profile.",
      text: "Proposed goal:\n" + fmt(goal),
      proposal: goal,
    };
  }

  function planner(ctx) {
    const g = ctx.goal;
    const good = { steps: [{ tool: "onset_calc", args: { area: g.area, threshold_mm: g.trigger_total_mm_at_least, definition: g.definition } }] };
    if (ctx.tier === "EFFICIENT" && ctx.attempt === 0) {
      const bad = { steps: [{ tool: "fetch_live_forecast", args: { area: g.area, days: 14 } }].concat(good.steps) };
      return {
        thinking: "EFFICIENT tier planner: onset needs rainfall. A live forecast might help, so I'll fetch one first to be safe.",
        text: "Proposed plan:\n" + fmt(bad),
        proposal: bad,
      };
    }
    return {
      thinking: ctx.tier + " tier planner: one registered tool covers this. " +
        "Arguments come straight from the goal.",
      text: "Proposed plan:\n" + fmt(good),
      proposal: good,
    };
  }

  function reviewer(ctx) {
    return {
      thinking: "Reviewer (fresh session): the plan uses only onset_calc, with the goal's threshold of " +
        ctx.goal.trigger_total_mm_at_least + " mm. The binding covers goal, plan, definition, tool version and input.",
      text: fmt({ decision: "approve", binding: ctx.binding }),
      proposal: { decision: "approve", binding: ctx.binding },
    };
  }

  function evidenceLine(result) {
    return result.status === "onset_found"
      ? "Replay shows onset on day " + result.onset_day + " (" + result.onset_date + ") with a 3-day total of " + result.trigger_total_mm + " mm"
      : "Replay shows no onset in the search window";
  }

  function verifier(ctx) {
    return {
      thinking: "Verifier (REASONING tier): System 1 was not sure, so I read the evidence myself.",
      text: evidenceLine(ctx.result) + ", and the statement says the same. Verdict:\n" + fmt({ verdict: "consistent" }),
      proposal: { verdict: "consistent" },
    };
  }

  // Categorical scripted observations only: no confidence numbers.
  const SYSTEM1_ANSWERS = {
    confident: { choice: "consistent", certainty: "sure" },
    unsure: { choice: "consistent", certainty: "unsure" },
    flags: { choice: "inconsistent", certainty: "sure" }, // flags an inconsistency
  };

  function system1(ctx) {
    const answer = SYSTEM1_ANSWERS[ctx.inputs.system1];
    const line = evidenceLine(ctx.result);
    const text = {
      confident: line + "; the statement matches.",
      unsure: line + ", but I am not sure the statement's wording matches it.",
      flags: "I read the statement as not matching the evidence (" + line + "). A false alarm in this toy, but a final answer.",
    }[ctx.inputs.system1];
    return {
      thinking: "System 1 (pinned fast observer) at point statement_matches_evidence: observe consistent, inconsistent or abstain. Code decides what to do with it.",
      text: text + "\n" + fmt(answer),
      answer: Object.assign({}, answer),
      source: "scripted",
    };
  }

  const ROLES = { compiler: compiler, planner: planner, reviewer: reviewer, verifier: verifier };

  const provider = {
    name: "scripted",
    reply: function (role, ctx) {
      const fn = ROLES[role];
      if (!fn) throw new Error("no scripted reply for role " + role);
      return Object.assign({ source: "scripted", role: role }, fn(ctx));
    },
    system1: system1,
  };

  const api = { provider: provider, SYSTEM1_ANSWERS: SYSTEM1_ANSWERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FenekScript = api;
})(typeof window !== "undefined" ? window : globalThis);
