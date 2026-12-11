/* Fenek Kit: the recorded-run replay, the part with no page in it.
 * The diagram's boxes, the badge vocabulary, the trace schema check and the "who did what" tally.
 * Used by the page (js/replay.js) and by the tests (node tests/run.js).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.FenekReplayModel = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // The redrawn architecture. x, y, w, h are in the diagram's own units (viewBox 0 0 760 500).
  const BOXES = [
    { id: "user", label: "Person", sub: "chooses the workflow", x: 20, y: 20 },
    { id: "privacy", label: "Outgoing privacy check", sub: "System 1 observes, code acts", x: 205, y: 20 },
    { id: "scope", label: "Scope check", sub: "EFFICIENT", x: 390, y: 20 },
    { id: "data", label: "Source data", sub: "", x: 575, y: 20, pack: true },
    { id: "compilers", label: "Three goal compilers", sub: "independent, must agree", x: 20, y: 120 },
    { id: "planner", label: "Planner", sub: "proposes skill steps", x: 205, y: 120 },
    { id: "reviewer", label: "Advisory reviewer", sub: "optional, off by default", x: 390, y: 120 },
    { id: "router", label: "Next-skill choice", sub: "System 1 observes, code acts", x: 575, y: 120 },
    { id: "controller", label: "Controller: deterministic code", sub: "stage order, gates, goal fingerprint", x: 20, y: 220, w: 720 },
    { id: "authorize", label: "Approval", sub: "person approves the exact goal", x: 20, y: 320 },
    { id: "skills", label: "Pack skills", sub: "", x: 205, y: 320, pack: true },
    { id: "checks", label: "Output checks", sub: "code, between steps", x: 390, y: 320 },
    { id: "verifier", label: "Recomputation and verifier", sub: "code", x: 575, y: 320 },
    { id: "release", label: "Release", sub: "decided by code", x: 205, y: 420 },
    { id: "answer", label: "Answer check", sub: "numbers and claims, watch only", x: 390, y: 420 },
  ];
  BOXES.forEach((b) => { b.w = b.w || 165; b.h = 64; });
  const BOX_IDS = BOXES.map((b) => b.id);

  const KINDS = ["USER", "LLM", "CODE", "TEST", "SKILL", "EVAL"];
  const TIERS = ["REASONING", "WORKHORSE", "EFFICIENT", "DECISION", "CODE"];
  // Display names: the data key DECISION is shown to readers as TYPED INFERENCE (typed probabilistic inference,
  // not decision optimization). The key itself stays as recorded in the run data.
  const TIER_LABEL = { DECISION: "TYPED INFERENCE" };
  function tierLabel(t) { return TIER_LABEL[t] || t; }
  const TIER_NOTE = {
    REASONING: "the largest, most capable language model role",
    WORKHORSE: "a mid-size language model role that does most of the work",
    EFFICIENT: "a small, fast language model role",
    DECISION: "System 1, a small typed-inference model: it observes, code decides",
    CODE: "ordinary code, no model",
  };
  const STORIES = ["clean", "escalation", "hold"];
  const RUN_KEYS = ["id", "title", "track", "story", "story_label", "request", "track_uses", "data_label", "data_short", "summary", "skills", "duration_s", "events", "tally", "numbers"];
  const CHAIN = ["computed", "from", "checked", "reproduced", "released"];
  const EVENT_KEYS = ["seq", "t", "dur", "box", "kind", "tier", "called", "why", "outcome", "t_source", "tokens", "system1"];

  // Plain-word badges: who acted, and for code what kind of step. Raw kind and tier stay in the step log.
  const KIND_WORDS = { TEST: "Code check", SKILL: "Calculation", CODE: "Code" };
  function badge(e) {
    if (e.kind === "USER") return "Person";
    if (e.kind === "EVAL") return e.tier === "CODE" ? "Answer check · code" : "Answer check · " + tierLabel(e.tier) + " model";
    if (e.kind === "LLM") return e.tier === "DECISION" ? "System 1" : e.tier + " model";
    return KIND_WORDS[e.kind] || e.kind;
  }

  function tally(events) {
    const t = { user: 0, code: 0, system1_settled: 0, system1_escalated: 0, REASONING: 0, WORKHORSE: 0, EFFICIENT: 0 };
    events.forEach((e) => {
      if (e.kind === "USER") t.user += 1;
      else if (e.tier === "CODE") t.code += 1;
      else if (e.tier === "DECISION") t["system1_" + e.system1] += 1;
      else t[e.tier] += 1;
    });
    return t;
  }

  // Token text for one row. A total is shown only when the total input was recorded; for a call whose record
  // kept only uncached input, the output is shown and the input total is said to be not recorded.
  function tokenText(t) {
    if (!t) return "-";
    if (typeof t.in === "number") return (t.in + t.out) + " tok";
    return t.out + " out tok, input total not recorded";
  }
  // Token sum over rows: in + out where the input total is recorded, output only where it is not, and how
  // many calls had no input total.
  function tokenSum(events) {
    let tok = 0, inputNotRecorded = 0;
    events.forEach((e) => {
      if (!e.tokens) return;
      if (typeof e.tokens.in === "number") tok += e.tokens.in + e.tokens.out;
      else { tok += e.tokens.out; inputNotRecorded += 1; }
    });
    return { tok: tok, inputNotRecorded: inputNotRecorded };
  }

  // Hand-offs: consecutive events in different boxes. Each one is an arrow on the diagram.
  function handoffs(events) {
    const out = [];
    for (let i = 1; i < events.length; i++) if (events[i].box !== events[i - 1].box) out.push({ at: i, from: events[i - 1].box, to: events[i].box });
    return out;
  }

  // Returns a list of problems; an empty list means the run is well formed.
  function validateRun(run) {
    const p = [];
    const keys = Object.keys(run);
    keys.forEach((k) => { if (!RUN_KEYS.includes(k)) p.push("unexpected run field " + k); });
    RUN_KEYS.forEach((k) => { if (!(k in run)) p.push("missing run field " + k); });
    if (!STORIES.includes(run.story)) p.push("unknown story " + run.story);
    const evs = run.events || [];
    if (!evs.length) p.push("no events");
    // Times and durations must be finite and nonnegative: NaN and Infinity are numbers, but not times.
    const time = (x) => typeof x === "number" && Number.isFinite(x) && x >= 0;
    if (!time(run.duration_s)) p.push("bad run duration");
    let last = 0;
    evs.forEach((e, i) => {
      const at = "event " + (i + 1);
      Object.keys(e).forEach((k) => { if (!EVENT_KEYS.includes(k)) p.push(at + ": unexpected field " + k); });
      if (e.seq !== i + 1) p.push(at + ": seq out of order");
      if (!time(e.t)) p.push(at + ": bad time (must be finite and nonnegative)");
      if (typeof e.t === "number" && e.t < last) p.push(at + ": time goes backwards");
      if (time(e.t) && e.t > last) last = e.t; // a bad time never resets the chronological comparison
      if (!time(e.dur)) p.push(at + ": bad duration");
      if (!BOX_IDS.includes(e.box)) p.push(at + ": unknown box " + e.box);
      if (!KINDS.includes(e.kind)) p.push(at + ": unknown kind " + e.kind);
      if (e.kind === "USER" ? e.tier !== null : !TIERS.includes(e.tier)) p.push(at + ": bad tier " + e.tier);
      if (e.kind === "SKILL" || e.kind === "TEST" || e.kind === "CODE") { if (e.tier !== "CODE") p.push(at + ": code step with a model tier"); }
      if (e.kind === "LLM" && e.tier === "CODE") p.push(at + ": model call marked as code");
      if (e.tier === "DECISION" ? !["settled", "escalated"].includes(e.system1) : "system1" in e) p.push(at + ": System 1 outcome field misused");
      ["called", "why", "outcome"].forEach((k) => { if (typeof e[k] !== "string" || !e[k]) p.push(at + ": empty " + k); });
      if (!["recorded", "inferred"].includes(e.t_source)) p.push(at + ": bad t_source");
      if ("tokens" in e) {
        if (!(e.kind === "LLM" || e.kind === "EVAL") || e.tier === "DECISION" || e.tier === "CODE") p.push(at + ": tokens on a non-model step");
        // Either "in" (total input, cached input included) or "in_uncached" (the record kept only uncached
        // input, so the total input is not recorded), never both, plus "out".
        const count = (x) => Number.isSafeInteger(x) && x >= 0;
        const tk = e.tokens ? Object.keys(e.tokens).sort().join(",") : "";
        if (!(tk === "in,out" || tk === "in_uncached,out") || !count(e.tokens.out) || !count(e.tokens.in !== undefined ? e.tokens.in : e.tokens.in_uncached)) p.push(at + ": bad tokens");
      }
    });
    const t = tally(evs);
    if (JSON.stringify(t) !== JSON.stringify(run.tally)) p.push("declared tally does not match the events");
    const released = evs.some((e) => e.box === "release");
    (run.numbers || []).forEach((n, i) => {
      const at = "number " + (i + 1);
      if (!released) p.push(at + ": a run that released nothing has no released numbers");
      ["label", "value", "answer"].forEach((k) => { if (typeof n[k] !== "string" || !n[k]) p.push(at + ": empty " + k); });
      const steps = (n.chain || []).map((c) => c.step);
      if (JSON.stringify(steps) !== JSON.stringify(CHAIN)) p.push(at + ": chain must be " + CHAIN.join(", "));
      (n.chain || []).forEach((c) => {
        const e = evs[c.seq - 1];
        if (!e) { p.push(at + ": chain row " + c.seq + " does not exist"); return; }
        const want = { released: ["release"], reproduced: ["verifier"], checked: ["checks", "data"], computed: ["skills", "authorize"], from: ["data", "skills"] }[c.step];
        if (want && !want.includes(e.box)) p.push(at + ": " + c.step + " points at a " + e.box + " row");
      });
      const seqs = (n.chain || []).map((c) => c.seq);
      const rel = seqs[4], rep = seqs[3];
      if (!(rep < rel)) p.push(at + ": replay must come before release");
    });
    if (!Array.isArray(run.numbers)) p.push("numbers must be a list");
    return p;
  }

  // What the records show about the outgoing privacy check: "blocked" (a final block stopped a send),
  // "cleared" (every privacy observation that was not deferred ended in a send, and every deferred one was
  // re-checked and then sent), "unknown" (anything else), or "none" (the run has no privacy rows).
  function privacyOutcome(events) {
    const rows = events.filter((e) => e.box === "privacy");
    if (!rows.length) return "none";
    if (rows.some((e) => /final block/.test(e.outcome))) return "blocked";
    let open = 0;
    for (const e of rows) {
      const sent = /sends the message/.test(e.outcome);
      const deferred = /defers this step/.test(e.outcome);
      if (e.tier === "DECISION") { if (deferred) open += 1; else if (!sent) return "unknown"; }
      else if (sent && open > 0) open -= 1;
      else return "unknown";
    }
    return open === 0 ? "cleared" : "unknown";
  }

  // The end-of-run checks list. Each recognised check has an explicit id, and each outcome an explicit
  // status: "pass" only for an outcome in the pass vocabulary, "fail" for a stop or failure, and
  // "unresolved" for anything else. Unknown is never a pass. Rows that are not checks (the release, the
  // advisory reviewer, the source-checked gate) are left out; any other TEST or CODE row is listed as an
  // unrecognised check, unresolved, rather than silently passed or dropped.
  const CHECKS = [
    { id: "source-data", match: /^source data check/ },
    { id: "goals-agree", match: /^gate: goals agree$/ },
    { id: "plan-validated", match: /^gate: plan validated$/ },
    { id: "authorisation-bound", match: /^gate: authorisation bound$/ },
    { id: "output-check", match: /^output check$/ },
    { id: "strict-replay", match: /^strict replay$/ },
    { id: "data-verified", match: /^verifier: data verified$/ },
    { id: "final-check", match: /^verifier: final check$/ },
    { id: "run-stopped", match: /^controller: run stopped$/ },
  ];
  const NOT_CHECKS = (e) => e.box === "release" || e.box === "reviewer" || e.called === "gate: source checked";
  const PASS_OUTCOMES = ["passed", "all three identical, fingerprint fixed", "valid", "bound to the goal",
    "the record reports outputs reproduced exactly", "verified"];
  function checkStatus(outcome) {
    if (typeof outcome !== "string") return "unresolved";
    if (/^(stopped|failed)/.test(outcome)) return "fail";
    return PASS_OUTCOMES.includes(outcome) ? "pass" : "unresolved";
  }
  // One entry per check id, in first-seen order. Repeats (an output check after every step, a replay per
  // output) aggregate: any fail is a fail, else any unresolved is unresolved, else pass.
  function finalChecks(events) {
    const byId = {}, order = [];
    events.forEach((e) => {
      if (!(e.kind === "TEST" || e.kind === "CODE") || NOT_CHECKS(e)) return;
      const def = CHECKS.find((c) => c.match.test(e.called));
      const id = def ? def.id : "unrecognised:" + e.called;
      const status = def ? checkStatus(e.outcome) : "unresolved";
      if (!byId[id]) {
        const text = e.called.replace(/^gate: /, "").replace(/^verifier: /, "") + (def ? "" : " (not a recognised check)");
        byId[id] = { id: id, text: text, statuses: [] }; order.push(id);
      }
      byId[id].statuses.push(status);
    });
    return order.map((id) => {
      const s = byId[id].statuses;
      return { id: id, text: byId[id].text, count: s.length,
        status: s.includes("fail") ? "fail" : s.includes("unresolved") ? "unresolved" : "pass" };
    });
  }

  // Guided tour: four steps through the rainfall onset run. Each step jumps to the first row it names.
  const TOUR = {
    run: "rain-onset-map",
    steps: [
      { find: (e) => e.box === "privacy" && e.tier === "DECISION",
        caption: "A person chose the workflow. Code checked the source data; then System 1, the small typed-inference model, read each outgoing message for personal information before any analysis model saw it, and code acted on that observation." },
      { find: (e) => e.box === "router" && e.system1 === "escalated",
        caption: "Three goal compilers read the request apart, code required identical goals, and a planner proposed the steps. Here System 1 was unsure of the next skill, so code deferred that one step to an EFFICIENT model; the goal carried on." },
      { find: (e) => e.box === "authorize",
        caption: "The person approved the exact goal: a separate step from choosing the workflow. Only then did the controller run the skills, and code checked outputs between steps, as recorded." },
      { find: (e, i, all) => i === all.length - 1,
        caption: "The record reports that the recomputation check reproduced every output (this page plays the record back; it does not recompute), and code released the result. Pick a traced value below." },
    ],
  };
  // ---- the narrative: consecutive rows in the same box, by the same actor (and, for System 1, with the same
  // settled / deferred observation), form one beat. The visible sentence is a generated plain-language summary of
  // the beat's recorded fields (see plain()); `record` keeps those fields verbatim, and tests guard both.
  const STAGES = ["Request and plan", "Approval", "Calculation", "Checks", "Release or hold"];
  // null: the row belongs to whatever stage the run is in (gates, the privacy check and the next-skill choice
  // recur throughout a run).
  const STAGE_OF_BOX = { user: 0, data: 0, scope: 0, compilers: 0, planner: 0, reviewer: 0, privacy: null, router: null, controller: null,
    authorize: 1, skills: 2, checks: 3, verifier: 3, release: 4, answer: 4 };
  function actorKey(e) { return e.kind === "USER" ? "USER" : e.tier + (e.tier === "DECISION" ? ":" + e.system1 : ""); }
  function beats(run) {
    const out = [];
    run.events.forEach((e, i) => {
      const last = out[out.length - 1];
      if (last && last.box === e.box && last.actor === actorKey(e)) last.to = i;
      else out.push({ box: e.box, actor: actorKey(e), from: i, to: i });
    });
    return out;
  }
  // The stage of row i; a held run's last row is the hold.
  function stageAt(run, i) {
    let st = 0;
    for (let j = 0; j <= i && j < run.events.length; j++) { const b = STAGE_OF_BOX[run.events[j].box]; if (b !== null && b !== undefined) st = b; }
    if (i === run.events.length - 1 && !run.events.some((e) => e.box === "release")) st = 4;
    return st;
  }
  function actorWords(e) {
    return e.kind === "USER" ? "the person" : e.tier === "DECISION" ? "the small typed-inference model (System 1)" : e.tier === "CODE" ? "code" : "the " + e.tier + " model";
  }
  function counted(list) {
    const seen = new Map();
    list.forEach((x) => seen.set(x, (seen.get(x) || 0) + 1));
    return Array.from(seen.entries()).map(([x, n]) => n > 1 ? x + " (×" + n + ")" : x);
  }
  function narrate(run, beat, upTo) {
    const last = upTo === undefined ? beat.to : Math.min(beat.to, upTo);
    const evs = run.events.slice(beat.from, last + 1), e = evs[0];
    const did = counted(evs.map((x) => x.called.replace(/^(person|System 1|[A-Z]+ model): /, "").replace(/ \d+ of \d+$/, "")));
    const got = counted(evs.map((x) => x.outcome));
    const why = counted(evs.map((x) => x.why).filter(Boolean)).map((x) => x.replace(/ \(×\d+\)$/, ""));
    const actor = actorWords(e);
    return { actor, badge: badge(e), tierClass: e.kind === "USER" ? "tier-user" : "tier-" + e.tier.toLowerCase(),
      did: did.join("; "), outcome: got.join("; "), why: why.join(" "), rows: [beat.from + 1, last + 1],
      // The plain sentence a visitor reads; the verbatim record stays available, collapsed, as `record`.
      sentence: plain(evs),
      record: cap(actor) + ": " + did.join("; ") + ". Recorded result: " + got.join("; ") + "." };
  }

  // ---- plain language: one short action + outcome per beat, built only from the rows' recorded fields, with
  // every count kept. Blocks, deferrals and unavailable checks are always named, never smoothed over.
  const NUMS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const num = (n) => n < NUMS.length ? NUMS[n] : String(n);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const many = (n, one, more) => num(n) + " " + (n === 1 ? one : more || one + "s");
  const nameOf = (x) => x.called.replace(/^(person|System 1|[A-Z]+ model|skill|gate|controller|verifier): /, "").replace(/ \d+ of \d+$/, "");
  const observed = (o) => o.replace(/^observed: /, "").replace(/\. Code .*$/, "");
  const listOf = (xs) => counted(xs).join(", ");
  // A long list of steps names the first three and counts the rest; the tool-kind prefix is dropped.
  const bare = (x) => x.replace(/^(Agriculture tool|data step): /, "");
  const firstFew = (xs) => { const b = xs.map(bare); return b.length <= 3 ? listOf(b) : b.slice(0, 3).join(", ") + " and " + num(b.length - 3) + " more"; };
  // Each privacy outcome falls in exactly one class, first match wins: an unavailable check that defers is "unavailable".
  const PRIVACY = [["blocked", /stops the send/], ["unavailable", /^unavailable/], ["deferred", /defers/], ["sent", /sends the message/]];
  const privacyClass = (o) => (PRIVACY.find(([, re]) => re.test(o)) || ["other"])[0];
  function plain(evs) {
    const e = evs[0], n = evs.length, outs = evs.map((x) => x.outcome);
    const count = (re) => outs.filter((o) => re.test(o)).length;
    const big = e.tier !== "DECISION" && e.kind !== "USER";
    switch (e.box) {
      case "user":
        return "The person " + listOf(evs.map(nameOf)) + "; " + listOf(outs.map((o) => o.replace(/^\w+ chosen, /, ""))) + ". Checks and planning come first; no calculation runs until the person approves the exact goal.";
      case "authorize":
        return "The person " + listOf(evs.map(nameOf)) + ": " + listOf(outs) + ". Goal text and fingerprint removed from this record (the pre-read shows an example).";
      case "privacy": {
        const cls = (k) => outs.filter((o) => privacyClass(o) === k).length;
        const sent = cls("sent"), def = cls("deferred"), blk = cls("blocked"), una = cls("unavailable");
        if (big) return "A larger model checks " + many(n, "paused message") + ": " + listOf(outs.map(observed)) + ". " +
          (sent === n ? (n === 1 ? "Sent." : "All " + num(n) + " sent.") : num(sent) + " sent.");
        const parts = [];
        if (sent) parts.push(n === 1 ? "Clear; sent." : sent === n ? "None flagged; all " + num(n) + " sent." : cap(num(sent)) + " clear and sent.");
        if (def) parts.push(cap(num(def)) + " not clear-cut: paused, and its check goes to a larger model.");
        if (una) parts.push(una === n ? (n === 1 ? "System 1 was unavailable to check an outgoing message: the message is paused and its check goes to a larger model." : "System 1 was unavailable to check " + num(n) + " outgoing messages: they are paused and their checks go to a larger model.") : "System 1 was unavailable for " + num(una) + ": paused, and their checks go to a larger model.");
        if (blk) parts.push(cap(num(blk)) + " possibly personal: blocked. Nothing sent on; the record does not say where the checking model ran.");
        const other = n - sent - def - blk - una;
        if (other) parts.push(cap(num(other)) + ": " + listOf(outs.filter((o) => privacyClass(o) === "other")) + ".");
        return (una === n ? "" : cap(many(n, "outgoing message")) + " checked for personal details. ") + parts.join(" ");
      }
      case "compilers":
        return outs.every((o) => o === "goal compiled") ? cap(many(n, "goal draft")) + " written independently, from the same request." : cap(many(n, "goal draft")) + ": " + listOf(outs) + ".";
      case "scope":
        return "Request checked against the agreed scope: " + listOf(outs.map(observed)) + ".";
      case "planner":
        return outs.map((o) => { const m = /^plan of (\d+) steps?: (.*)$/.exec(o); return m ? "Plan made, " + many(+m[1], "step") + ": " + firstFew(m[2].split(/, (?=(?:Agriculture tool|data step): |[a-z])/)) + "." : cap(o) + "."; }).join(" ");
      case "reviewer":
        return "Advisory plan review was not used in this run.";
      case "router": {
        const picked = evs.filter((x) => /Code (acts on it|checks it)/.test(x.outcome)).map((x) => observed(x.outcome));
        const def = count(/defers/);
        const parts = [];
        if (picked.length) parts.push((big ? "A larger model picks the next step: " : "Next step picked: ") + listOf(picked) + (count(/checks it against/) ? "; code checks it against the validated plan." : "."));
        if (def) parts.push((def === 1 ? "The small model was unsure of the next step" : "The small model was unsure " + num(def) + " times") + ": handed to a larger model.");
        return parts.join(" ") || cap(listOf(outs)) + ".";
      }
      case "skills":
        if (outs.every((o) => o === "output recorded")) return n === 1 ? "Analysis step ran: " + bare(nameOf(e)) + ". Output recorded." : cap(many(n, "analysis step")) + " ran: " + firstFew(evs.map(nameOf)) + ". All outputs recorded.";
        break;
      case "checks": {
        const ok = count(/^passed$/);
        return (n === 1 ? "Output check: " + outs[0] : cap(many(n, "output check")) + ": " + (ok === n ? "all passed" : listOf(outs))) + ".";
      }
      case "verifier": {
        // Repeated rows (one strict replay per step) are said once, with their count; "verified" rows are grouped.
        const seen = new Map(), ok = [];
        evs.forEach((x) => {
          if (x.outcome === "verified") { const v = nameOf(x).replace(/ verified$/, ""); if (!ok.includes(v)) ok.push(v); return; }
          const t = cap(nameOf(x)) + ": " + x.outcome; seen.set(t, (seen.get(t) || 0) + 1);
        });
        const parts = Array.from(seen.entries()).map(([t, k]) => t + (k > 1 ? " (" + num(k) + " entries)" : "") + ".");
        if (ok.length) parts.push("The record marks the " + ok.join(" and ") + " as verified.");
        return parts.join(" ") + " Not re-checked here.";
      }
      case "release":
        return outs.every((o) => o === "released") ? "Result released." : "Release: " + listOf(outs) + ".";
      case "answer": {
        const summary = evs.find((x) => /summary/.test(x.called));
        const rest = evs.filter((x) => x !== summary);
        const parts = [];
        const nums = rest.filter((x) => /number check/.test(x.called)), claims = rest.filter((x) => /claim check/.test(x.called));
        const odd = rest.filter((x) => !nums.includes(x) && !claims.includes(x));
        const short = (o) => o.replace(/; code compares the values$/, "").replace(/^tied to a result field$/, "tied to a result value");
        const tally = (xs) => counted(xs.map((x) => short(x.outcome))).map((t) => { const m = / \(×(\d+)\)$/.exec(t); return (m ? num(+m[1]) : "one") + " " + t.replace(/ \(×\d+\)$/, ""); }).join(", ");
        const second = nums.length && nums.every((x) => /second read/.test(x.called));
        if (nums.length) parts.push((second ? "Second read of " : "Answer checked against the result: ") + many(nums.length, "number") + " (" + tally(nums) + ")" + (claims.length ? ";" : "."));
        if (claims.length) parts.push((nums.length ? "" : "Answer checked against the result: ") + many(claims.length, "claim") + " (" + tally(claims) + ").");
        if (odd.length) parts.push(cap(listOf(odd.map(nameOf))) + ": " + listOf(odd.map((x) => x.outcome)) + ".");
        if (summary) parts.push("Totals: " + summary.outcome + ".");
        return parts.join(" ");
      }
      case "controller": case "data": break;
    }
    // Code gates and anything without a template: the check's name and its recorded result.
    if (e.box === "controller") {
      const stop = evs.find((x) => /run stopped/.test(x.called));
      if (stop) return "Run stopped: " + stop.outcome.replace(/^stopped: /, "") + ".";
      return evs.map((x) => "Code check: " + nameOf(x) + " \u2014 " + x.outcome + ".").join(" ");
    }
    if (e.box === "data") return evs.map((x) => { const m = /^source data check(?:: (.*))?$/.exec(nameOf(x)); return m ? (m[1] ? cap(m[1].replace(/^.*\((.*)\)$/, (_, inner) => inner)) + ": source data checked, " : "Source data checked: ") + x.outcome + "." : cap(nameOf(x)) + ": " + x.outcome + "."; }).join(" ");
    return cap(listOf(evs.map(nameOf))) + ": " + listOf(outs) + ".";
  }

  function tourIndex(run, k) { return run.events.findIndex((e, i, all) => TOUR.steps[k].find(e, i, all)); }

  function fmtTime(s) {
    const m = Math.floor(s / 60), r = s - m * 60;
    return String(m).padStart(2, "0") + ":" + r.toFixed(1).padStart(4, "0");
  }

  return { BOXES, BOX_IDS, KINDS, TIERS, TIER_NOTE, TIER_LABEL, tierLabel, STORIES, RUN_KEYS, EVENT_KEYS, CHAIN, TOUR, tourIndex, badge, tally, handoffs, validateRun, privacyOutcome, fmtTime,
    CHECKS, PASS_OUTCOMES, checkStatus, finalChecks, tokenText, tokenSum, STAGES, STAGE_OF_BOX, beats, stageAt, narrate };
});
