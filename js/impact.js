// Toy economic impact tab: draws the recipe and its inputs, validates the plan, runs it in the browser and shows the
// results and the receipt. Text only, never HTML.
(function () {
  "use strict";
  const I = window.FenekImpact, E = window.FenekEngine;
  const $ = (id) => document.getElementById(id);
  if (!I || !$("tab-impact")) return;
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
  const num = (x, d) => Number(x).toLocaleString("en-GB", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });

  $("im-title").textContent = "The recipe: " + I.RECIPE.title;
  $("im-label").textContent = I.LABEL;
  const steps = $("im-steps"); clear(steps);
  I.RECIPE.steps.forEach((s) => {
    const li = el("li");
    li.appendChild(el("span", s.pack, "kb pack-" + s.pack.toLowerCase()));
    li.appendChild(el("span", " " + s.tool + ": " + s.does));
    steps.appendChild(li);
  });
  const F = I.FIXED;
  $("im-fixed").textContent = "Fixed inputs: maize output " + num(F.base_output_t.value) + " tonnes a year (" + F.base_output_t.source + "); " +
    "price " + num(F.price_ksh_per_t.value) + " KSh per tonne (" + F.price_ksh_per_t.source + "); no change in input cost and certain success (assumptions); " +
    F.ksh_per_usd.value + " KSh per USD (" + F.ksh_per_usd.source + "). Values mix years (2017 output and exchange rate, 2019 SAM) and are not price-adjusted.";
  $("im-sam").textContent = I.SAM.title + ". " + I.SAM.licence + " The tab then splits a crop account out of activities (" +
    Math.round(I.SAM.crop_share_of_gdp * 1000) / 10 + "% of GDP, same spending pattern as all activities): a derived approximation, not the SAM's own crop data.";

  // One labelled field per edit, with its range and source.
  const form = $("im-edits"); clear(form);
  const fields = {};
  Object.keys(I.RECIPE.edits).forEach((k) => {
    const e = I.RECIPE.edits[k];
    const lab = el("label");
    lab.appendChild(el("span", e.label + " "));
    lab.appendChild(el("span", (e.choices ? "choices: " + e.choices.join(" or ") : "range " + e.min + " to " + e.max) + "; default from: " + e.source, "help"));
    let input;
    if (e.choices) {
      input = el("select");
      e.choices.forEach((c) => { const o = el("option", c === "dream" ? "DREAM (default)" : "unit-cost view (option)"); o.setAttribute("value", c); input.appendChild(o); });
    } else {
      input = el("input");
      input.setAttribute("type", "text"); input.setAttribute("inputmode", "decimal"); input.setAttribute("size", "6");
    }
    input.setAttribute("id", "im-e-" + k);
    lab.appendChild(input);
    form.appendChild(lab);
    fields[k] = input;
  });
  function reset() { Object.keys(fields).forEach((k) => { fields[k].value = String(I.RECIPE.edits[k].default); }); }
  function readEdits() {
    const out = {};
    Object.keys(fields).forEach((k) => {
      const raw = String(fields[k].value).trim();
      out[k] = I.RECIPE.edits[k].choices ? raw : (raw === "" ? NaN : Number(raw));
    });
    return out;
  }

  function table(caption, head, rows, wrapLabel) {
    const tb = el("table", null, "mz-table im-table");
    tb.appendChild(el("caption", caption));
    const thead = el("thead"), hr = el("tr");
    head.forEach((h) => { const th = el("th", h); th.setAttribute("scope", "col"); hr.appendChild(th); });
    thead.appendChild(hr); tb.appendChild(thead);
    const body = el("tbody");
    rows.forEach((r) => {
      const tr = el("tr");
      r.forEach((v, i) => { if (i === 0) { const th = el("th", String(v)); th.setAttribute("scope", "row"); tr.appendChild(th); } else tr.appendChild(el("td", String(v))); });
      body.appendChild(tr);
    });
    tb.appendChild(body);
    const wrap = el("div", null, "table-wrap"); wrap.setAttribute("tabindex", "0"); wrap.setAttribute("aria-label", wrapLabel);
    wrap.appendChild(tb);
    return wrap;
  }

  function show() {
    const res = I.run(readEdits(), E && E.sha256);
    const out = $("im-out"); clear(out);
    const plan = el("p", null, res.ran ? "p-ok" : "p-bad");
    plan.textContent = res.ran ? "✓ Software checks passed. Plan validated: the recipe's four steps with exactly their arguments, every input inside its demo range and the combination inside the demo's limits. This is not a check of economic plausibility or accuracy."
      : "✗ Plan refused. The impact calculation was not run.";
    out.appendChild(plan);
    if (!res.ran) {
      const r = res.request;
      out.appendChild(el("h3", "Drafted request (" + r.status + ")"));
      const dl = el("dl", null, "facts");
      [["Recipe", r.recipe], ["Asks", r.asks], ["Because", r.because.join("; ")], ["Next", r.next]].forEach(([k, val]) => {
        dl.appendChild(el("dt", k)); dl.appendChild(el("dd", val));
      });
      out.appendChild(dl);
      return;
    }
    const rc = res.receipt, rs = rc.result;
    out.appendChild(el("h3", "Stages 1 to 3: adoption, supply shift and who gains, by year"));
    const kText = rs.k_convention === "unit-cost"
      ? "If every hectare adopted, K would be " + rs.k_max + ": unit cost falls " + rs.unit_cost_fall_pct + "% (the unit-cost view, the option), and the supply curve shifts down by that share of the price."
      : "If every hectare adopted, K would be " + rs.k_max + ": the supply curve shifts down by " + Math.round(rs.k_max * 100) + "% of the price (the DREAM convention). " +
        "This is not the fall in unit cost, which for the same yield gain is " + rs.unit_cost_fall_pct + "% (the unit-cost view).";
    out.appendChild(el("p", kText + " Adoption stops at the ceiling, so K peaks at " + rs.k_peak + ". Gains in KSh bn a year; year 0 is the launch year.", "help"));
    // The price and output change, with its numbers, kept next to the results it qualifies.
    const an = (s) => (/^(8|11|18)/.test(s) && !/^1[1-8]\d/.test(s) ? "an " : "a ") + s; // "an 18.2%", "an 8%", "a 1.5%"
    const pf = num(rs.price_fall_pct_final_year, 1), or = num(rs.output_rise_pct_final_year, 1);
    const shift = "by the final year (year " + rs.economy_year + ") K is " + rs.final_k + ", which implies " + an(pf) +
      "% fall in the maize price and " + an(or) + "% rise in output.";
    const caution = (text) => { const p = el("p", text, rs.large_shift ? "p-bad" : "help"); p.setAttribute("role", "note"); return p; };
    out.appendChild(caution(rs.large_shift
      ? "Caution: " + shift + " These are large changes; the linear supply and demand curves are being stretched well beyond where they are reliable, so treat every figure below as rough."
      : "At these inputs, " + shift));
    out.appendChild(table("Adoption, supply shift and yearly gains (KSh bn)", ["Year", "Adoption, % of maize area", "K", "Producers", "Consumers", "Total"],
      rs.by_year.map((x) => [x.year, num(x.adoption_pct, 1), x.K.toFixed(3), num(x.producer, 2), num(x.consumer, 2), num(x.total, 2)]), "Gains by year"));
    out.appendChild(el("h3", "Present value of gross gains (no costs deducted)"));
    out.appendChild(table("Teaching scenario only, not a forecast or programme valuation: discounted producer and consumer gains at " + rc.inputs.edits.discount_rate_pct +
      "% over " + rc.inputs.edits.years + " years, before any research or rollout costs. Not a net present value.",
      ["", "KSh bn", "USD million"],
      [["Producers", num(rs.npv.producer, 1), num(rs.npv.producer_usd_million)],
        ["Consumers", num(rs.npv.consumer, 1), num(rs.npv.consumer * 1e3 / F.ksh_per_usd.value)],
        ["Total", num(rs.npv.total, 1), num(rs.npv.total_usd_million)]], "Present value of gains (no costs deducted)"));
    out.appendChild(caution((rs.large_shift ? "Caution: rough. " : "") + "These gross gains rest on " + an(pf) + "% price fall and " + an(or) + "% output rise by year " + rs.economy_year + ", and no research or rollout costs are deducted."));
    out.appendChild(el("h3", "4. The wider economy, year " + rs.economy_year));
    out.appendChild(el("p", "Per 1 KSh paid to households, the SAM gives " + rs.multipliers_per_ksh_into_households.gdp + " KSh of GDP (factor income induced by the spending), " +
      rs.multipliers_per_ksh_into_households.household_income + " KSh of household income (the 1 KSh included) and " +
      rs.multipliers_per_ksh_into_households.activity_output + " KSh of activity output. Extra maize output in year " + rs.economy_year + ": " +
      num(rs.extra_output_tonnes) + " tonnes.", "help"));
    out.appendChild(table("Change in year " + rs.economy_year + ", KSh bn: two alternative views, not to be added. " + I.TRADE_NOTE,
      ["", "Unconstrained: producer gain paid to households", "Supply-constrained: extra crop output"],
      [["Injection", num(rs.unconstrained.injection, 2), num(rs.constrained.injection, 2)],
        ["GDP (factor income; unconstrained: induced only, excluding the producer gain itself)", num(rs.unconstrained.gdp, 2), num(rs.constrained.gdp, 2)],
        ["Household income", num(rs.unconstrained.household_income, 2), num(rs.constrained.household_income, 2)],
        ["Activity output", num(rs.unconstrained.activity_output, 2), num(rs.constrained.activity_output, 2)],
        ["Crop output left for export or stock", "not applicable", num(rs.constrained.crop_surplus_for_export_or_stock, 2)]], "Economy-wide effects"));
    out.appendChild(el("h3", "Receipt"));
    const dl = el("dl", null, "facts receipt");
    const ed = rc.inputs.edits;
    [["Recipe", rc.recipe], ["Plan validated", rc.plan_validated ? "yes, before it ran" : "no"],
      ["Inputs", Object.keys(ed).map((k) => k + " " + ed[k]).join(", ") + "; fixed: " + Object.keys(rc.inputs.fixed).map((k) => k + " " + rc.inputs.fixed[k]).join(", ") +
        "; SAM " + rc.inputs.sam + ", sha256 " + rc.inputs.sam_sha256],
      ["Method", rc.method], ["Assumptions", rc.assumptions], ["Data licence", rc.licence], ["Label", rc.label]].forEach(([k, val]) => {
      dl.appendChild(el("dt", k)); dl.appendChild(el("dd", val));
    });
    out.appendChild(dl);
  }
  $("im-run").addEventListener("click", show);
  $("im-reset").addEventListener("click", () => { reset(); show(); });
  form.addEventListener("keydown", (e) => { if (e.key === "Enter") { show(); e.preventDefault(); } });
  reset();
  show();
})();
