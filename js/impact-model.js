/*
 * Toy economic impact recipe: a fixed recipe with bounded edits, a plan validated before it runs, out-of-range edits
 * turned into a drafted request, and a receipt for every run. Built from public methods and openly licensed data only.
 *
 * The chain, one stage per function below:
 *   1. Bass adoption path (Bass 1969), discrete step with the imitation term on the adopted share of the eventual
 *      adopters (q x A / A_max), so it tracks the continuous Bass curve when the ceiling is below 1.
 *   2. Supply shift K per year: the yield-to-K conversion of Alston, Norton & Pardey (1995) and the DREAM manual
 *      (Wood, You & Baitx 2001), K_max = E(Y)/e - E(C)/(1 + E(Y)), scaled by adoption. An alternative "unit-cost"
 *      convention, K = E(Y)/(1 + E(Y)), is offered as a labelled option.
 *   3. Closed-economy surplus per year, parallel shift, linear curves (Alston, Norton & Pardey 1995; DREAM manual),
 *      and the present value of those gross gains (no research or rollout costs deducted, so not a net present value).
 *      Inputs whose peak shift K exceeds 0.5, or whose peak price fall exceeds 30%, are refused: the linear formulas
 *      cannot represent shifts that large.
 *   4. Economy-wide step on the 2019 Kenya macro SAM (Thurlow 2021, CC BY 4.0): fixed-price multipliers
 *      M = (I - A)^-1 (Pyatt & Round 1979), run two ways: producer surplus injected into households
 *      (unconstrained), and extra crop output as a supply-side injection with crops supply-constrained
 *      (semi-input-output, as in Haggblade, Hazell & Brown 1989). The two are alternatives, never added together.
 *
 * Parts of stages 1 to 3 are ported from CREAMpy v1.0.0 (Python; MIT License, Copyright (c) 2026 Neil Hausmann;
 * CITATION.cff, commit 8894a2b; the full notice is in NOTICE) and modified: the Bass step uses q x A / A_max; the
 * J-shift option is not included; the DREAM yield-to-K conversion is added. The formulas here follow the textbook
 * Bass (1969) and DREAM forms, not CREAMpy's code where the two differ. Works in a browser (window.FenekImpact) and in
 * Node (module.exports), with no dependencies.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("../data/sam-kenya-2019.js"));
  else root.FenekImpact = factory(root.FENEK_SAM_KENYA);
})(typeof self !== "undefined" ? self : this, function (SAM) {
  "use strict";

  const LABEL = "Illustration built from public methods and openly licensed data, computed in your browser: not the private model, not a recorded run and not a forecast.";

  // Fixed inputs. Sourced ones name their source; the rest say they are assumptions.
  const FIXED = {
    base_output_t: { value: 3688500, unit: "tonnes of maize a year", source: "Willy et al. (2021): Kenya maize output, 2017 average" },
    ksh_per_usd: { value: 102, unit: "KSh per USD", source: "Willy et al. (2021): exchange rate used in their analysis (2017)" },
    price_ksh_per_t: { value: 35000, unit: "KSh per tonne", source: "Assumption: an illustrative maize price, not a market price (the same illustrative price as the maize comparison tab)" },
    input_cost_change_pct: { value: 0, unit: "% of cost per hectare", source: "Assumption: no change in input cost per hectare" },
    success_probability: { value: 1, unit: "0 to 1", source: "Assumption: the technology is taken as already proven" },
  };

  // The fixed recipe. Only these edits may change, each inside the demo's allowed range (set by the authors for this
  // illustration). Defaults name their source; "assumption" marks a value with no open source.
  const RECIPE = {
    id: "maize-variety-impact",
    version: "2",
    title: "If farmers adopt a higher-yielding maize variety, who gains, and how does it spread through Kenya's economy?",
    steps: [
      { pack: "Agriculture", tool: "adoption_path", does: "traces the share of maize area under the new variety, year by year (Bass diffusion)" },
      { pack: "Agriculture", tool: "yield_shift", does: "turns the yield gain into a downward shift of the supply curve (K, a share of the price), scaled by adoption" },
      { pack: "Impact", tool: "surplus_npv", does: "splits each year's gain between producers and consumers, and discounts it to a present value (no costs deducted)" },
      { pack: "Impact", tool: "sam_economy_wide", does: "spreads the final year's gain through the 2019 Kenya social accounting matrix, two ways" },
    ],
    edits: {
      adoption_ceiling_pct: { label: "Adoption ceiling (% of maize area that ever adopts)", min: 10, max: 90, step: 5, default: 65, source: "Willy et al. (2021), the authors' assumption" },
      bass_p: { label: "Bass innovation coefficient p (per year)", min: 0.001, max: 0.1, step: 0.001, default: 0.03, source: "Assumption: a commonly quoted cross-product average, not an estimate for maize in Kenya" },
      bass_q: { label: "Bass imitation coefficient q (per year)", min: 0, max: 1, step: 0.01, default: 0.38, source: "Assumption: a commonly quoted cross-product average, not an estimate for maize in Kenya" },
      years: { label: "Years after launch", min: 5, max: 30, step: 1, default: 20, integer: true, source: "Willy et al. (2021): a 20-year horizon" },
      yield_gain_pct: { label: "Yield gain for adopters (%)", min: 5, max: 60, step: 1, default: 42, source: "Willy et al. (2021): DroughtTEGO hybrid maize yield gain, matched-sample estimate" },
      supply_elasticity: { label: "Supply elasticity", min: 0.6, max: 3, step: 0.1, default: 1, source: "Assumption: a common teaching value; no openly licensed Kenya estimate was found" },
      k_convention: { label: "Yield-to-cost conversion", choices: ["dream", "unit-cost"], default: "dream", source: "DREAM manual (default); the unit-cost view as used in CREAMpy (option)" },
      demand_elasticity: { label: "Demand elasticity (absolute value)", min: 0.1, max: 3, step: 0.1, default: 0.5, source: "Assumption: a common teaching value; no openly licensed Kenya estimate was found" },
      discount_rate_pct: { label: "Real discount rate (%)", min: 1, max: 20, step: 0.5, default: 10, source: "Willy et al. (2021)" },
    },
  };
  // Joint limits on the combination of edits, checked before the calculation: the peak supply shift K and the peak
  // relative price fall Z, both at the adoption ceiling. Set by the authors for this illustration.
  const LIMITS = { k_peak: 0.5, price_fall: 0.3 };
  // The trade closures differ between stages, so the page states it wherever the economy-wide views appear.
  const TRADE_NOTE = "Stage 3 assumes a closed economy (the maize price falls); the supply-constrained view shows the extra crop as " +
    "exportable or stocked, and neither view injects the consumers' gain from the lower price, so the economy-wide views are partial.";
  // Exactly the argument keys each step takes; each edit belongs to the first step that needs it.
  const STEP_ARGS = {
    adoption_path: ["adoption_ceiling_pct", "bass_p", "bass_q", "years"],
    yield_shift: ["yield_gain_pct", "supply_elasticity", "k_convention"],
    surplus_npv: ["demand_elasticity", "discount_rate_pct"],
    sam_economy_wide: [],
  };
  const DEFAULTS = Object.keys(RECIPE.edits).reduce((o, k) => { o[k] = RECIPE.edits[k].default; return o; }, {});

  // ---------------------------------------------------------------- stage 1: Bass adoption
  // Discrete Bass: a_t = (p + q * A_{t-1} / A_max) * (A_max - A_{t-1}), A_t = min(A_max, A_{t-1} + a_t), A_0 = 0.
  // Returns A_0 .. A_years as shares of all maize area.
  function bassPath(p, q, aMax, years) {
    const a = [0];
    for (let t = 1; t <= years; t++) {
      const prev = a[t - 1];
      a.push(Math.min(aMax, prev + (p + q * prev / aMax) * (aMax - prev)));
    }
    return a;
  }
  // Continuous Bass: A(t) = A_max * (1 - e^{-(p+q)t}) / (1 + (q/p) e^{-(p+q)t}).
  function bassContinuous(p, q, aMax, t) {
    const e = Math.exp(-(p + q) * t);
    return aMax * (1 - e) / (1 + (q / p) * e);
  }

  // ---------------------------------------------------------------- stage 2: yield gain to supply shift K
  // DREAM / Alston-Norton-Pardey: K_max = E(Y)/e - E(C)/(1 + E(Y)), proportions. Unit-cost view: E(Y)/(1 + E(Y)).
  function kMax(yieldGain, supplyElasticity, costChange, convention) {
    if (convention === "unit-cost") return yieldGain / (1 + yieldGain);
    return yieldGain / supplyElasticity - (costChange || 0) / (1 + yieldGain);
  }

  // ---------------------------------------------------------------- stage 3: closed-economy surplus
  // Z = K e/(e + n); dCS = P0 Q0 Z (1 + 0.5 Z n); dPS = P0 Q0 (K - Z)(1 + 0.5 Z n); dTS = dCS + dPS.
  function surplus(K, supplyElasticity, demandElasticity, P0, Q0) {
    const Z = K * supplyElasticity / (supplyElasticity + demandElasticity);
    const c = 1 + 0.5 * Z * demandElasticity;
    const cs = P0 * Q0 * Z * c, ps = P0 * Q0 * (K - Z) * c;
    return { Z, cs, ps, ts: cs + ps };
  }
  // Present value = sum_t x_t / (1 + r)^t, with t = 0 the launch year.
  function npv(series, r) { return series.reduce((s, x, t) => s + x / Math.pow(1 + r, t), 0); }

  // ---------------------------------------------------------------- stage 4: SAM multipliers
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
  const mulVec = (m, v) => m.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));

  function totals(sam) {
    const n = sam.accounts.length;
    const rows = sam.flows.map((r) => r.reduce((x, y) => x + y, 0));
    const cols = Array.from({ length: n }, (_, j) => sam.flows.reduce((x, r) => x + r[j], 0));
    return { rows, cols };
  }

  // Every account's receipts must equal its spending, to within tol (the printed table is rounded to 1 KSh bn).
  function checkBalanced(sam, tol) {
    const t = totals(sam), e = tol == null ? 1e-9 : tol;
    return t.rows.map((r, i) => Math.abs(r - t.cols[i]) <= e ? null : sam.accounts[i] + " does not balance").filter(Boolean);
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

  // Supply-constrained (semi-input-output) solve on an endogenous coefficient matrix A. c lists the constrained
  // accounts: their output yC is given, and their exogenous demand xC (net exports or stock change) adjusts.
  //   (I - A_uu) y_u = x_u + A_uc y_c ;  x_c = (I - A_cc) y_c - A_cu y_u
  function constrained(A, c, xU, yC) {
    const n = A.length, u = [];
    for (let i = 0; i < n; i++) if (!c.includes(i)) u.push(i);
    const sub = (rows, cols) => rows.map((i) => cols.map((j) => A[i][j]));
    const Muu = inverse(matrix(u.length, (i, j) => (i === j ? 1 : 0) - A[u[i]][u[j]]));
    const Auc = sub(u, c), Acu = sub(c, u), Acc = sub(c, c);
    const rhs = mulVec(Auc, yC).map((x, i) => x + xU[i]);
    const yU = mulVec(Muu, rhs);
    const accY = mulVec(Acc, yC), accU = mulVec(Acu, yU);
    const xC = yC.map((y, i) => y - accY[i] - accU[i]);
    return { u, c, yU, xC };
  }

  // Splits Activities into a crop account (holding maize) and other activities, in proportion to share, with the same
  // spending pattern for both: a derived approximation, because the macro SAM has no crop account of its own.
  function splitCrops(sam, share) {
    const k = sam.accounts.indexOf("Activities");
    const accounts = ["Crops (holds maize)", "Other activities"].concat(sam.accounts.filter((_, i) => i !== k));
    const old = [k].concat(sam.accounts.map((_, i) => i).filter((i) => i !== k));
    const w = (newIdx) => (newIdx === 0 ? share : newIdx === 1 ? 1 - share : 1);
    const src = (newIdx) => (newIdx <= 1 ? k : old[newIdx - 1]);
    const n = accounts.length;
    const flows = matrix(n, (i, j) => sam.flows[src(i)][src(j)] * w(i) * w(j));
    const endogenous = ["Crops (holds maize)", "Other activities"].concat(sam.endogenous.filter((a) => a !== "Activities"));
    return Object.assign({}, sam, { accounts, endogenous, flows });
  }

  function round(x, d) { const f = Math.pow(10, d); return Math.round(x * f) / f; }
  const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);

  function rangeProblem(k, v) {
    const e = RECIPE.edits[k];
    if (e.choices) return e.choices.includes(v) ? null : k + " = " + String(v) + " is not one of the allowed choices: " + e.choices.join(", ");
    if (typeof v !== "number" || !isFinite(v)) return k + " must be a number";
    if (v < e.min || v > e.max) return k + " = " + v + " is outside the demo's allowed range " + e.min + " to " + e.max;
    if (e.integer && Math.round(v) !== v) return k + " must be a whole number";
    return null;
  }

  // The edit object itself: exactly the recipe's edit keys, each allowed. Never throws.
  function validateEdits(edits) {
    if (!isObj(edits)) return ["the edits must be an object of named values"];
    const p = [];
    Object.keys(edits).forEach((k) => { if (!RECIPE.edits[k]) p.push(k + " is not an edit the recipe allows"); });
    Object.keys(RECIPE.edits).forEach((k) => {
      if (!(k in edits)) p.push(k + " is missing");
      else { const why = rangeProblem(k, edits[k]); if (why) p.push(why); }
    });
    return p;
  }

  // The plan the recipe would run: each step gets exactly its own edits; unknown keys ride on the first step, so
  // validatePlan sees them.
  function makePlan(edits) {
    const e = isObj(edits) ? edits : {};
    const known = new Set(Object.keys(RECIPE.edits));
    return RECIPE.steps.map((s, i) => {
      const args = {};
      STEP_ARGS[s.tool].forEach((k) => { if (k in e) args[k] = e[k]; });
      if (i === 0) Object.keys(e).filter((k) => !known.has(k)).forEach((k) => { args[k] = e[k]; });
      return { pack: s.pack, tool: s.tool, args };
    });
  }

  // Returns a list of problems; an empty list means the plan may run. Malformed steps are reported, never thrown on.
  function validatePlan(plan) {
    if (!Array.isArray(plan) || plan.length !== RECIPE.steps.length) return ["the plan must have exactly the recipe's " + RECIPE.steps.length + " steps"];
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
      keys.filter((k) => k in s.args).forEach((k) => { const why = rangeProblem(k, s.args[k]); if (why) p.push(why); });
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

  // The economy-wide step for one year's gain, both ways. Amounts in KSh bn.
  function economyWide(sam, psKshBn, cropOutputKshBn) {
    const split = splitCrops(sam, sam.crop_share_of_gdp);
    const mm = multipliers(split);
    const at = (name) => mm.accounts.indexOf(name);
    const iHh = at("Households"), iFac = at("Factors"), iCrop = at("Crops (holds maize)"), iOther = at("Other activities");
    // Unconstrained: producer surplus paid to households. Its GDP is the factor income this induces; the producer gain
    // itself is not counted again.
    const unc = mm.M.map((row) => row[iHh] * psKshBn);
    // Constrained: crop output is fixed by supply, raised by the extra output; no other injection.
    const con = constrained(mm.A, [iCrop], Array(mm.accounts.length - 1).fill(0), [cropOutputKshBn]);
    const conAt = (i) => con.yU[con.u.indexOf(i)];
    return {
      accounts: mm.accounts,
      per_ksh_into_households: { gdp: mm.M[iFac][iHh], household_income: mm.M[iHh][iHh], activity_output: mm.M[iCrop][iHh] + mm.M[iOther][iHh] },
      unconstrained: {
        injection: psKshBn,
        gdp: unc[iFac], household_income: unc[iHh], activity_output: unc[iCrop] + unc[iOther],
      },
      constrained: {
        injection: cropOutputKshBn,
        gdp: conAt(iFac), household_income: conAt(iHh), activity_output: cropOutputKshBn + conAt(iOther),
        crop_surplus_for_export_or_stock: con.xC[0],
      },
    };
  }

  function run(edits, sha256) {
    const plan = makePlan(edits);
    const problems = validateEdits(edits);
    validatePlan(plan).forEach((x) => { if (!problems.includes(x)) problems.push(x); });
    if (problems.length) return { ran: false, request: draftRequest(edits, problems), plan };
    const bad = checkBalanced(SAM, 2);
    if (bad.length) return { ran: false, request: draftRequest(edits, bad), plan };

    const aMax = edits.adoption_ceiling_pct / 100, eps = edits.supply_elasticity, eta = edits.demand_elasticity;
    const r = edits.discount_rate_pct / 100, P0 = FIXED.price_ksh_per_t.value, Q0 = FIXED.base_output_t.value;
    const K0 = kMax(edits.yield_gain_pct / 100, eps, FIXED.input_cost_change_pct.value / 100, edits.k_convention);
    // Joint limits: each input can be inside its range while the combination is not (a price that falls below zero).
    // The peak is at the adoption ceiling. Beyond these, the linear surplus formulas cannot represent the shift.
    const kPeak = K0 * FIXED.success_probability.value * aMax, zPeak = kPeak * eps / (eps + eta);
    const joint = [];
    if (kPeak > LIMITS.k_peak) joint.push("the peak supply shift K = " + round(kPeak, 2) + " (at the adoption ceiling) is outside the demo's allowed limit of " + LIMITS.k_peak);
    if (zPeak > LIMITS.price_fall) joint.push("the peak maize price fall = " + Math.round(zPeak * 100) + "% is outside the demo's allowed limit of " + Math.round(LIMITS.price_fall * 100) + "%");
    if (joint.length) {
      joint.push("these inputs are each inside their ranges, but together give a shift larger than the linear surplus formulas can represent (Alston, Norton & Pardey 1995 warn against large shifts)");
      return { ran: false, request: draftRequest(edits, joint), plan };
    }
    const A = bassPath(edits.bass_p, edits.bass_q, aMax, edits.years);
    const rows = A.map((a, t) => {
      const K = K0 * FIXED.success_probability.value * a;
      const s = surplus(K, eps, eta, P0, Q0);
      return { year: t, adoption: a, K, Z: s.Z, ps: s.ps / 1e9, cs: s.cs / 1e9, ts: s.ts / 1e9 };
    });
    const last = rows[rows.length - 1];
    const npvPs = npv(rows.map((x) => x.ps), r), npvCs = npv(rows.map((x) => x.cs), r), npvTs = npv(rows.map((x) => x.ts), r);
    // Extra maize output in the final year, closed economy: dQ = Q0 e (K - Z); valued at P0, in KSh bn.
    const extraOutputT = Q0 * eps * (last.K - last.Z);
    const ew = economyWide(SAM, last.ps, P0 * extraOutputT / 1e9);
    const usd = (kshBn) => kshBn * 1e3 / FIXED.ksh_per_usd.value; // KSh bn to USD million
    const r2 = (x) => round(x, 2), r3 = (x) => round(x, 3);

    const receipt = {
      recipe: RECIPE.id + "/" + RECIPE.version,
      plan_validated: true,
      inputs: {
        edits: Object.assign({}, edits),
        fixed: Object.keys(FIXED).reduce((o, k) => { o[k] = FIXED[k].value; return o; }, {}),
        sam: SAM.id,
        sam_sha256: sha256 ? sha256(JSON.stringify(SAM)) : null,
      },
      method: [
        "Adoption: discrete Bass, a_t = (p + q x A/A_max)(A_max - A), from zero in the launch year.",
        edits.k_convention === "dream" ? "Supply shift: K_max = yield gain / supply elasticity - cost change / (1 + yield gain) (DREAM), times adoption."
          : "Supply shift: K_max = yield gain / (1 + yield gain) (unit-cost view, the option), times adoption.",
        "Surplus: closed economy, linear curves, parallel shift; price falls by Z = K e/(e + n); producers get (K - Z), consumers Z, each times P0 Q0 (1 + Z n / 2).",
        "Present value: each year's gross gain discounted to the launch year at the real rate; no research or rollout costs are deducted, so it is not a net present value.",
        "Economy-wide, final year: (a) unconstrained, producer surplus paid to households, effect = M x injection, M = (I - A)^-1 over activities, commodities, factors, enterprises and households; " +
          "(b) supply-constrained, crops' output fixed and raised by the extra maize output, other accounts solved for (semi-input-output). The two are alternatives, not added.",
      ].join(" "),
      assumptions: "Bass p and q, both elasticities, the maize price, no input-cost change and certain success are assumptions, not estimates. " +
        "The crop account is split out of the macro SAM's activities in proportion to crops' share of GDP, with the average activity's spending pattern. " +
        TRADE_NOTE + " Values mix years (2017 output and exchange rate, 2019 SAM) and are not price-adjusted.",
      licence: SAM.licence,
      label: LABEL,
      result: {
        units: "KSh bn a year unless stated; USD at " + FIXED.ksh_per_usd.value + " KSh per USD",
        k_max: r3(K0),
        k_convention: edits.k_convention,
        unit_cost_fall_pct: round(edits.yield_gain_pct / (100 + edits.yield_gain_pct) * 100, 1),
        k_peak: r3(kPeak),
        large_shift: last.K > 0.1,
        final_k: r3(last.K),
        price_fall_pct_final_year: round(last.Z * 100, 1),
        output_rise_pct_final_year: round(eps * (last.K - last.Z) * 100, 1),        by_year: rows.map((x) => ({ year: x.year, adoption_pct: round(x.adoption * 100, 1), K: r3(x.K), producer: r2(x.ps), consumer: r2(x.cs), total: r2(x.ts) })),
        npv: { producer: r2(npvPs), consumer: r2(npvCs), total: r2(npvTs), total_usd_million: round(usd(npvTs), 0), producer_usd_million: round(usd(npvPs), 0) },
        economy_year: last.year,
        extra_output_tonnes: Math.round(extraOutputT),
        multipliers_per_ksh_into_households: { gdp: r3(ew.per_ksh_into_households.gdp), household_income: r3(ew.per_ksh_into_households.household_income), activity_output: r3(ew.per_ksh_into_households.activity_output) },
        unconstrained: { injection: r2(ew.unconstrained.injection), gdp: r2(ew.unconstrained.gdp), household_income: r2(ew.unconstrained.household_income), activity_output: r2(ew.unconstrained.activity_output) },
        constrained: { injection: r2(ew.constrained.injection), gdp: r2(ew.constrained.gdp), household_income: r2(ew.constrained.household_income), activity_output: r2(ew.constrained.activity_output),
          crop_surplus_for_export_or_stock: r2(ew.constrained.crop_surplus_for_export_or_stock) },
      },
    };
    return { ran: true, plan, receipt };
  }

  return { LABEL, FIXED, RECIPE, STEP_ARGS, DEFAULTS, LIMITS, TRADE_NOTE, SAM, bassPath, bassContinuous, kMax, surplus, npv, inverse, totals, checkBalanced,
    multipliers, constrained, splitCrops, economyWide, validateEdits, makePlan, validatePlan, draftRequest, run };
});
