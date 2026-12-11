/*
 * Impact recipe (illustrative): a fixed toy recipe with one bounded edit, a plan validated before it runs,
 * out-of-bounds edits turned into a drafted request, and a receipt for every run.
 * Method: the textbook SAM multiplier, M = (I - A)^-1, where A holds the column shares of the endogenous
 * accounts. The SAM is synthetic: small invented numbers, made up for this demo (data/sam-synthetic.js).
 * Works in a browser (window.FenekImpact) and in Node (module.exports), with no dependencies.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../data/sam-synthetic.js"));
  else root.FenekImpact = factory(root.FENEK_SAM);
})(typeof self !== "undefined" ? self : this, function (SAM) {
  "use strict";

  const LABEL = "Illustrative run on a synthetic SAM, computed in your browser; toy assumptions; not a recorded run and not a forecast.";

  // The fixed toy recipe. Only the edits listed here may change, and only inside the demo's allowed ranges
  // (set by the authors for this illustration, not a validated yield-response range).
  const RECIPE = {
    id: "maize-timing-impact",
    version: "1",
    title: "How does an assumed extra demand for maize spread through this toy economy?",
    steps: [
      { pack: "Weather", tool: "onset_day", does: "reports the toy season's rainfall onset day, as context only: it does not change the result" },
      { pack: "Agriculture", tool: "yield_response", does: "records your assumed extra demand for maize, a user-supplied injection; no weather-to-yield or planting-to-yield effect is estimated" },
      { pack: "Impact", tool: "sam_multiplier", does: "spreads the assumed extra demand for maize through the SAM to output and household income" },
    ],
    edits: {
      maize_change_pct: { label: "Assumed extra demand for maize (% of base maize output)", min: 0.5, max: 10, step: 0.5, default: 3 },
    },
    assumption: "Toy assumption: the extra demand is valued at the SAM's base price and enters the maize account " +
                "as an exogenous injection. Its size is your edit, not a measured yield response.",
  };

  function matrix(n, f) { return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j))); }

  // Gauss-Jordan inverse with partial pivoting; throws on a singular matrix.
  function inverse(m) {
    const n = m.length;
    const a = m.map((row, i) => row.concat(matrix(n, (r, c) => (r === c ? 1 : 0))[i]));
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
      if (Math.abs(a[p][c]) < 1e-12) throw new Error("singular matrix");
      [a[c], a[p]] = [a[p], a[c]];
      const d = a[c][c];
      for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = a[r][c];
        for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k];
      }
    }
    return a.map((row) => row.slice(n));
  }

  function totals(sam) {
    const n = sam.accounts.length;
    const rows = sam.flows.map((r) => r.reduce((x, y) => x + y, 0));
    const cols = Array.from({ length: n }, (_, j) => sam.flows.reduce((x, r) => x + r[j], 0));
    return { rows, cols };
  }

  // Every account's receipts must equal its spending.
  function checkBalanced(sam) {
    const t = totals(sam);
    return t.rows.map((r, i) => Math.abs(r - t.cols[i]) < 1e-9 ? null : sam.accounts[i] + " does not balance").filter(Boolean);
  }

  // A = column shares of the endogenous accounts; M = (I - A)^-1.
  function multipliers(sam) {
    const endo = sam.accounts.map((a, i) => (sam.endogenous.includes(a) ? i : -1)).filter((i) => i >= 0);
    const col = totals(sam).cols;
    const A = endo.map((i) => endo.map((j) => sam.flows[i][j] / col[j]));
    const n = endo.length;
    const M = inverse(matrix(n, (i, j) => (i === j ? 1 : 0) - A[i][j]));
    return { accounts: endo.map((i) => sam.accounts[i]), A, M };
  }

  function round(x, d) { const f = Math.pow(10, d); return Math.round(x * f) / f; }

  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  // Exactly the argument keys each step takes: only the Agriculture step carries the one edit.
  const STEP_ARGS = { onset_day: [], yield_response: Object.keys(RECIPE.edits), sam_multiplier: [] };

  // The edit object itself: exactly the recipe's edit keys, each a number inside its range. Never throws.
  function validateEdits(edits) {
    if (!isObj(edits)) return ["the edits must be an object of named values"];
    const p = [];
    Object.keys(edits).forEach((k) => { if (!RECIPE.edits[k]) p.push(k + " is not an edit the recipe allows"); });
    Object.keys(RECIPE.edits).forEach((k) => {
      const e = RECIPE.edits[k], v = edits[k];
      if (!(k in edits)) p.push(k + " is missing");
      else if (typeof v !== "number" || !isFinite(v)) p.push(k + " must be a number");
      else if (v < e.min || v > e.max) p.push(k + " = " + v + " is outside the demo's allowed range " + e.min + " to " + e.max);
    });
    return p;
  }

  // The plan the recipe would run, from the edits, passed through unfiltered so validatePlan sees any extra key.
  function makePlan(edits) {
    const args = isObj(edits) ? Object.assign({}, edits) : {};
    return RECIPE.steps.map((s) => ({ pack: s.pack, tool: s.tool, args: s.tool === "yield_response" ? args : {} }));
  }

  // Returns a list of problems; an empty list means the plan may run. Malformed steps are reported, never thrown on.
  function validatePlan(plan) {
    if (!Array.isArray(plan) || plan.length !== RECIPE.steps.length) return ["the plan must have exactly the recipe's three steps"];
    const p = [];
    plan.forEach((s, i) => {
      const want = RECIPE.steps[i];
      if (!isObj(s)) { p.push("step " + (i + 1) + " is not a step object"); return; }
      const extra = Object.keys(s).filter((k) => !["pack", "tool", "args"].includes(k));
      if (extra.length) p.push("step " + (i + 1) + " has unexpected fields: " + extra.join(", "));
      if (s.pack !== want.pack || s.tool !== want.tool) { p.push("step " + (i + 1) + " is not the recipe's step (" + want.pack + ": " + want.tool + ")"); return; }
      if (!isObj(s.args)) { p.push("step " + (i + 1) + ": args must be an object"); return; }
      const keys = STEP_ARGS[want.tool];
      Object.keys(s.args).filter((k) => !keys.includes(k)).forEach((k) => p.push("step " + (i + 1) + ": " + k + " is not an argument this step takes"));
      keys.filter((k) => !(k in s.args)).forEach((k) => p.push("step " + (i + 1) + ": " + k + " is missing"));
      keys.filter((k) => k in s.args).forEach((k) => {
        const e = RECIPE.edits[k], v = s.args[k];
        if (typeof v !== "number" || !isFinite(v)) p.push(k + " must be a number");
        else if (v < e.min || v > e.max) p.push(k + " = " + v + " is outside the demo's allowed range " + e.min + " to " + e.max);
      });
    });
    return p;
  }

  // An edit outside the recipe's bounds is not calculated: it becomes a drafted request for a reviewer.
  function draftRequest(edits, problems) {
    const shown = isObj(edits) ? Object.keys(edits).map((k) => k + " = " + String(edits[k])).join(", ") : String(edits);
    return {
      kind: "drafted request",
      status: "drafted, not sent; the impact calculation was not run",
      recipe: RECIPE.id + "/" + RECIPE.version,
      asks: "Review a recipe change that allows " + (shown || "no edit"),
      because: problems,
      next: "A reviewer may widen the range in a new recipe version, or decline. Until then, only edits inside the range run.",
    };
  }

  function run(edits, onsetDay, sha256) {
    const plan = makePlan(edits);
    const problems = validateEdits(edits);
    validatePlan(plan).forEach((x) => { if (!problems.includes(x)) problems.push(x); });
    if (problems.length) return { ran: false, request: draftRequest(edits, problems), plan };
    const bad = checkBalanced(SAM);
    if (bad.length) return { ran: false, request: draftRequest(edits, bad), plan };
    const mm = multipliers(SAM);
    const iM = mm.accounts.indexOf(SAM.shock_account);
    const base = totals(SAM).cols[SAM.accounts.indexOf(SAM.shock_account)];
    const shock = base * edits.maize_change_pct / 100;
    const effect = mm.M.map((row) => row[iM] * shock);
    const isHh = (a) => SAM.households.includes(a);
    const output = mm.accounts.reduce((x, a, i) => x + (isHh(a) ? 0 : effect[i]), 0);
    const income = mm.accounts.map((a, i) => ({ group: a, change: round(effect[i], 2) })).filter((x) => isHh(x.group));
    const receipt = {
      recipe: RECIPE.id + "/" + RECIPE.version,
      plan_validated: true,
      inputs: {
        onset_day: onsetDay,
        maize_change_pct: edits.maize_change_pct,
        sam: SAM.id,
        sam_sha256: sha256 ? sha256(JSON.stringify(SAM)) : null,
      },
      method: "SAM multiplier: M = (I - A)^-1, A = column shares of the endogenous accounts (" + mm.accounts.join(", ") +
              "). Injection into the maize account = base maize output x your assumed %.",
      assumption: RECIPE.assumption,
      licence: SAM.licence,
      label: LABEL,
      result: {
        units: SAM.units,
        base_maize_output: round(base, 2),
        injection: round(shock, 2),
        output_by_activity: mm.accounts.map((a, i) => ({ activity: a, change: round(effect[i], 2) })).filter((x) => !isHh(x.activity)),
        total_output_change: round(output, 2),
        household_income_by_group: income,
        total_household_income_change: round(income.reduce((x, y) => x + y.change, 0), 2),
        output_multiplier: round(output / shock, 3),
      },
    };
    return { ran: true, plan, receipt };
  }

  return { LABEL, RECIPE, SAM, inverse, totals, checkBalanced, multipliers, validateEdits, makePlan, validatePlan, draftRequest, run };
});
