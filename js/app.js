/* Fenek Kit: the page. Wires the controls, the diagram and the step panel to the engine.
 * All model text is inserted with textContent, never as HTML: a live reply is untrusted input.
 */
(function () {
  "use strict";
  const E = window.FenekEngine, S = window.FenekScript, P = window.FenekPrinciples.PRINCIPLES, L = window.FenekLive;
  const $ = (id) => document.getElementById(id);
  const ACTORS = { human: "Human", agent: "Agent (model)", system1: "System 1", code: "Deterministic code" };
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const session = L.createSession();

  let steps = [], idx = 0, finalOutcome = null, runToken = 0, typingTimer = null;
  // The mode of the run whose steps are on screen, snapshotted when that run started. The banner shows this,
  // never the checkbox: ticking Live mode changes the next run, not the results already shown.
  let shownRun = null;

  function el(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  // ---- controls
  function buildControls() {
    const qbox = $("questions");
    Object.values(E.QUESTIONS).forEach((q, i) => {
      const id = "q-" + q.id;
      const wrap = el("div", null, "radio");
      const input = document.createElement("input");
      input.type = "radio"; input.name = "question"; input.id = id; input.value = q.id; if (i === 0) input.checked = true;
      const label = el("label", q.text); label.htmlFor = id;
      wrap.appendChild(input); wrap.appendChild(label); qbox.appendChild(wrap);
    });
    // Tier names only: the ladder order is an assumed role in this simulation, not a measured price or
    // capability of any model (in Live mode every rung calls the one model picked).
    E.TIERS.forEach((t) => { const o = el("option", t); o.value = t; $("tier").appendChild(o); });
    $("tier").value = "WORKHORSE";
    L.MODELS.forEach((m) => { const o = el("option", m.label); o.value = m.id; $("model").appendChild(o); });
    $("cap").textContent = String(L.LIMITS.maxCalls);
    showThreshold();
  }
  // The range moves over indexes 0..3; its accessible value is the threshold itself, in millimetres.
  function showThreshold() {
    const mm = E.THRESHOLDS[Number($("threshold").value)];
    $("threshold-out").textContent = String(mm);
    $("threshold").setAttribute("aria-valuetext", mm + " millimetres");
  }
  function readInputs() {
    return {
      question: document.querySelector("input[name=question]:checked").value,
      threshold: E.THRESHOLDS[Number($("threshold").value)],
      tier: $("tier").value, system1: $("system1").value, human: $("human").value, fault: $("fault").value,
    };
  }

  // ---- running
  function setRunStatus(text, cls) { const st = $("run-status"); st.textContent = text; st.className = "help run-status" + (cls ? " " + cls : ""); }
  async function runNow() {
    const token = ++runToken;
    const snapshot = { live: $("live-on").checked, model: session.model() };
    const provider = snapshot.live ? session.provider(S.provider) : S.provider;
    $("run").disabled = true;
    $("step-panel").setAttribute("aria-busy", "true");
    // The current run's mode, separate from the banner (which describes the run on screen).
    const mode = snapshot.live
      ? "live requests enabled: agent steps may call " + snapshot.model + " via OpenRouter"
      : "scripted replies, no live model";
    setRunStatus("Running this run (" + mode + ")…" +
      (steps.length ? " The steps below are from the previous run until this one finishes." : ""), "is-busy");
    try {
      const result = await E.run(readInputs(), provider);
      if (token !== runToken) return;
      steps = result.steps.concat([E.grade(result)]);
      finalOutcome = result;
      shownRun = Object.assign({}, snapshot, { receipts: result.receipts || [] });
      idx = 0;
      renderModeLabel();
      setRunStatus("");
      renderTrack(); renderStep();
    } catch (err) {
      if (token !== runToken) return;
      setRunStatus("This run could not finish (" + (err && err.message ? err.message : "unknown error") + ")." +
        (snapshot.live ? " It had live requests enabled (" + snapshot.model + " via OpenRouter); some requests may already have been sent."
          : " It was a scripted run: no live model was called.") +
        (steps.length ? " The steps below are from the previous run." : " Nothing is shown."), "p-bad");
    } finally {
      if (token === runToken) { $("run").disabled = false; $("step-panel").removeAttribute("aria-busy"); }
    }
  }

  // ---- rendering
  function renderTrack() {
    const track = $("track"); clear(track);
    const reached = {};
    steps.forEach((s, i) => { reached[s.stage] = { i: i, status: s.gate.status }; });
    E.STAGES.concat(["GRADED"]).forEach((stage) => {
      const li = el("li", stage.replace("_", " ").toLowerCase());
      const r = reached[stage];
      // A stage the playback has not reached yet shows no result, even though the scripted run has one.
      if (!r || r.i > idx) { li.className = "unreached"; li.appendChild(el("span", r ? " (not reached yet)" : " (not reached)", "sr")); }
      else {
        li.className = r.status === "pass" ? "passed" : "failed";
        if (r.i === idx) { li.classList.add("current"); li.setAttribute("aria-current", "step"); }
        li.appendChild(el("span", r.status === "pass" ? " (gate passed)" : " (gate failed)", "sr"));
      }
      track.appendChild(li);
    });
  }

  function typeInto(node, text, done) {
    if (reduceMotion) { node.textContent = text; done(); return; }
    let i = 0;
    node.textContent = "";
    const tick = () => { i += 2; node.textContent = text.slice(0, i); if (i < text.length) typingTimer = setTimeout(tick, 14); else done(); };
    tick();
  }

  function renderReplies(s) {
    const box = $("replies"); clear(box);
    clearTimeout(typingTimer);
    const replies = s.replies || [];
    $("reply-box").hidden = replies.length === 0;
    const queue = replies.slice();
    const next = () => {
      const r = queue.shift(); if (!r) return;
      const card = el("div", null, "reply-card");
      const src = r.source === "live" ? "live model reply (" + (r.model || "") + ")" : r.source === "scripted-fallback" ? "scripted reply (live fallback)" : "scripted reply";
      card.appendChild(el("p", src, "src"));
      if (r.note) card.appendChild(el("p", r.note, "note"));
      if (r.injected) card.appendChild(el("p", "Injected fault: " + r.injected, "note"));
      const think = el("p", "", "thinking"); card.appendChild(think);
      const body = el("pre", "", "body"); body.hidden = true; card.appendChild(body);
      box.appendChild(card);
      typeInto(think, r.thinking || "", () => { body.textContent = r.text || ""; body.hidden = false; next(); });
    };
    next();
  }

  // Badge for a what-if step, in the same vocabulary as the recorded runs.
  function stepBadge(s) {
    if (s.actor === "human") return { text: "Person", cls: "tier-user" };
    if (s.actor === "system1") return { text: "System 1", cls: "tier-decision" };
    if (s.actor === "code") return { text: s.stage === "COMPUTED" ? "Calculation" : s.stage === "GRADED" ? "Answer check · code" : "Code check", cls: "tier-code" };
    const tier = s.hops ? s.hops[s.hops.length - 1].tier : /compiler/.test(s.role) ? "WORKHORSE" : "REASONING";
    return { text: tier + " model", cls: "tier-" + tier.toLowerCase() };
  }

  function renderStep() {
    if (!steps.length) return;
    const s = steps[idx];
    document.querySelectorAll(".node").forEach((n) => n.classList.remove("active"));
    const node = document.getElementById("node-" + s.node);
    if (node) node.classList.add("active");
    if (s.stage === "PLAN_VALIDATED") document.getElementById("node-tiers").classList.add("active");
    $("acting").textContent = "Now acting: " + ACTORS[s.actor] + ", " + s.role + ".";
    $("pos").textContent = "Step " + (idx + 1) + " of " + steps.length;
    $("step-stage").textContent = s.stage.replace("_", " ").toLowerCase();
    $("step-title").textContent = s.title;
    $("step-actor").textContent = ACTORS[s.actor] + " · " + s.role + " ";
    $("step-actor").className = "actor actor-" + s.actor;
    const b = stepBadge(s);
    $("step-actor").appendChild(el("span", b.text, "kb " + b.cls));
    $("step-detail").textContent = s.detail;
    const fill = (id, items) => { const ul = $(id); clear(ul); items.forEach((t) => ul.appendChild(el("li", t))); };
    fill("allowed", s.allowed); fill("forbidden", s.forbidden);
    $("gate-name").textContent = s.gate.name;
    $("gate-status").textContent = s.gate.status === "pass" ? "passed" : s.gate.status === "fail" ? "refused" : s.gate.status;
    $("gate-status").className = "badge " + s.gate.status;
    const gl = $("gate-checks"); clear(gl);
    s.gate.checks.forEach((c) => { const li = el("li", c.label, c.status === "PASS" ? "ok" : "bad"); li.prepend(el("span", c.status === "PASS" ? "pass: " : "fail: ", "sr")); gl.appendChild(li); });
    const pr = P[s.principle];
    $("principle-link").textContent = s.principle + ". " + pr.title;
    $("principle-link").href = "docs/principles.md#" + s.principle.toLowerCase();
    $("principle-line").textContent = pr.line;
    renderReplies(s);
    const out = $("outcome");
    if (idx === steps.length - 1 && finalOutcome) {
      out.hidden = false;
      out.className = "outcome " + finalOutcome.outcome;
      out.textContent = "Run outcome: " + finalOutcome.outcome + ". " + finalOutcome.reason;
    } else out.hidden = true;
    $("prev").disabled = $("first").disabled = idx === 0;
    $("next").disabled = $("last").disabled = idx === steps.length - 1;
    renderTrack();
  }
  function go(i) { idx = Math.max(0, Math.min(steps.length - 1, i)); renderStep(); }

  // ---- live mode
  // The banner describes the run on screen, from its snapshot and its receipts.
  function renderModeLabel() {
    const r = shownRun;
    const live = !!(r && r.live);
    let text = "This run: scripted model replies (the default). Optional Live mode sends some steps to a real model.";
    if (live) {
      const agent = r.receipts.filter((x) => x.tier !== "DECISION");
      const n = agent.filter((x) => x.source === "live").length;
      text = "Live requests were enabled for this run (" + r.model + " via OpenRouter): " + n + " of " + agent.length +
        " agent replies came from the live model, the rest are scripted fallbacks; each reply is labelled. System 1 stays scripted.";
    }
    $("mode-label").textContent = text;
    $("mode-label").classList.toggle("is-live", live);
  }
  function updateLive(state) {
    const st = state || { used: session.used(), max: L.LIMITS.maxCalls, hasKey: session.hasKey(), model: session.model() };
    $("live-counter").textContent = "live calls used " + st.used + "/" + st.max + (st.hasKey ? " · key held in memory" : " · no key") +
      " · next run: " + ($("live-on").checked ? "live requests to " + st.model : "scripted");
  }
  function wireLive() {
    session.onChange(updateLive);
    $("model").addEventListener("change", () => session.setModel($("model").value));
    $("use-key").addEventListener("click", () => { session.setKey($("key").value); $("key").value = ""; });
    $("forget-key").addEventListener("click", () => { session.forgetKey(); $("key").value = ""; });
    $("live-on").addEventListener("change", () => updateLive());
    if (!L.pkceAvailable(window.location)) {
      $("signin").disabled = true;
      $("signin-note").textContent = "Sign-in needs the page served over https (for example GitHub Pages) or from localhost. Opened from disk, paste a key instead.";
    }
    $("signin").addEventListener("click", async () => {
      try { window.location.assign(await L.beginSignIn()); }
      catch (e) { $("signin-note").textContent = "Sign-in could not start in this browser. Paste a key instead."; }
    });
    if (new URLSearchParams(window.location.search).get("code")) {
      $("live").open = true;
      $("signin-note").textContent = "Finishing sign-in…";
      L.finishSignIn(session)
        .then((r) => { $("signin-note").textContent = (r.ok ? "Signed in. A key was issued to you and is held in memory only." : "Sign-in did not finish: " + r.reason + ".") +
          (r.addressCleared === false ? " Note: " + r.addressNote + "." : ""); })
        .catch(() => { $("signin-note").textContent = "Sign-in did not finish: an unexpected error. Paste a key instead."; });
    }
    updateLive();
  }

  // ---- events
  function wire() {
    $("inputs").addEventListener("submit", (e) => e.preventDefault());
    $("threshold").addEventListener("input", showThreshold);
    $("inputs").addEventListener("change", () => { if (!$("live-on").checked) runNow(); });
    $("run").addEventListener("click", runNow);
    $("prev").addEventListener("click", () => go(idx - 1));
    $("next").addEventListener("click", () => go(idx + 1));
    $("first").addEventListener("click", () => go(0));
    $("last").addEventListener("click", () => go(steps.length - 1));
    document.addEventListener("keydown", (e) => {
      if ($("tab-whatif").hidden) return;
      const t = e.target && e.target.tagName;
      // Keys pressed on a tab belong to the tablist (arrows, Home, End), never to step navigation.
      if (e.target.getAttribute && e.target.getAttribute("role") === "tab") return;
      if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA") return;
      if (e.key === "ArrowRight") { go(idx + 1); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { go(idx - 1); e.preventDefault(); }
      else if (e.key === "Home") { go(0); e.preventDefault(); }
      else if (e.key === "End") { go(steps.length - 1); e.preventDefault(); }
    });
  }

  buildControls(); wire(); wireLive(); runNow();
})();
