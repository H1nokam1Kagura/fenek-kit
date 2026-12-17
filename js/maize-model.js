/* Fenek Kit: the maize example's arithmetic. Deterministic scenario arithmetic only: no forecast, no yield
 * model, no lending decision, no priced insurance product, and no engine run.
 *  - Agriculture: modified growing degree days (10 °C base, 30 °C cap, both daily extremes clipped), the first
 *    day a supplied requirement is reached, and the all-years screen.
 *  - Finance: one season's revenue, operating cost, simple interest on the borrowed share, net profit and
 *    net return on total cost. Loan principal finances costs already counted; it is not counted twice.
 *  - Insurance: a supplied drought or excess-wetness index contract (rain AND a soil-moisture run, inside an
 *    explicit window), its fixed payout, and the two basis-risk directions.
 * Missing data stay missing: nothing here turns an unknown into zero, a pass or a loss.
 * Works in a browser (window.FenekMaize) and in Node (module.exports), with no dependencies.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FenekMaize = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const finite = (x) => typeof x === "number" && Number.isFinite(x);

  // ---------------------------------------------------------------- Agriculture
  const clip = (x) => Math.min(30, Math.max(10, x));
  // Celsius degree-days. A missing or reversed pair of extremes is null, never zero.
  function gdd(tmin, tmax) {
    if (!finite(tmin) || !finite(tmax) || tmin > tmax) return null;
    return (clip(tmin) + clip(tmax)) / 2 - 10;
  }
  // First 1-based day reaching the requirement. accumulatedGdd is the total over the valid days of the whole
  // supplied window, not the value on the crossing day. A missing temperature makes the season incomplete.
  function maturity(daily, requirement) {
    if (!finite(requirement) || requirement <= 0) throw new RangeError("Positive GDD requirement required");
    if (!Array.isArray(daily)) throw new TypeError("Daily observations must be an array");
    let accumulatedGdd = 0, crossing = null, crossingGdd = null;
    const missingDays = [];
    Array.from(daily).forEach((row, index) => {
      const amount = row && typeof row === "object" ? gdd(row.tmin, row.tmax) : null;
      if (amount == null) { missingDays.push(index + 1); return; }
      accumulatedGdd += amount;
      if (crossing === null && accumulatedGdd >= requirement) { crossing = index + 1; crossingGdd = accumulatedGdd; }
    });
    const complete = daily.length > 0 && missingDays.length === 0;
    return {
      days: complete ? crossing : null, accumulatedGdd, crossingGdd: complete ? crossingGdd : null, complete,
      reason: !complete ? "incomplete_temperature_data" : crossing === null ? "not_reached_in_window" : "reached",
      evaluatedDays: daily.length - missingDays.length, totalDays: daily.length, missingDays,
      units: "Celsius degree-days", requirement,
    };
  }
  // netRoi must already include costs and financing. Evidence must be affirmative: a year counts as evaluated
  // only with complete === true, and passes only with matured === true as well. complete omitted, null or
  // false is unknown (incomplete_year); matured false is a known failure; matured omitted or null is unknown.
  function screen(rows, threshold, requiredShare) {
    if (threshold === undefined) threshold = 0.25;
    if (requiredShare === undefined) requiredShare = 0.75;
    if (!Array.isArray(rows)) throw new TypeError("Year rows must be an array");
    if (!finite(threshold) || !finite(requiredShare) || requiredShare < 0 || requiredShare > 1)
      throw new RangeError("Finite ROI threshold and required share in [0,1] required");
    const seen = new Set();
    const outcomes = rows.map((row) => {
      const year = row && row.year;
      if (Number.isInteger(year)) {
        if (seen.has(year)) throw new RangeError("Duplicate year cannot count twice: " + year);
        seen.add(year);
      }
      // Maturity unknown (neither true nor false) leaves the year unevaluated, never a pass.
      const valid = !!row && Number.isInteger(year) && finite(row.netRoi) && row.complete === true
        && (row.matured === true || row.matured === false);
      return { year: year == null ? null : year, valid,
        passes: valid && row.matured === true && row.netRoi >= threshold,
        reason: !valid ? "incomplete_year" : row.matured === false ? "not_mature" : row.netRoi >= threshold ? "meets_threshold" : "below_threshold" };
    });
    const totalYears = rows.length;
    const validYears = outcomes.filter((x) => x.valid).length;
    const passingYears = outcomes.filter((x) => x.passes).length;
    const share = validYears ? passingYears / validYears : null;
    const coverageComplete = totalYears > 0 && validYears === totalYears;
    const qualifies = coverageComplete && share >= requiredShare;
    return { totalYears, validYears, missingYears: totalYears - validYears, passingYears, share,
      allYearsShare: totalYears ? passingYears / totalYears : null, coverageComplete, qualifies,
      status: !coverageComplete ? "incomplete" : qualifies ? "meets_rule" : "below_rule",
      threshold, requiredShare, outcomes };
  }

  // ---------------------------------------------------------------- Finance
  function finiteArg(value, name) {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError(name + " must be a finite number");
    return value;
  }
  function checked(value, name) { return finiteArg(value, name + " result (overflow)"); }
  function seasonal(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new TypeError("input must be an object");
    ["yieldTonnesHa", "pricePerTonne", "seedCostHa", "otherCostHa", "loanFraction", "annualRate", "durationDays"].forEach((name) => {
      finiteArg(input[name], name);
      if (input[name] < 0) throw new RangeError(name + " must be nonnegative");
    });
    if (input.loanFraction > 1) throw new RangeError("loanFraction must be between 0 and 1");
    const revenue = checked(input.yieldTonnesHa * input.pricePerTonne, "revenue");
    const operatingCost = checked(input.seedCostHa + input.otherCostHa, "operatingCost");
    const principal = checked(operatingCost * input.loanFraction, "principal");
    const interest = checked(principal * input.annualRate * (input.durationDays / 365), "interest");
    // The loan finances operating costs already included here. Its principal is not added again.
    const totalCost = checked(operatingCost + interest, "totalCost");
    const netProfit = checked(revenue - totalCost, "netProfit");
    return { revenue, operatingCost, principal, interest, totalCost, netProfit,
      roi: totalCost === 0 ? null : checked(netProfit / totalCost, "roi"),
      roiReason: totalCost === 0 ? "undefined_zero_total_cost" : null,
      interestConvention: "simple_actual_days_over_365", currencyBasis: "same_currency_per_hectare" };
  }

  // ---------------------------------------------------------------- Insurance (illustrative index contract)
  function bounded(x, name, max) {
    if (typeof x !== "number" || !Number.isFinite(x)) throw new TypeError(name + " must be finite numeric");
    if (x < 0 || (max !== undefined && x > max)) throw new RangeError(name + " is out of range");
    return x;
  }
  function evaluateIndex(input) {
    if (!input || !["drought", "excessWetness"].includes(input.kind)) throw new TypeError("kind must be drought or excessWetness");
    if (!Array.isArray(input.daily) || !input.window) throw new TypeError("supply daily observations and an explicit window");
    const startIndex = input.window.startIndex, endIndex = input.window.endIndex;
    if (!Number.isSafeInteger(startIndex) || !Number.isSafeInteger(endIndex) || startIndex < 0
        || endIndex < startIndex || endIndex >= input.daily.length) throw new RangeError("window is zero-based inclusive and must lie within daily observations");
    const windowDays = endIndex - startIndex + 1;
    if (!Number.isSafeInteger(input.requiredConsecutiveDays) || input.requiredConsecutiveDays < 1
        || input.requiredConsecutiveDays > windowDays) throw new RangeError("requiredConsecutiveDays must be an integer within the window length");
    bounded(input.rainThresholdMm, "rainThresholdMm"); bounded(input.soilThreshold, "soilThreshold", 1);
    bounded(input.premium, "premium"); bounded(input.payout, "payout");
    let totalRainMm = 0, validRainDays = 0, validSoilDays = 0, streak = 0, longest = 0;
    // The supplied rainfall series is in hundredths of a millimetre. Sum those
    // units exactly when possible so equality keeps its contractual meaning.
    // Preserve the original precision for other callers with finer input data.
    let rainHundredths = 0;
    const missingDays = [], drought = input.kind === "drought";
    for (let i = startIndex; i <= endIndex; i++) {
      const day = input.daily[i];
      if (day !== null && day !== undefined && (typeof day !== "object" || Array.isArray(day))) throw new TypeError("each day must be an observation object or missing");
      const rain = day && day.precipMm, soil = day && day.soilMoisture;
      const rainMissing = rain === null || rain === undefined, soilMissing = soil === null || soil === undefined;
      if (rainMissing || soilMissing) missingDays.push(i);
      if (!rainMissing) {
        totalRainMm += bounded(rain, "precipMm at " + i); validRainDays++;
        if (rainHundredths !== null) {
          const units = Math.round(rain * 100);
          rainHundredths = units / 100 === rain && Number.isSafeInteger(rainHundredths + units)
            ? rainHundredths + units : null;
        }
        if (!Number.isFinite(totalRainMm)) throw new RangeError("rainfall sum overflow");
      }
      if (soilMissing) { streak = 0; continue; }
      bounded(soil, "soilMoisture at " + i, 1); validSoilDays++;
      const meets = drought ? soil <= input.soilThreshold : soil >= input.soilThreshold;
      streak = meets ? streak + 1 : 0; longest = Math.max(longest, streak);
    }
    const complete = missingDays.length === 0;
    if (rainHundredths !== null) totalRainMm = rainHundredths / 100;
    const rainCondition = validRainDays === windowDays ? (drought ? totalRainMm <= input.rainThresholdMm : totalRainMm >= input.rainThresholdMm) : null;
    const soilCondition = validSoilDays === windowDays ? longest >= input.requiredConsecutiveDays : null;
    const triggered = complete ? rainCondition && soilCondition : null;
    const payoutAmount = complete ? (triggered ? input.payout : 0) : null;
    return { kind: input.kind, status: complete ? "complete" : "incomplete", window: { startIndex, endIndex },
      observedIndex: { totalRainMm: validRainDays === windowDays ? totalRainMm : null,
        longestSoilStreakDays: validSoilDays === windowDays ? longest : null, windowDays, validRainDays, validSoilDays, missingDays },
      triggerRule: { rainThresholdMm: input.rainThresholdMm, soilThreshold: input.soilThreshold,
        requiredConsecutiveDays: input.requiredConsecutiveDays, comparison: drought ? "at_or_below" : "at_or_above", combination: "AND" },
      rainCondition, soilCondition, triggered, premium: input.premium, payoutAmount,
      netInsuranceEffect: complete ? payoutAmount - input.premium : null,
      soilUnit: "m3/m3", interpretation: "illustrative_index_not_damage_assessment" };
  }
  // Needs an observed loss, which this example does not have: its yields are independent assumptions.
  function basisRisk(observedLoss, payoutAmount) {
    if (observedLoss === null || observedLoss === undefined || payoutAmount === null || payoutAmount === undefined) return "unknown";
    bounded(observedLoss, "observedLoss"); bounded(payoutAmount, "payoutAmount");
    if (observedLoss > 0) return payoutAmount > 0 ? "loss_and_payout" : "loss_without_payout";
    return payoutAmount > 0 ? "payout_without_loss" : "neither_loss_nor_payout";
  }

  // ---------------------------------------------------------------- the example's defaults and screen
  const RULE = { minimumRoi: 0.25, requiredYearShare: 0.75, requiresCompleteCoverage: true };
  const DEFAULTS = { pricePerTonne: 35000, otherCostHa: 38000, shortSeed: 6500, longSeed: 9500, loanFraction: 0.5, annualRate: 0.12 };
  // Hand-chosen to illustrate the synthetic episodes; zero-based inclusive windows. Not calibrated terms.
  const PRESETS = {
    drought: { kind: "drought", window: { startIndex: 45, endIndex: 64 }, rainThresholdMm: 10, soilThreshold: 0.10, requiredConsecutiveDays: 15, premium: 2500, payout: 15000 },
    excessWetness: { kind: "excessWetness", window: { startIndex: 70, endIndex: 74 }, rainThresholdMm: 250, soilThreshold: 0.40, requiredConsecutiveDays: 5, premium: 2500, payout: 15000 },
  };
  const REASON_TEXT = {
    incomplete_season_window: "Season window is explicitly incomplete or shorter than expected; financial outcome unresolved",
    incomplete_temperature_data: "Missing temperature in the season; maturity, and so the financial outcome, unresolved",
    not_reached_in_window: "Maturity requirement not reached within the supplied season; no harvest date, so no financial outcome",
    missing_or_invalid_supplied_yield: "Missing or invalid supplied yield; not treated as zero",
    no_assumptions: "Financial assumptions need correction",
    undefined_zero_total_cost: "ROI undefined: total cost is zero",
  };

  function context(year) {
    const daily = Array.isArray(year.daily) ? year.daily : [];
    const rain = daily.map((d) => d && d.rainMm), soil = daily.map((d) => d && d.soilMoisture);
    return {
      rain: daily.length && rain.every(finite) ? rain.reduce((a, b) => a + b, 0) : null,
      soil: daily.length && soil.every(finite) ? soil.reduce((a, b) => a + b, 0) / daily.length : null,
      days: daily.length,
    };
  }
  // One county-season-variety: maturity first, then finance only if the season is complete, maturity was
  // reached and a yield was supplied. suppliedYield overrides the dataset's value (the tab's yield edits).
  function evaluateYear(year, variety, inputs, suppliedYield) {
    const y = suppliedYield !== undefined ? suppliedYield : year[variety.id + "YieldTonnesHa"];
    const row = { year: year.year, variety, context: context(year), yield: y === undefined ? null : y,
      maturity: null, financial: null, complete: false, partialGdd: false, status: "unknown", reasonCode: null, reason: "" };
    const stop = (code, text) => { row.reasonCode = code; row.reason = text || REASON_TEXT[code] || String(code); return row; };
    try {
      row.maturity = maturity(year.daily, variety.requiredGdd);
      const incompleteWindow = year.seasonWindowComplete === false || (year.expectedDays !== undefined &&
        (!Number.isInteger(year.expectedDays) || year.expectedDays <= 0 || year.daily.length !== year.expectedDays));
      row.partialGdd = incompleteWindow || row.maturity.complete !== true;
      if (incompleteWindow) return stop("incomplete_season_window");
      if (row.maturity.complete !== true || !finite(row.maturity.days)) return stop(row.maturity.reason);
      if (!finite(row.yield) || row.yield < 0) return stop("missing_or_invalid_supplied_yield");
      if (!inputs) return stop("no_assumptions");
      row.financial = seasonal({ yieldTonnesHa: row.yield, pricePerTonne: inputs.pricePerTonne,
        seedCostHa: variety.id === "short" ? inputs.shortSeed : inputs.longSeed, otherCostHa: inputs.otherCostHa,
        loanFraction: inputs.loanFraction, annualRate: inputs.annualRate, durationDays: row.maturity.days });
      if (!finite(row.financial.roi)) return stop(row.financial.roiReason || "undefined_roi", "ROI is undefined");
      row.complete = true;
      row.status = row.financial.roi >= RULE.minimumRoi ? "pass" : "fail";
      row.reason = row.status === "pass" ? "ROI at least 25%" : "ROI below 25%";
    } catch (err) { return stop("error", err && err.message ? err.message : "Unable to evaluate this year"); }
    return row;
  }
  // The same row with the index contract: premium paid upfront from cash (not financed) and counted as a cost;
  // a payout is a receipt. An incomplete index leaves the insured outcome unresolved, never a zero payout.
  function insure(row, index, premium) {
    const f = row.financial, known = index && typeof index.triggered === "boolean";
    const totalCost = f ? f.totalCost + premium : null;
    const netProfit = f && known ? f.netProfit - premium + index.payoutAmount : null;
    const roi = finite(netProfit) && totalCost > 0 ? netProfit / totalCost : null;
    return { totalCost, netProfit, roi, complete: row.complete && !!known && finite(roi) };
  }
  // Screen one county's rows, uninsured or insured. The minimum is over evaluated years only; across all
  // years it is unknown unless coverage is complete.
  function summarize(rows, mode) {
    const obs = rows.map((r) => {
      const ins = mode === "insured" ? r.insured || {} : null;
      // Affirmative evidence for the screen: matured only when evaluateYear recorded a reached maturity.
      const matured = !!(r.maturity && r.maturity.complete === true && finite(r.maturity.days));
      return { year: r.year, netRoi: ins ? ins.roi : r.financial && r.financial.roi,
        profit: ins ? ins.netProfit : r.financial && r.financial.netProfit,
        complete: ins ? ins.complete === true : r.complete === true, matured: matured };
    });
    const s = screen(obs, RULE.minimumRoi, RULE.requiredYearShare);
    const valid = obs.filter((r) => r.complete && finite(r.profit));
    const min = valid.length ? Math.min.apply(null, valid.map((r) => r.profit)) : null;
    return Object.assign({}, s, { minimumEvaluatedNetProfit: min,
      minimumProfitYears: valid.filter((r) => r.profit === min).map((r) => r.year),
      minimumAcrossAllYears: s.coverageComplete ? min : null });
  }
  const indexDaily = (year) => year.daily.map((d) => (d ? { precipMm: d.rainMm, soilMoisture: d.soilMoisture } : {}));

  return { gdd, maturity, screen, seasonal, evaluateIndex, basisRisk, RULE, DEFAULTS, PRESETS, REASON_TEXT,
    context, evaluateYear, insure, summarize, indexDaily };
});
