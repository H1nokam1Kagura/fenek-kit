/* Fenek Kit: the "Maize comparison" tab. Presentation only: the arithmetic is in
 * js/maize-model.js and the synthetic seasons in data/maize-synthetic.js. Nothing here calls a model, runs the
 * engine or contacts the network. Text goes in with textContent only.
 */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const M = window.FenekMaize, DATA = window.FENEK_MAIZE;
  
  function el(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function add(parent) { for (let i = 1; i < arguments.length; i++) parent.appendChild(arguments[i]); return parent; }
  function showError(id, text) { const e = $(id); e.hidden = !text; e.textContent = text || ""; }

  if (!M || !DATA || !Array.isArray(DATA.counties) || !DATA.counties.length || !Array.isArray(DATA.varieties) || !DATA.varieties.length) {
    showError("mz-error", "The maize example's data or arithmetic did not load, so nothing is calculated. The other tabs still work.");
    return;
  }

  const finite = (v) => typeof v === "number" && Number.isFinite(v);
  const num = (v, digits) => finite(v) ? v.toLocaleString("en-KE", { maximumFractionDigits: digits || 0, minimumFractionDigits: digits || 0 }) : "—";
  const pct = (v) => finite(v) ? num(v * 100, 1) + "%" : "—";
  const counties = DATA.counties, varieties = DATA.varieties;
  const edits = new Map();
  let selected = counties[0].id, timer = null;

  // Inputs as shown (percentages and 1-based season days); the model takes fractions and zero-based indexes.
  const FIN = [["pricePerTonne", "mz-price"], ["otherCostHa", "mz-other"], ["shortSeed", "mz-short-seed"], ["longSeed", "mz-long-seed"], ["loanFraction", "mz-loan"], ["annualRate", "mz-rate"]];
  const D = M.DEFAULTS;
  const FIN_DEFAULTS = { "mz-price": D.pricePerTonne, "mz-other": D.otherCostHa, "mz-short-seed": D.shortSeed, "mz-long-seed": D.longSeed, "mz-loan": D.loanFraction * 100, "mz-rate": D.annualRate * 100 };
  function presetFields(kind) {
    const p = M.PRESETS[kind];
    return { "mz-ins-start": p.window.startIndex + 1, "mz-ins-end": p.window.endIndex + 1, "mz-ins-rain": p.rainThresholdMm,
      "mz-ins-soil": p.soilThreshold, "mz-ins-days": p.requiredConsecutiveDays, "mz-ins-premium": p.premium, "mz-ins-payout": p.payout };
  }
  function setFields(values) { Object.keys(values).forEach((id) => { $(id).value = String(values[id]); }); }
  const readNumber = (id) => { const t = String($(id).value).trim(); return t === "" ? NaN : Number(t); };

  function assumptions() {
    const out = {};
    for (const [key, id] of FIN) {
      const v = readNumber(id);
      if (!finite(v) || v < 0 || (key === "loanFraction" && v > 100))
        throw new Error("Enter non-negative numbers for every assumption; the borrowed share must be between 0% and 100%. A blank is unresolved, not zero.");
      out[key] = v;
    }
    out.loanFraction /= 100; out.annualRate /= 100;
    return out;
  }
  function contract(days) {
    const kind = $("mz-ins-kind").value;
    if (!M.PRESETS[kind]) throw new Error("Pick drought or excess wetness.");
    const v = {}; ["start", "end", "rain", "soil", "days", "premium", "payout"].forEach((k) => { v[k] = readNumber("mz-ins-" + k); });
    if (Object.keys(v).some((k) => !finite(v[k]) || v[k] < 0)) throw new Error("Enter a non-negative number in every insurance field; a blank is unresolved, not zero.");
    if (!Number.isInteger(v.start) || !Number.isInteger(v.end) || v.start < 1 || v.end > days || v.start > v.end)
      throw new Error("The window must be whole season days from 1 to " + days + ", with the start no later than the end.");
    if (!Number.isInteger(v.days) || v.days < 1 || v.days > v.end - v.start + 1)
      throw new Error("Consecutive soil days must be a whole number from 1 to the window's length.");
    if (v.soil > 1) throw new Error("Soil moisture is a volumetric fraction in m³/m³, from 0 to 1.");
    return { kind, window: { startIndex: v.start - 1, endIndex: v.end - 1 }, rainThresholdMm: v.rain, soilThreshold: v.soil,
      requiredConsecutiveDays: v.days, premium: v.premium, payout: v.payout, shown: v };
  }

  const keyFor = (county, year, variety) => county.id + "|" + year.year + "|" + variety.id;
  function evaluate(county, year, variety, inputs) {
    const k = keyFor(county, year, variety);
    return M.evaluateYear(year, variety, inputs, edits.has(k) ? edits.get(k) : undefined);
  }

  const shortName = (v) => v.name.replace(/^Illustrative /, "");
  const ofTotal = (n, s) => n + "/" + s.totalYears;
  // The pass rule in words, derived from the model's own rule (M.RULE) and the number of listed seasons.
  // qualifies = every season evaluable AND passing / evaluable >= requiredYearShare, so with every season
  // evaluable the least passing count is ceil(requiredYearShare × seasons).
  const needed = (total) => Math.ceil(M.RULE.requiredYearShare * total - 1e-9);
  function ruleText(total) {
    return "Pass requires all " + total + " seasons to be evaluable and at least " + needed(total) + " to return " + num(M.RULE.minimumRoi * 100) +
      "% or more on total seasonal cost (ROI).";
  }
  const RULE_NOTE = "Any season that cannot be evaluated blocks a pass, even when enough others meet the target. A season below the target is not necessarily a loss. " +
    "Return on total seasonal cost (ROI): a 25% return means KES 25 profit for every KES 100 of seasonal cost.";
  function statusLabel(s) {
    return !s.coverageComplete ? "Cannot decide: " + s.missingYears + " of " + s.totalYears + " seasons cannot be evaluated"
      : s.qualifies ? "Meets the return target" : "Below the return target";
  }
  function statusClass(s) { return !s.coverageComplete ? "unknown" : s.qualifies ? "pass" : "fail"; }

  function block(title, s) {
    const b = el("div", null, "mz-block");
    b.appendChild(el("p", title, "mz-block-h"));
    b.appendChild(el("p", statusLabel(s), "mz-status-line " + statusClass(s)));
    const dl = el("dl", null, "mz-counts");
    [["Meet return target", s.passingYears, "mz-big"], ["Below return target", s.validYears - s.passingYears, null], ["Cannot evaluate", s.missingYears, null]].forEach(([k, n, cls]) => {
      const d = el("div"); d.appendChild(el("dt", k)); d.appendChild(el("dd", ofTotal(n, s), cls)); dl.appendChild(d);
    });
    b.appendChild(dl);
    b.appendChild(el("p", s.minimumEvaluatedNetProfit === null ? "Worst season: none evaluated."
      : "Worst evaluated season: KES " + num(s.minimumEvaluatedNetProfit) + "/ha net profit (" + s.minimumProfitYears.join(", ") + ")" + (s.coverageComplete ? "." : "; seasons that cannot be evaluated could be worse."), "help"));
    return b;
  }
  function cardHead(variety) {
    const head = el("div", null, "mz-summary-head");
    head.appendChild(el("h3", shortName(variety).replace(/^./, (c) => c.toUpperCase())));
    head.appendChild(el("span", "matures at " + num(variety.requiredGdd) + " °C·days of accumulated heat (growing degree days, GDD)", "help"));
    return head;
  }
  // Maize comparison tab: one card per duration, without cover.
  function renderSummary(variety, rows) {
    const card = el("article", null, "mz-summary " + variety.id);
    card.appendChild(cardHead(variety));
    card.appendChild(block("Without cover", M.summarize(rows, "uninsured")));
    return card;
  }
  // Index cover tab: the same duration without and with cover, side by side.
  function renderCoverSummary(variety, rows, ok) {
    const card = el("article", null, "mz-summary " + variety.id);
    card.appendChild(add(el("div", null, "mz-summary-head"), el("h3", shortName(variety).replace(/^./, (c) => c.toUpperCase()))));
    const pair = el("div", null, "mz-pair");
    pair.appendChild(block("Without cover", M.summarize(rows, "uninsured")));
    pair.appendChild(ok ? block("With cover", M.summarize(rows, "insured"))
      : add(el("div", null, "mz-block"), el("p", "With cover", "mz-block-h"), el("p", "Not calculated: the cover terms need correction.", "mz-status-line unknown")));
    card.appendChild(pair);
    return card;
  }

  function daysText(row) {
    if (row.maturity && row.maturity.complete === true && finite(row.maturity.days)) return row.maturity.days + " days";
    if (row.reasonCode === "not_reached_in_window") return "Not reached in " + row.maturity.totalDays + " days";
    if (row.reasonCode === "incomplete_temperature_data" || row.reasonCode === "incomplete_season_window") return "Missing temperature data";
    return "—";
  }
  function pill(status) { return el("span", status === "pass" ? "Meets target" : status === "fail" ? "Below target" : "Cannot evaluate", "mz-pill " + status); }
  function renderRow(county, year, row, last) {
    const tr = el("tr", null, last ? "mz-year-end" : "");
    const first = el("th", String(row.year)); first.setAttribute("scope", "row"); first.appendChild(el("span", shortName(row.variety), "mz-variety")); tr.appendChild(first);
    const yc = el("td"), input = document.createElement("input");
    input.type = "number"; input.className = "mz-yield"; input.setAttribute("min", "0"); input.setAttribute("step", "0.1");
    input.value = finite(row.yield) ? String(row.yield) : ""; input.placeholder = "missing";
    input.setAttribute("aria-label", county.name + " " + row.year + " " + shortName(row.variety) + ": supplied yield, tonnes per hectare");
    input.setAttribute("data-key", keyFor(county, year, row.variety));
    input.addEventListener("change", () => {
      const t = String(input.value).trim(), v = t === "" ? null : Number(t);
      edits.set(keyFor(county, year, row.variety), v);
      render();
    });
    yc.appendChild(input); tr.appendChild(yc);
    tr.appendChild(el("td", daysText(row)));
    const f = row.financial;
    tr.appendChild(el("td", pct(f && f.roi), f && f.roi < 0 ? "mz-neg" : null));
    const st = el("td"); st.appendChild(pill(row.status)); if (row.status === "unknown") st.appendChild(el("span", row.reason, "mz-reason"));
    tr.appendChild(st);
    return tr;
  }
  function renderCoverRow(year, row, idx) {
    const tr = el("tr", null, row.variety.id === varieties[varieties.length - 1].id ? "mz-year-end" : "");
    const th = el("th", String(year.year)); th.setAttribute("scope", "row"); th.appendChild(el("span", shortName(row.variety), "mz-variety")); tr.appendChild(th);
    const f = row.financial;
    add(tr, el("td", typeof idx.triggered === "boolean" ? (idx.triggered ? "Paid " + num(idx.payoutAmount) : "Not paid") : "Index incomplete"),
      el("td", finite(f && f.roi) ? pct(f.roi) : "Cannot evaluate", f && f.roi < 0 ? "mz-neg" : null),
      el("td", finite(row.insured.roi) ? pct(row.insured.roi) : "Cannot evaluate", row.insured.roi < 0 ? "mz-neg" : null));
    return tr;
  }

  // The index cover tab: one evaluated index per season (shared by both durations).
  function coverIndex(county) {
    const c = contract(county.years[0].daily.length);
    const dir = c.kind === "drought" ? "at or below " : "at or above ";
    $("mz-ins-rule").textContent = "Pays KES " + num(c.payout) + "/ha only if BOTH: window rainfall " + dir + num(c.shown.rain, 1) + " mm AND soil moisture " + dir + c.shown.soil +
      " m³/m³ for at least " + c.shown.days + " consecutive days, within season days " + c.shown.start + " to " + c.shown.end +
      ". The premium of KES " + num(c.premium) + "/ha is paid upfront from cash." + (c.kind === "excessWetness" ? " Excess wetness is a proxy: it is not proof of a flood or of crop damage." : "");
    const byYear = new Map();
    county.years.forEach((year) => byYear.set(year.year, M.evaluateIndex({ kind: c.kind, daily: M.indexDaily(year), window: c.window, rainThresholdMm: c.rainThresholdMm,
      soilThreshold: c.soilThreshold, requiredConsecutiveDays: c.requiredConsecutiveDays, premium: c.premium, payout: c.payout })));
    return { c, byYear };
  }

  // render() rebuilds the cards and the table. Keyboard focus on a yield input is kept by a stable identifier
  // (county|year|variety) and restored on the rebuilt control.
  function focusedControl() {
    const a = document.activeElement;
    if (!a || !a.getAttribute) return null;
    if (a.getAttribute("data-key") && a.classList && a.classList.contains("mz-yield")) return { cls: "mz-yield", attr: "data-key", value: a.getAttribute("data-key") };
    return null;
  }
  function restoreFocus(f) {
    if (!f) return;
    const target = Array.from(document.querySelectorAll("." + f.cls)).find((n) => n.getAttribute(f.attr) === f.value);
    if (target && target.focus) target.focus();
  }

  function render() {
    const keep = focusedControl();
    try { renderAll(); } finally { restoreFocus(keep); }
  }
  function renderAll() {
    clearTimeout(timer);
    const county = counties.find((c) => c.id === selected) || counties[0];
    selected = county.id;
    $("mz-county").value = selected; $("cv-county").value = selected;
    let inputs = null;
    try { inputs = assumptions(); showError("mz-input-error", ""); } catch (err) { showError("mz-input-error", err.message); }
    // Maize comparison tab.
    $("mz-season-count").textContent = String(county.years.length);
    $("mz-rule").textContent = ruleText(county.years.length);
    $("mz-rule-note").textContent = RULE_NOTE;
    const body = $("mz-years"); clear(body);
    const by = new Map(varieties.map((v) => [v.id, []]));
    county.years.forEach((year) => varieties.forEach((v, i) => {
      const row = evaluate(county, year, v, inputs);
      by.get(v.id).push(row);
      body.appendChild(renderRow(county, year, row, i === varieties.length - 1));
    }));
    const sums = $("mz-summaries"); clear(sums);
    varieties.forEach((v) => sums.appendChild(renderSummary(v, by.get(v.id))));
    $("mz-row-count").textContent = county.years.length + " seasons × " + varieties.length + " durations";
    $("mz-status").textContent = "Showing every supplied season for the scenario labelled " + county.name + ", calculated in this page. Nothing is sent anywhere.";
    renderCover(county, inputs);
  }
  function renderCover(county, inputs) {
    const body = $("mz-ins-years"), sums = $("cv-summaries");
    clear(body); clear(sums); showError("mz-ins-error", ""); $("mz-ins-count").textContent = "";
    let cover = null;
    try { cover = coverIndex(county); } catch (err) { $("mz-ins-rule").textContent = ""; showError("mz-ins-error", err.message); }
    const by = new Map(varieties.map((v) => [v.id, []]));
    county.years.forEach((year) => varieties.forEach((v) => {
      const row = evaluate(county, year, v, inputs);
      if (cover) {
        const idx = cover.byYear.get(year.year);
        row.insured = M.insure(row, idx, cover.c.premium);
        body.appendChild(renderCoverRow(year, row, idx));
      }
      by.get(v.id).push(row);
    }));
    if (cover) {
      const idx = Array.from(cover.byYear.values());
      const paid = idx.filter((x) => x.triggered === true).length, unknownIndex = idx.filter((x) => typeof x.triggered !== "boolean").length;
      $("mz-ins-count").textContent = "The index paid in " + paid + " of " + county.years.length + " invented seasons" + (unknownIndex ? " (" + unknownIndex + " with an incomplete index, which cannot be evaluated)" : "") +
        ". That is a count in this synthetic sample, not a probability.";
    }
    varieties.forEach((v) => sums.appendChild(renderCoverSummary(v, by.get(v.id), !!cover)));
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(render, 180); };

  // ---- controls
  counties.forEach((c) => ["mz-county", "cv-county"].forEach((id) => { const o = el("option", c.name); o.value = c.id; $(id).appendChild(o); }));
  varieties.forEach((v) => { const l = $("mz-" + v.id + "-seed-label"); if (l) l.textContent = shortName(v).replace(/^./, (c) => c.toUpperCase()) + ", seed"; });
  ["mz-county", "cv-county"].forEach((id) => $(id).addEventListener("change", () => { if (counties.some((c) => c.id === $(id).value)) selected = $(id).value; render(); }));
  ["mz-assumptions", "mz-ins-form"].forEach((id) => {
    $(id).addEventListener("submit", (e) => e.preventDefault());
    $(id).addEventListener("input", later);
    $(id).addEventListener("change", (e) => { if (e.target && e.target.id !== "mz-ins-kind") render(); });
  });
  $("mz-ins-kind").addEventListener("change", () => { setFields(presetFields($("mz-ins-kind").value === "excessWetness" ? "excessWetness" : "drought")); render(); });
  $("mz-reset").addEventListener("click", () => { setFields(FIN_DEFAULTS); edits.clear(); render(); });
  $("cv-reset").addEventListener("click", () => { $("mz-ins-kind").value = "drought"; setFields(presetFields("drought")); render(); });
  setFields(FIN_DEFAULTS); setFields(presetFields("drought"));
  render();
})();
