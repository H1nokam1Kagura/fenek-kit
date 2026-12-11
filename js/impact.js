// Impact recipe tab: draws the recipe, validates the plan, runs it in the browser and shows the receipt.
(function () {
  "use strict";
  const I = window.FenekImpact, E = window.FenekEngine;
  const $ = (id) => document.getElementById(id);
  if (!I || !$("tab-impact")) return;
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };

  // The Weather step: the toy season's onset day, from the fault simulator's onset rule and default threshold (reference only).
  const onset = E.onsetCalc(E.RAIN["Toy District A"], 20);

  const edit = I.RECIPE.edits.maize_change_pct;
  $("im-title").textContent = "The recipe: " + I.RECIPE.title;
  $("im-label").textContent = I.LABEL;
  $("im-edit-label").textContent = edit.label;
  $("im-edit-range").textContent = "The demo's allowed range: " + edit.min + " to " + edit.max + " (an illustration, not a validated yield range). Try a value outside it.";
  $("im-edit").value = String(edit.default);
  const steps = $("im-steps"); clear(steps);
  I.RECIPE.steps.forEach((s) => {
    const li = el("li");
    li.appendChild(el("span", s.pack, "kb pack-" + s.pack.toLowerCase()));
    li.appendChild(el("span", " " + s.tool + ": " + s.does));
    steps.appendChild(li);
  });
  $("im-assumption").textContent = I.RECIPE.assumption;
  $("im-sam").textContent = I.SAM.title + ". " + I.SAM.licence;

  function show() {
    const v = Number($("im-edit").value);
    const res = I.run({ maize_change_pct: v }, onset.onset_day, E.sha256);
    const out = $("im-out"); clear(out);
    const plan = el("p", null, res.ran ? "p-ok" : "p-bad");
    plan.textContent = res.ran ? "✓ Plan validated: the recipe's three steps with exactly their arguments, and the edit a number inside its range. Impact multiplier calculated after edit validation."
      : "✗ Plan refused. The impact calculation was not run; the precomputed toy onset is unchanged.";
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
    out.appendChild(el("h3", "Result (" + rs.units + ")"));
    const tb = el("table", null, "compare");
    const cap = el("caption", "Change after feedback from an assumed injection of " + rs.injection + " into the maize account (base maize output " + rs.base_maize_output +
      " × your " + rc.inputs.maize_change_pct + "% ÷ 100). No planting-to-yield effect is estimated."); tb.appendChild(cap);
    const head = el("tr"); ["", "Change"].forEach((h) => { const th = el("th", h); th.scope = "col"; head.appendChild(th); }); tb.appendChild(head);
    const row = (k, val, strong) => { const tr = el("tr"); const th = el("th", k); th.scope = "row"; tr.appendChild(th); tr.appendChild(el("td", String(val), strong ? "p-strong" : null)); tb.appendChild(tr); };
    rs.output_by_activity.forEach((x) => row("Output: " + x.activity, x.change));
    row("Total output", rs.total_output_change, true);
    rs.household_income_by_group.forEach((x) => row("Income: " + x.group, x.change));
    row("Total household income", rs.total_household_income_change, true);
    row("Output multiplier (total output change ÷ injection)", rs.output_multiplier);
    out.appendChild(tb);
    out.appendChild(el("h3", "Receipt"));
    const dl = el("dl", null, "facts receipt");
    [["Recipe", rc.recipe], ["Plan validated", rc.plan_validated ? "yes, before it ran" : "no"],
      ["Inputs", "onset day " + rc.inputs.onset_day + " of the toy season (Weather, context only: the fault simulator's default threshold; not an input to the calculation); " + rc.inputs.maize_change_pct +
        "% assumed extra demand for maize (your hypothetical value, a toy assumption); SAM " + rc.inputs.sam + ", sha256 " + rc.inputs.sam_sha256],
      ["Method", rc.method]].forEach(([k, val]) => {
      dl.appendChild(el("dt", k)); dl.appendChild(el("dd", val));
    });
    out.appendChild(dl);
  }
  $("im-run").addEventListener("click", show);
  $("im-edit").addEventListener("keydown", (e) => { if (e.key === "Enter") { show(); e.preventDefault(); } });
  show();
})();
