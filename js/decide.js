/*
 * "Who decides?": a small interactive ladder. Ask the questions in order; the first "yes" assigns the decision.
 * A preference, a spend or an irreversible act goes to a person, whichever rung would otherwise take it.
 * Works in a browser (window.FenekDecide, and it draws itself into #tab-decide) and in Node (module.exports).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.FenekDecide = api; if (typeof document !== "undefined") api.mount(document); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const RUNGS = [
    { id: "code", who: "Code", tier: "tier-code", q: "Is the input typed and the rule exact?",
      why: "Code decides it, and stays the final arbiter wherever an exact rule applies." },
    { id: "system1", who: "System 1, a small typed-inference model, observes; code acts", tier: "tier-decision",
      q: "Is it short free text, from a person or a model, mapped to a small closed set, and asked often?",
      why: "System 1 returns a typed observation; code applies the policy, and defers the step when System 1 is unsure." },
    { id: "model", who: "A language model, the smallest that is enough", tier: "tier-efficient",
      q: "Does it need open language: meaning across texts, many options, planning or writing?",
      why: "A model proposes; code checks what it proposes before anything runs. A larger tier only where a smaller one falls short." },
  ];
  const PERSON = { id: "person", who: "A person", tier: "tier-user",
    q: "Is it a preference, a spend, or an irreversible act?",
    why: "Whatever rung would otherwise take it, a person decides." };

  // Each example answers the four questions. Order of the ladder: code, System 1, model; the person rule overrides.
  const EXAMPLES = [
    { id: "units", text: "Is this rainfall file in mm per day, or a running total?", person: false, typed: true, closed: false, open: false },
    { id: "span", text: "How many days run from 25 to 27 March?", person: false, typed: true, closed: false, open: false },
    { id: "privacy", text: "Does this outgoing message contain personal information?", person: false, typed: false, closed: true, open: false },
    { id: "verdict", text: "Does this check's report say that it failed?", person: false, typed: false, closed: true, open: false },
    { id: "reply", text: "Which of the offered options does the person's reply pick?", person: false, typed: false, closed: true, open: false },
    { id: "goal", text: "Does the compiled goal capture what the person asked?", person: false, typed: false, closed: false, open: true },
    { id: "plan", text: "Which skill steps answer a new question?", person: false, typed: false, closed: false, open: true },
    { id: "definition", text: "Which onset definition applies when the request names none?", person: true, typed: false, closed: true, open: false },
    { id: "spend", text: "Run the question again on a larger, costlier model?", person: true, typed: false, closed: true, open: false },
    { id: "publish", text: "Publish the released result outside the system?", person: true, typed: true, closed: false, open: false },
  ];

  // Returns the trail of questions asked and the one that assigned the decision.
  function decide(ex) {
    const trail = [];
    if (ex.person) { trail.push({ rung: PERSON.id, yes: true }); return { who: PERSON.id, trail }; }
    trail.push({ rung: PERSON.id, yes: false });
    const answers = { code: ex.typed, system1: ex.closed, model: ex.open };
    for (const r of RUNGS) {
      trail.push({ rung: r.id, yes: !!answers[r.id] });
      if (answers[r.id]) return { who: r.id, trail };
    }
    return { who: "none", trail };
  }

  function mount(doc) {
    const host = doc.getElementById("decide-app");
    if (!host) return;
    const el = (tag, text, cls) => { const n = doc.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; };
    const pick = el("div", null, "decide-pick"); pick.setAttribute("role", "radiogroup"); pick.setAttribute("aria-labelledby", "decide-pick-h");
    const ladder = el("ol", null, "decide-ladder"); ladder.setAttribute("aria-live", "polite");
    const show = (i) => {
      const ex = EXAMPLES[i];
      pick.querySelectorAll("button").forEach((b, j) => { b.setAttribute("aria-checked", j === i ? "true" : "false"); b.tabIndex = j === i ? 0 : -1; });
      while (ladder.firstChild) ladder.removeChild(ladder.firstChild);
      const res = decide(ex);
      const all = [PERSON].concat(RUNGS);
      res.trail.forEach((t) => {
        const r = all.find((x) => x.id === t.rung);
        const li = el("li", null, t.yes ? "rung yes" : "rung no");
        li.appendChild(el("span", r.q, "rung-q"));
        li.appendChild(el("span", t.yes ? " Yes." : " No.", "rung-a"));
        if (t.yes) {
          const w = el("p", null, "rung-who");
          w.appendChild(el("span", r.who, "kb " + r.tier));
          w.appendChild(el("span", " " + r.why));
          li.appendChild(w);
        }
        ladder.appendChild(li);
      });
    };
    EXAMPLES.forEach((ex, i) => {
      const b = el("button", ex.text, "decide-ex"); b.type = "button"; b.setAttribute("role", "radio");
      b.addEventListener("click", () => show(i));
      b.addEventListener("keydown", (e) => {
        const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
        if (!n) return;
        const j = (i + n + EXAMPLES.length) % EXAMPLES.length; show(j); pick.children[j].focus(); e.preventDefault(); e.stopPropagation();
      });
      pick.appendChild(b);
    });
    host.appendChild(pick);
    host.appendChild(el("h3", "Who handles it"));
    host.appendChild(ladder);
    show(0);
  }

  return { RUNGS, PERSON, EXAMPLES, decide, mount };
});
