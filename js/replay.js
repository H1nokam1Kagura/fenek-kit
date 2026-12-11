/* Fenek Kit: runs.html, one recorded run step by step. Plays a recorded run back as a narrative (one sentence
 * per beat, built from the recorded fields), a five-stage strip, an optional full diagram and the raw step log.
 * Nothing here is live: every row comes from data/runs.js. Text goes in with textContent only.
 */
(function () {
  "use strict";
  const M = window.FenekReplayModel, RUNS = Array.isArray(window.FENEK_RUNS) ? window.FENEK_RUNS : [];
  const $ = (id) => document.getElementById(id);
  const SVG = "http://www.w3.org/2000/svg";
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BOX = {}; if (M) M.BOXES.forEach((b) => { BOX[b.id] = b; });
  const TALLY_ROWS = [
    ["user", "Person", "USER"], ["code", "Code steps (checks, calculation tools, recomputation)", "CODE"],
    ["system1_settled", "System 1 observations code acted on", "DECISION"], ["system1_escalated", "System 1 steps code deferred", "DECISION"],
    ["REASONING", "REASONING model calls", "REASONING"], ["WORKHORSE", "WORKHORSE model calls", "WORKHORSE"],
    ["EFFICIENT", "EFFICIENT model calls", "EFFICIENT"],
  ];
  const ROLE_WORD = { USER: "a person", TEST: "controller", SKILL: "pack skill", CODE: "code", EVAL: "answer check", LLM: "model call" };

  let run = null, idx = -1, timer = null, playing = false, beats = [];

  function el(tag, text, cls) { const n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  function svg(tag, attrs, text) { const n = document.createElementNS(SVG, tag); Object.keys(attrs || {}).forEach((k) => n.setAttribute(k, attrs[k])); if (text != null) n.textContent = text; return n; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function tierClass(e) { return "tier-" + (e.kind === "USER" ? "user" : e.tier.toLowerCase()); }
  // The badge names the tier for a model call (as the pane does) and the kind for everything else.
  function badgeText(e) {
    if (e.kind === "USER") return "USER";
    if (e.kind === "LLM" || e.kind === "EVAL") return M.tierLabel(e.tier);
    return e.kind;
  }
  function secs(x) { return x >= 60 ? (x / 60).toFixed(1) + " min" : (x >= 10 ? Math.round(x) : x.toFixed(1)) + " s"; }

  // ---- diagram
  function drawDiagram() {
    const g = $("rp-boxes"); clear(g);
    M.BOXES.forEach((b) => {
      const n = svg("g", { class: "rbox", id: "rbox-" + b.id });
      n.appendChild(svg("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 8 }));
      n.appendChild(svg("text", { x: b.x + b.w / 2, y: b.y + 27 }, b.label));
      n.appendChild(svg("text", { x: b.x + b.w / 2, y: b.y + 47, class: "small", id: "rbox-sub-" + b.id }, b.sub));
      g.appendChild(n);
    });
  }
  function centre(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }
  function edgePoint(b, p) {
    const c = centre(b), dx = p.x - c.x, dy = p.y - c.y;
    if (!dx && !dy) return c;
    const sx = dx ? (b.w / 2) / Math.abs(dx) : Infinity, sy = dy ? (b.h / 2) / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return { x: c.x + dx * s, y: c.y + dy * s };
  }
  function drawArrow(fromId, toId) {
    const layer = $("rp-arrows"); clear(layer);
    if (!fromId || fromId === toId) return;
    const a = BOX[fromId], b = BOX[toId];
    const p1 = edgePoint(a, centre(b)), p2 = edgePoint(b, centre(a));
    const line = svg("line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, class: "handoff", "marker-end": "url(#rp-arrow)" });
    layer.appendChild(line);
    if (!reduceMotion) {
      const len = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      line.style.strokeDasharray = String(len);
      line.style.strokeDashoffset = String(len);
      line.getBoundingClientRect();
      line.style.transition = "stroke-dashoffset 450ms ease-out";
      line.style.strokeDashoffset = "0";
    }
  }

  // ---- gallery and comparison
  function buildGallery() {
    const g = $("rp-gallery"); clear(g);
    RUNS.forEach((r, i) => {
      const b = el("button", null, "run-card");
      b.type = "button"; b.setAttribute("role", "radio"); b.dataset.run = r.id;
      b.appendChild(el("span", r.title, "rc-title"));
      b.appendChild(el("span", r.track, "rc-track"));
      b.appendChild(el("span", r.story_label, "rc-story story-" + r.story));
      b.addEventListener("click", () => pick(i));
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { pick((i + 1) % RUNS.length, true); e.preventDefault(); e.stopPropagation(); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { pick((i - 1 + RUNS.length) % RUNS.length, true); e.preventDefault(); e.stopPropagation(); }
      });
      g.appendChild(b);
    });
    const tb = $("rp-compare-body"); clear(tb);
    RUNS.forEach((r, i) => {
      const tr = el("tr"); tr.dataset.run = r.id;
      const th = el("th"); th.scope = "row";
      const a = el("button", r.title, "linklike"); a.type = "button"; a.addEventListener("click", () => pick(i));
      th.appendChild(a); tr.appendChild(th);
      TALLY_ROWS.forEach((row) => tr.appendChild(el("td", String(r.tally[row[0]]))));
      tr.appendChild(el("td", r.story_label));
      tb.appendChild(tr);
    });
  }

  // A run picked by the visitor (not by the tour) ends any tour in progress: its captions describe one run only.
  function pick(i, focus) {
    if (tourAt >= 0) tourEnd(false);
    select(i, focus);
  }
  function select(i, focus) {
    stop();
    run = RUNS[i];
    document.querySelectorAll(".run-card").forEach((c, j) => {
      c.setAttribute("aria-checked", j === i ? "true" : "false");
      c.tabIndex = j === i ? 0 : -1;
      if (j === i && focus) c.focus();
    });
    document.querySelectorAll("#rp-compare-body tr").forEach((tr) => tr.classList.toggle("current", tr.dataset.run === run.id));
    $("rp-title").textContent = run.title;
    $("rp-adds-short").textContent = run.track;
    $("rp-request").textContent = run.request;
    const released = run.events.some((e) => e.box === "release");
    $("rp-outcome").textContent = released ? "Released" : "Held";
    $("rp-outcome").className = "rn-outcome-pill " + (released ? "released" : "held");
    const ans = run.events.find((e) => e.box === "answer" && /summary/.test(e.called));
    $("rp-outcome-text").textContent = (ans ? "A later advisory answer check recorded: " + ans.outcome.replace(/\. Watch mode: recorded only, the answer and release are unchanged$/, "") + "; it did not change the answer or the release (\"released\" refers to the calculation result). " : "") +
      run.summary.replace(/^(Released|Held)\.\s*/, "");
    $("rp-adds").textContent = run.track_uses;
    $("rp-data").textContent = run.data_label;
    $("rp-skills").textContent = run.skills.length ? run.skills.join(", ") : "none ran";
    $("rp-log-count").textContent = run.events.length + " rows";
    beats = M.beats(run);
    $("rbox-sub-data").textContent = run.data_short;
    $("rbox-sub-skills").textContent = run.skills.length ? run.skills.length + " step" + (run.skills.length > 1 ? "s" : "") + " in this run" : "none ran in this run";
    $("rp-duration").textContent = "Recorded length " + M.fmtTime(run.duration_s) + " (minutes:seconds), " + run.events.length + " recorded rows, told here in " + beats.length + " steps.";
    const used = {}; run.events.forEach((e) => { used[e.box] = true; });
    M.BOXES.forEach((b) => $("rbox-" + b.id).classList.toggle("unused", !used[b.id]));
    $("pn-numbers").dataset.run = "";
    buildLog();
    goTo(-1);
  }

  // ---- the pane: one entry per call
  function buildLog() {
    const ol = $("rp-log-body"); clear(ol);
    run.events.forEach((e, i) => {
      const li = el("li", null, "p-row"); li.id = "rp-row-" + i; li.hidden = true; li.tabIndex = -1;
      // The row's head is a real button, so keyboard users can select a replay position as pointer users do.
      const head = el("button", null, "p-head p-select"); head.type = "button"; head.id = "rp-row-btn-" + i;
      head.appendChild(el("span", "Go to row " + (i + 1) + ": ", "sr"));
      head.appendChild(el("span", badgeText(e), "kb " + tierClass(e)));
      const who = (e.kind === "LLM" || e.kind === "EVAL") ? (e.tier === "DECISION" ? "System 1" : e.kind === "EVAL" ? "answer check" : "model call") : ROLE_WORD[e.kind];
      head.appendChild(el("span", who + " · " + BOX[e.box].label, "p-who"));
      const right = [(e.t_source === "inferred" ? "~" : "") + "at " + M.fmtTime(e.t)];
      if (e.dur) right.push(secs(e.dur));
      right.push(M.tokenText(e.tokens));
      const r = el("span", right.join(" · "), "p-right");
      if (e.t_source === "inferred") r.title = "time inferred from the neighbouring records";
      else if (e.tokens && typeof e.tokens.in !== "number") r.title = "this call's record kept only its uncached input tokens (" + e.tokens.in_uncached + "), so its total input is not recorded";
      head.appendChild(r);
      li.appendChild(head);
      li.appendChild(el("p", e.called, "p-called"));
      const bad = /^(stopped|failed|observed: possibly personal)/.test(e.outcome);
      const parts = e.outcome.split(/[.;] /);
      li.appendChild(el("p", parts[0], "p-out" + (bad ? " p-bad" : "")));
      parts.slice(1).forEach((x) => li.appendChild(el("p", "↳ " + x, "p-follow")));
      li.appendChild(el("p", e.why, "p-why"));
      head.addEventListener("click", (ev) => { ev.stopPropagation(); manual(); goTo(i); });
      li.addEventListener("click", () => { manual(); goTo(i); });
      ol.appendChild(li);
    });
  }

  // The privacy line states only what the records show: blocked, cleared, or not recorded.
  const PRIVACY_TEXT = {
    blocked: "privacy check: possibly personal content observed; code blocked the send, and the block held",
    cleared: "privacy check: every outgoing message was observed clear before code sent it",
    unknown: "privacy check: outcome not recorded for every outgoing message",
  };
  // Explicit pass / fail / unresolved statuses (js/replay-model.js); unresolved is never shown as passed.
  function finalChecks() {
    const items = M.finalChecks(run.events);
    const privacy = M.privacyOutcome(run.events);
    if (privacy !== "none") items.splice(1, 0, { id: "privacy", status: privacy === "unknown" ? "unresolved" : "pass", text: PRIVACY_TEXT[privacy] });
    return items;
  }
  const CHECK_MARK = { pass: "✓ ", fail: "✗ ", unresolved: "? " };
  const CHECK_CLASS = { pass: "p-ok", fail: "p-bad", unresolved: "p-muted" };

  function renderPane(upTo) {
    const done = upTo === run.events.length - 1;
    const released = run.events.some((e) => e.box === "release");
    const st = $("pn-status");
    if (!done) { st.textContent = upTo < 0 ? "Ready to play back" : "Playing back: row " + (upTo + 1) + " of " + run.events.length + " so far"; st.className = "p-status"; }
    else if (released) { st.textContent = "✓ Released: " + run.title; st.className = "p-status p-ok"; }
    else { st.textContent = "■ Held: nothing released"; st.className = "p-status p-bad"; }
    const items = finalChecks();
    const n = (st) => items.filter((x) => x.status === st).length;
    $("pn-checks").textContent = done ? n("pass") + " of " + items.length + " checks passed" +
      (n("fail") ? ", " + n("fail") + " failed" : "") + (n("unresolved") ? ", " + n("unresolved") + " unresolved" : "") : "";
    const fin = $("pn-final"); clear(fin); fin.hidden = !done;
    if (done) {
      fin.appendChild(el("p", "End-of-run checks", "p-h"));
      const ul = el("ul");
      items.forEach((x) => ul.appendChild(el("li", CHECK_MARK[x.status] + x.text + (x.status === "unresolved" ? " (unresolved)" : ""), CHECK_CLASS[x.status])));
      ul.appendChild(el("li", released ? "→ Released" : "→ Not released", released ? "p-ok p-strong" : "p-bad p-strong"));
      fin.appendChild(ul);
    }
    renderTrace(done, released);
    // who did what so far
    const evs = run.events.slice(0, upTo + 1);
    const t = M.tally(evs);
    const ul = $("rp-tally"); clear(ul);
    TALLY_ROWS.forEach((row) => {
      if (!run.tally[row[0]]) return;
      const li = el("li");
      li.appendChild(el("span", M.tierLabel(row[2]), "kb tier-" + row[2].toLowerCase()));
      const of = evs.filter((e) => (row[2] === "USER" ? e.kind === "USER" : row[2] === "CODE" ? e.tier === "CODE" && e.kind !== "USER"
        : row[2] === "DECISION" ? e.tier === "DECISION" && "system1_" + e.system1 === row[0] : e.tier === row[2]));
      const ts = M.tokenSum(of);
      const tok = ts.tok ? " · " + ts.tok + " tokens" + (ts.inputNotRecorded ? " (input total not recorded for " + ts.inputNotRecorded +
        " call" + (ts.inputNotRecorded > 1 ? "s" : "") + ": output only)" : "") : "";
      const dur = of.reduce((a, e) => a + e.dur, 0);
      li.appendChild(el("span", " " + row[1] + ": " + t[row[0]] + tok + (dur ? " · " + secs(dur) : "")));
      ul.appendChild(li);
    });
    $("rp-tally-h").firstChild.textContent = done ? "Who did what " : "Who did what so far ";
  }

  // ---- trace a number: each released number back through skill, input, check, replay and release
  const STEP_WORD = { computed: "Computed", from: "From", checked: "Checked", reproduced: "Reproduced", released: "Released" };
  function renderTrace(done, released) {
    const sec = $("pn-trace-sec");
    sec.hidden = !(done && released);
    if (sec.hidden) return;
    const ul = $("pn-numbers");
    if (ul.dataset.run === run.id) return;
    ul.dataset.run = run.id; clear(ul); clear($("pn-trace"));
    if (!run.numbers.length) {
      ul.appendChild(el("li", "No answer check was recorded for this run, so its released numbers are not listed here.", "p-muted"));
      return;
    }
    run.numbers.forEach((n, i) => {
      const li = el("li");
      const b = el("button", null, "num-btn"); b.type = "button"; b.id = "pn-num-" + i;
      b.setAttribute("aria-pressed", "false");
      b.appendChild(el("span", n.value, "num-val")); b.appendChild(el("span", " " + n.label));
      b.addEventListener("click", () => showTrace(i));
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function showTrace(i) {
    const n = run.numbers[i];
    document.querySelectorAll(".num-btn").forEach((b, j) => b.setAttribute("aria-pressed", j === i ? "true" : "false"));
    document.querySelectorAll(".p-log li.traced").forEach((li) => li.classList.remove("traced"));
    const ol = $("pn-trace"); clear(ol);
    ol.appendChild(el("li", n.value + ", " + n.label, "p-strong"));
    n.chain.forEach((c) => {
      const li = el("li");
      li.appendChild(el("span", STEP_WORD[c.step], "kb tier-code"));
      li.appendChild(el("span", " " + c.text + " "));
      const go = el("button", "row " + c.seq, "linklike"); go.type = "button";
      go.addEventListener("click", () => { $("rp-log").open = true; const r = $("rp-row-" + (c.seq - 1)); if (r) { r.scrollIntoView({ block: "center" }); r.focus(); } });
      li.appendChild(go); ol.appendChild(li);
      const row = $("rp-row-" + (c.seq - 1)); if (row) row.classList.add("traced");
    });
    ol.appendChild(el("li", "Answer check (watch mode): " + n.answer + ".", "p-muted"));
  }

  // ---- the narrative and the stage strip
  const beatOf = (i) => i < 0 ? -1 : beats.findIndex((b) => i >= b.from && i <= b.to);
  const allSteps = () => $("rp-all").checked === true;
  function sentence(node, n) {
    clear(node);
    if (!n) return;
    node.appendChild(el("span", n.badge, "kb " + n.tierClass));
    node.appendChild(el("span", " " + n.sentence));
  }
  function renderStory() {
    const b = beatOf(idx);
    const cur = b >= 0 ? M.narrate(run, beats[b], idx) : null;
    const prev = (k) => (b - k >= 0 ? M.narrate(run, beats[b - k]) : null);
    sentence($("rp-prev2"), prev(2)); sentence($("rp-prev1"), prev(1));
    $("story").setAttribute("data-actor", cur ? cur.tierClass : "none");
    if (cur) { sentence($("rp-now"), cur); $("rp-record").textContent = cur.record; $("rp-why").textContent = cur.why ? "Recorded reason: " + cur.why : ""; }
    else { clear($("rp-now")); $("rp-now").textContent = "Press Play or Next to walk through this run, one step at a time."; $("rp-record").textContent = ""; $("rp-why").textContent = ""; }
    $("rp-tech").hidden = !cur;
    const st = idx >= 0 ? M.stageAt(run, idx) : -1;
    const released = run.events.some((e) => e.box === "release");
    const ol = $("rp-stages"); clear(ol);
    M.STAGES.forEach((name, k) => {
      const label = k === 4 && idx === run.events.length - 1 ? (released ? "Released" : "Held") : name;
      const li = el("li", label, k === st ? "current" : k < st ? "done" : "todo");
      if (k === st) li.setAttribute("aria-current", "step");
      if (k === 4 && idx === run.events.length - 1) li.classList.add(released ? "released" : "held");
      ol.appendChild(li);
    });
    $("rp-pos").textContent = allSteps() ? "Row " + (idx + 1) + " of " + run.events.length : "Step " + (b + 1) + " of " + beats.length;
  }
  // Next and Back move one beat, or one row with "Show all steps".
  function nextIndex() { if (allSteps()) return idx + 1; const b = beatOf(idx); return b + 1 < beats.length ? beats[b + 1].to : idx; }
  function prevIndex() { if (allSteps()) return idx - 1; const b = beatOf(idx); return b - 1 >= 0 ? beats[b - 1].to : -1; }

  // The page does not scroll, move focus or reflow on a step: only the text and highlights change.
  function goTo(i) {
    idx = Math.max(-1, Math.min(run.events.length - 1, i));
    run.events.forEach((_, j) => {
      const li = $("rp-row-" + j);
      li.hidden = j > idx;
      li.classList.toggle("current", j === idx);
      if (j === idx) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    document.querySelectorAll(".rbox").forEach((n) => { n.classList.remove("active"); n.removeAttribute("data-tier"); });
    const e = idx >= 0 ? run.events[idx] : null;
    if (e) {
      const n = $("rbox-" + e.box); n.classList.add("active"); n.setAttribute("data-tier", tierClass(e));
      drawArrow(idx > 0 ? run.events[idx - 1].box : null, e.box);
    } else clear($("rp-arrows"));
    renderStory();
    $("rp-back").disabled = $("rp-start").disabled = idx < 0;
    $("rp-fwd").disabled = $("rp-end").disabled = idx === run.events.length - 1;
    renderPane(idx);
  }

  // A readable pace: a few seconds per step at normal speed.
  function delay() { return (allSteps() ? 1800 : 4000) / Number($("rp-speed").value); }
  function tick() {
    if (idx >= run.events.length - 1) { stop(); return; }
    goTo(nextIndex());
    timer = setTimeout(tick, delay());
  }
  function play() {
    if (playing) { stop(); return; }
    if (idx >= run.events.length - 1) goTo(-1);
    playing = true; $("rp-play").textContent = "Pause"; $("rp-play").setAttribute("aria-pressed", "true");
    tick();
  }
  function stop() {
    playing = false; clearTimeout(timer);
    $("rp-play").textContent = "Play"; $("rp-play").setAttribute("aria-pressed", "false");
  }

  function legend() {
    const ul = $("rp-legend"); clear(ul);
    const add = (badge, cls, text) => { const li = el("li"); li.appendChild(el("span", badge, "kb " + cls)); li.appendChild(el("span", " " + text)); ul.appendChild(li); };
    add("Person", "tier-user", "the person who chose the workflow and approved the goal");
    M.TIERS.filter((t) => t !== "CODE").forEach((t) => add(t === "DECISION" ? "System 1" : t + " model", "tier-" + t.toLowerCase(), M.TIER_NOTE[t]));
    add("Code check · Calculation · Code", "tier-code", "ordinary code, no model: a check that must pass, a calculation tool, or other code");
    add("Answer check", "tier-code", "after release, an advisory check of the written answer against the result");
  }

  // Manual navigation or playback by the visitor: stop playing, and end any tour, whose caption describes
  // one particular row and would no longer match the position shown.
  function manual() { stop(); if (tourAt >= 0) tourEnd(false); }
  function wire() {
    $("rp-play").addEventListener("click", () => { if (tourAt >= 0) tourEnd(false); play(); });
    $("rp-tour-start").addEventListener("click", () => tourShow(0));
    $("rp-tour-next").addEventListener("click", () => tourShow(tourAt + 1));
    $("rp-tour-back").addEventListener("click", () => tourShow(tourAt - 1));
    $("rp-tour-end").addEventListener("click", () => tourEnd());
    $("rp-fwd").addEventListener("click", () => { manual(); goTo(nextIndex()); });
    $("rp-back").addEventListener("click", () => { manual(); goTo(prevIndex()); });
    $("rp-all").addEventListener("change", () => { $("rp-log").open = allSteps(); renderStory(); });
    $("rp-start").addEventListener("click", () => { manual(); goTo(-1); });
    $("rp-end").addEventListener("click", () => { manual(); goTo(run.events.length - 1); });
    document.addEventListener("keydown", (e) => {
      if ($("tab-replay").hidden || !run) return;
      const t = e.target && e.target.tagName;
      const role = e.target && e.target.getAttribute ? e.target.getAttribute("role") : null;
      // Keys on a tab belong to the tablist; arrows on a run card belong to the gallery.
      if (t === "INPUT" || t === "SELECT" || t === "TEXTAREA" || role === "tab" || ((e.key === "ArrowLeft" || e.key === "ArrowRight") && role === "radio")) return;
      if (e.key === "ArrowRight") { manual(); goTo(nextIndex()); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { manual(); goTo(prevIndex()); e.preventDefault(); }
      else if (e.key === "Home") { manual(); goTo(-1); e.preventDefault(); }
      else if (e.key === "End") { manual(); goTo(run.events.length - 1); e.preventDefault(); }
      else if (e.key === " " && t !== "BUTTON") { if (tourAt >= 0) tourEnd(false); play(); e.preventDefault(); }
    });
  }

  // ---- guided tour
  let tourAt = -1;
  function tourShow(k) {
    stop();
    if (k < 0 || k >= M.TOUR.steps.length) { tourEnd(); return; }
    const i = RUNS.findIndex((r) => r.id === M.TOUR.run);
    if (run.id !== M.TOUR.run) select(i);
    tourAt = k;
    goTo(M.tourIndex(run, k));
    $("rp-tour").hidden = false;
    $("rp-tour-pos").textContent = "Guided tour, step " + (k + 1) + " of " + M.TOUR.steps.length;
    $("rp-tour-text").textContent = M.TOUR.steps[k].caption;
    $("rp-tour-back").disabled = k === 0;
    $("rp-tour-next").textContent = k === M.TOUR.steps.length - 1 ? "Finish" : "Next";
  }
  function tourEnd(focus) { tourAt = -1; $("rp-tour").hidden = true; if (focus !== false) $("rp-tour-start").focus(); }

  // No replay data: say so, and disable only the replay controls. The other tabs keep working.
  function emptyState() {
    $("rp-title").textContent = "No recorded runs are available";
    $("rp-now").textContent = "The recorded-run data did not load, so there is nothing to play back. The pre-read still works.";
    $("pn-status").textContent = "No recorded run loaded";
    ["rp-start", "rp-back", "rp-play", "rp-fwd", "rp-end", "rp-speed", "rp-all", "rp-tour-start"].forEach((id) => { $(id).disabled = true; });
  }

  if (!M || !RUNS.length) { emptyState(); return; }
  drawDiagram(); legend(); buildGallery(); wire();
  function selectFromAddress() {
    const i = window.FenekReplayLink ? window.FenekReplayLink.index(window.location ? window.location.search : "", RUNS) : 0;
    pick(i);
  }
  selectFromAddress();
  if (window.addEventListener) window.addEventListener("popstate", selectFromAddress);
})();
