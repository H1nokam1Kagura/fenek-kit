#!/usr/bin/env node
/* Fenek Kit: the maize example's scenario matrix, from the command line. Plain Node, no dependencies, no
 * network, no files written: it prints to standard output. It uses the same data and arithmetic as the tab.
 *
 *   node tools/maize-scenarios.js                 # the 12-case matrix as CSV, one row per case and county
 *   node tools/maize-scenarios.js --json          # the full result: assumptions, county screens, every year row
 *   node tools/maize-scenarios.js --analysis insurance --hazard flood --duration long --counties trans-nzoia,nakuru
 *   node tools/maize-scenarios.js --help
 *
 * Everything is synthetic. "flood" is an excess-wetness index proxy, not evidence of flooding or crop damage.
 */
"use strict";
const path = require("path");
const DATA = require(path.join(__dirname, "..", "data", "maize-synthetic.js"));
const M = require(path.join(__dirname, "..", "js", "maize-model.js"));
const finite = Number.isFinite;
const HAZARD = { drought: "drought", flood: "excessWetness" };

const HELP = [
  "Synthetic maize scenario matrix (illustrative; not a hindcast, forecast or advice)",
  "node tools/maize-scenarios.js [--matrix] [--json] [--analysis roi|insurance|all] [--hazard drought|flood|all]",
  "                              [--duration short|long|all] [--counties trans-nzoia,nakuru,machakos|all]",
  "Default: 12 cases = 4 ROI + 8 insurance, over Trans Nzoia alone and all three counties.",
  "flood is an excess-wetness index proxy. Output goes to standard output only.",
].join("\n");

function parse(args) {
  const o = { analysis: "all", hazard: "all", duration: "all", counties: null, json: false, help: false };
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--help") { o.help = true; continue; }
    if (flag === "--json") { o.json = true; continue; }
    if (flag === "--matrix") continue;
    const key = flag.slice(2);
    if (!flag.startsWith("--") || !["analysis", "hazard", "duration", "counties"].includes(key) || !args[i + 1] || args[i + 1].startsWith("--"))
      throw new Error("Unknown option or missing value: " + flag);
    o[key] = args[++i];
  }
  const allowed = { analysis: ["roi", "insurance", "all"], hazard: ["drought", "flood", "all"], duration: ["short", "long", "all"] };
  for (const k of Object.keys(allowed)) if (!allowed[k].includes(o[k])) throw new Error("Invalid --" + k + ": " + o[k]);
  if (o.analysis === "roi" && o.hazard !== "all") throw new Error("--hazard applies only to insurance");
  return o;
}

function run(o) {
  const opts = Object.assign({ analysis: "all", hazard: "all", duration: "all", counties: null }, o || {});
  const ids = DATA.counties.map((c) => c.id);
  const selected = opts.counties === null ? null : opts.counties === "all" ? ids : opts.counties.split(",");
  if (selected && (!selected.length || new Set(selected).size !== selected.length || selected.some((id) => !ids.includes(id))))
    throw new Error("Use unique county ids: " + ids.join(","));
  const scopes = selected ? [{ id: selected.length === 1 ? "single" : "multi", ids: selected }] : [{ id: "single", ids: ["trans-nzoia"] }, { id: "multi", ids }];
  const cases = [];
  for (const analysis of opts.analysis === "all" ? ["roi", "insurance"] : [opts.analysis])
    for (const hazard of analysis === "roi" ? [null] : opts.hazard === "all" ? ["drought", "flood"] : [opts.hazard])
      for (const duration of opts.duration === "all" ? ["short", "long"] : [opts.duration])
        for (const scope of scopes) {
          const preset = hazard ? M.PRESETS[HAZARD[hazard]] : null;
          const item = { id: [analysis, hazard, duration, scope.id].filter(Boolean).join("-"), analysis, hazard, duration,
            scope: scope.id, counties: scope.ids, synthetic: true,
            hazardInterpretation: hazard === "flood" ? "Excess-wetness index proxy; not flood or damage proof" : hazard,
            insurancePreset: preset, countyReports: [], yearRows: [] };
          const variety = DATA.varieties.find((v) => v.id === duration);
          for (const county of DATA.counties.filter((c) => scope.ids.includes(c.id))) {
            const rows = county.years.map((year) => {
              const r = M.evaluateYear(year, variety, M.DEFAULTS);
              const row = { county: county.id, year: r.year, duration, yieldTonnesHa: r.yield, maturity: r.maturity,
                financial: r.financial, complete: r.complete, reason: r.complete ? null : r.reasonCode };
              if (preset) {
                try { row.insurance = M.evaluateIndex(Object.assign({}, preset, { daily: M.indexDaily(year) })); }
                catch (e) { row.insurance = { status: "incomplete", triggered: null, payoutAmount: null, error: e.message }; }
                row.insured = M.insure(r, row.insurance, preset.premium);
              }
              return row;
            });
            item.yearRows.push.apply(item.yearRows, rows);
            item.countyReports.push({ county: county.id, uninsured: M.summarize(rows, "uninsured"),
              insured: preset ? M.summarize(rows, "insured") : null,
              payoutCount: preset ? rows.filter((r) => r.insurance.triggered === true).length : null,
              payoutUnknownCount: preset ? rows.filter((r) => typeof r.insurance.triggered !== "boolean").length : null });
          }
          cases.push(item);
        }
  return { schema: "maize-scenario-matrix/1", synthetic: true, label: DATA.label,
    limitations: [DATA.weatherBasis, DATA.yieldBasis,
      "Flood means excess-wetness proxy, not flood or damage evidence. No calibrated risk probabilities or recommendations.",
      "Each county is screened separately; no county pooling or acreage weighting.",
      "Repeated source years across scenarios are not independent observations."],
    assumptions: M.DEFAULTS, screenRule: M.RULE, caseCount: cases.length,
    yearRowCount: cases.reduce((n, c) => n + c.yearRows.length, 0), cases };
}

function csv(result) {
  const columns = ["case", "analysis", "hazard", "duration", "scope", "county", "totalYears", "validYears", "passingYears", "unresolvedYears",
    "uninsuredQualifies", "insuredValidYears", "insuredPassingYears", "insuredQualifies", "minimumUninsuredProfit", "minimumInsuredProfit",
    "payoutCount", "payoutUnknownCount", "synthetic", "floodIsProxy"];
  const rows = [];
  for (const c of result.cases) for (const r of c.countyReports) {
    const u = r.uninsured, i = r.insured;
    rows.push([c.id, c.analysis, c.hazard, c.duration, c.scope, r.county, u.totalYears, u.validYears, u.passingYears, u.missingYears,
      u.coverageComplete ? u.qualifies : "unresolved", i && i.validYears, i && i.passingYears, i ? (i.coverageComplete ? i.qualifies : "unresolved") : null,
      u.minimumEvaluatedNetProfit, i && i.minimumEvaluatedNetProfit, r.payoutCount, r.payoutUnknownCount, true, c.hazard === "flood"]);
  }
  return [columns].concat(rows).map((row) => row.map((v) => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"').join(",")).join("\n") + "\n";
}

function main(args) {
  const o = parse(args);
  if (o.help) { process.stdout.write(HELP + "\n"); return; }
  const result = run(o);
  process.stdout.write(o.json ? JSON.stringify(result, null, 2) + "\n" : csv(result));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); } catch (e) { process.stderr.write(e.message + "\n"); process.exitCode = 1; }
}
module.exports = { parse, run, csv, HELP };
