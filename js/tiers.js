/* Fenek Kit: the pre-read's "Model tiers" tab. Lists the actors a recorded run names, in the same badges and
 * words the run page uses (js/replay-model.js), so the two cannot drift apart. Text goes in with textContent only.
 */
(function () {
  "use strict";
  const M = window.FenekReplayModel, host = document.getElementById("tiers-list");
  if (!host) return;
  if (!M) { host.textContent = "The tier list did not load. The run page names each actor at every step."; return; }
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
  const row = (badge, cls, text) => { const li = el("li"); li.appendChild(el("span", badge, "kb " + cls)); li.appendChild(el("span", " " + text)); host.appendChild(li); };
  row("USER", "tier-user", "a person: chooses the workflow and approves the exact goal");
  M.TIERS.forEach((t) => row(M.tierLabel(t), "tier-" + t.toLowerCase(), M.TIER_NOTE[t]));
})();
