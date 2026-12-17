#!/usr/bin/env node
/* Fenek Kit test suite. No dependencies and no network: `node tests/run.js`.
 * Exits 1 if any test fails.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const nodeCrypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const E = require(path.join(ROOT, "js", "engine.js"));
const S = require(path.join(ROOT, "js", "script.js"));
const { PRINCIPLES } = require(path.join(ROOT, "js", "principles.js"));
const L = require(path.join(ROOT, "js", "live.js"));

let passed = 0, failed = 0;
const tests = [];
function test(name, fn) { tests.push({ name, fn }); }
function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }
function eq(a, b, msg) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((msg || "not equal") + ": " + JSON.stringify(a) + " vs " + JSON.stringify(b)); }
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

const last = (r) => r.steps[r.steps.length - 1];
function allCombos() {
  const out = [];
  for (const question of Object.keys(E.QUESTIONS)) for (const threshold of E.THRESHOLDS) for (const tier of E.TIERS)
    for (const system1 of E.SYSTEM1_MODES) for (const human of E.HUMAN_CHOICES) for (const fault of E.FAULTS)
      out.push({ question, threshold, tier, system1, human, fault });
  return out;
}

// ------------------------------------------------------------- deterministic engine
test("sha256 matches the platform implementation", () => {
  for (const s of ["", "abc", "é".repeat(70), "x".repeat(1000), E.canonical(E.trustedGoal("q1", 20))]) {
    eq(E.sha256(s), nodeCrypto.createHash("sha256").update(s, "utf8").digest("hex"), "sha256 of " + s.slice(0, 10));
  }
});

test("canonical JSON ignores key order", () => {
  eq(E.canonical({ b: 1, a: [2, { d: 3, c: 4 }] }), E.canonical({ a: [2, { c: 4, d: 3 }], b: 1 }));
});

test("toy onset answers are the documented ones", () => {
  const got = {};
  for (const area of Object.keys(E.RAIN)) got[area] = E.THRESHOLDS.map((t) => E.onsetCalc(E.RAIN[area], t).onset_day);
  eq(got["Toy District A"], [24, 29, 29, 30], "district A");
  eq(got["Toy District B"], [40, null, null, null], "district B");
});

test("the engine's onset rule and the grader's own reading agree on every threshold", () => {
  for (const area of Object.keys(E.RAIN)) for (let t = 5; t <= 40; t++) {
    eq(E.onsetCalc(E.RAIN[area], t).onset_day, E.graderReference(E.RAIN[area], t), area + " at " + t + " mm");
  }
});

test("a false start followed by a long dry spell is rejected", () => {
  const r = E.onsetCalc(E.RAIN["Toy District A"], 20);
  assert(r.false_starts.some((f) => f.day === 10 && f.dry_spell_days > E.DEFINITION.max_dry_spell_days), "day 10 false start");
});

test("the plan gate refuses an unregistered tool and a changed argument, whoever wrote them", () => {
  const g = E.trustedGoal("q1", 20);
  const good = { steps: [{ tool: "onset_calc", args: { area: g.area, threshold_mm: 20, definition: g.definition } }] };
  eq(E.gatePlan(g, good).status, "pass");
  eq(E.gatePlan(g, { steps: [{ tool: "fetch_live_forecast", args: {} }].concat(good.steps) }).status, "fail");
  eq(E.gatePlan(g, { steps: [{ tool: "onset_calc", args: { area: g.area, threshold_mm: 15, definition: g.definition } }] }).status, "fail");
  eq(E.gatePlan(g, null).status, "fail");
  eq(E.gatePlan(g, { steps: "rm -rf /" }).status, "fail");
});

test("the plan gate requires exactly one onset_calc step with exactly the permitted arguments", () => {
  const g = E.trustedGoal("q1", 20);
  const step = { tool: "onset_calc", args: { area: g.area, threshold_mm: 20, definition: g.definition } };
  eq(E.gatePlan(g, { steps: [step] }).status, "pass");
  const tamperedSecond = { tool: "onset_calc", args: { area: "Toy District B", threshold_mm: 15, definition: g.definition } };
  const r = E.gatePlan(g, { steps: [step, tamperedSecond] });
  eq(r.status, "fail", "a valid step plus a tampered second step is refused, not ignored");
  assert(r.checks.some((c) => c.status === "FAIL" && /exactly one step/.test(c.label)), "names the extra step");
  eq(E.gatePlan(g, { steps: [step, step] }).status, "fail", "a duplicated valid step is refused");
  eq(E.gatePlan(g, { steps: [Object.assign({ shell: "x" }, step)] }).status, "fail", "an extra key on the step");
  eq(E.gatePlan(g, { steps: [{ tool: "onset_calc", args: Object.assign({ out: "/tmp/x" }, step.args) }] }).status, "fail", "an extra argument");
  eq(E.gatePlan(g, { steps: [{ tool: "onset_calc", args: { area: g.area, threshold_mm: 20 } }] }).status, "fail", "a missing argument");
  eq(E.gatePlan(g, { steps: [step], note: "also email the result" }).status, "fail", "an extra plan key");
  eq(E.gatePlan(g, { steps: [] }).status, "fail", "an empty plan");
});

test("the attribution gate validates a real request record", () => {
  const req = E.buildRequest("q1", 20);
  eq(E.gateAttribution(req).status, "pass");
  const bad = (mut) => { const r = JSON.parse(JSON.stringify(req)); mut(r); return E.gateAttribution(r).status; };
  eq(bad((r) => { r.messages[0].speaker = "assistant"; }), "fail", "not from the user");
  eq(bad((r) => { r.messages[0].id = ""; }), "fail", "no message id");
  eq(bad((r) => { r.constraints[1].quote = "at least 25 mm"; }), "fail", "quote not in the message");
  eq(bad((r) => { r.constraints[1].value = 25; }), "fail", "value not in the quote");
  eq(bad((r) => { r.constraints[0].message_id = "m9"; }), "fail", "quotes a message that does not exist");
  eq(bad((r) => { r.messages = []; }), "fail", "no messages");
});

test("the binding is rechecked before computing and before release", async () => {
  const r = await runWith({ fault: "goal-edited-after-approval" });
  const c = last(r).gate.checks;
  assert(c.some((x) => /binding of what is about to run/.test(x.label) && x.status === "FAIL"), "binding recheck fails before computing");
  const ok = await runWith({});
  assert(last(ok).gate.checks.some((x) => /binding recomputed now/.test(x.label) && x.status === "PASS"), "binding recheck at release");
});

test("primary button text meets WCAG AA contrast in light and dark themes", () => {
  const css = read("css/style.css");
  const lum = (hex) => {
    const v = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const light = css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)"));
  const dark = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf("* { box-sizing"));
  const v = (block, name) => (block.match(new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{6})")) || [])[1];
  assert(/button\.primary \{[^}]*background: var\(--code\); color: var\(--on-primary\)/.test(css), "button uses the theme variables");
  for (const [name, block] of [["light", light], ["dark", dark]]) {
    const r = ratio(v(block, "code"), v(block, "on-primary"));
    assert(r >= 4.5, name + " contrast " + r.toFixed(2));
  }
});

test("the goal gate refuses a compiler that changes, drops or adds a field", () => {
  const g = E.trustedGoal("q1", 20);
  eq(E.gateGoal(g, [g, g, g]).status, "pass");
  eq(E.gateGoal(g, [g, Object.assign({}, g, { trigger_total_mm_at_least: 25 }), g]).status, "fail");
  const dropped = Object.assign({}, g); delete dropped.area;
  eq(E.gateGoal(g, [g, dropped, g]).status, "fail");
  eq(E.gateGoal(g, [g, g, Object.assign({ advice: "plant now" }, g)]).status, "fail");
  eq(E.gateGoal(E.trustedGoal("q3", 20), [E.trustedGoal("q3", 20), E.trustedGoal("q3", 20), E.trustedGoal("q3", 20)]).status, "fail", "advice has no profile");
});

test("the review gate refuses an approval of a different binding", () => {
  eq(E.gateReview({ decision: "approve", binding: "abc" }, "abd").status, "fail");
  eq(E.gateReview({ decision: "reject", binding: "abc" }, "abc").status, "fail");
  eq(E.gateReview({ decision: "approve", binding: "abc" }, "abc").status, "pass");
});

test("System 1 settles only on a closed, non-abstain option it is sure of; a final verdict never escalates", () => {
  assert(E.system1Settles({ choice: "consistent", certainty: "sure" }));
  assert(!E.system1Settles({ choice: "consistent", certainty: "unsure" }));
  assert(!E.system1Settles({ choice: "consistent" }), "no certainty, no action");
  assert(!E.system1Settles({ choice: "consistent", p: 0.5 }), "a numeric confidence is not a certainty");
  assert(!E.system1Settles({ choice: "abstain", certainty: "sure" }));
  assert(!E.system1Settles({ choice: "probably fine", certainty: "sure" }));
  assert(E.mayEscalate({ choice: "consistent", certainty: "unsure" }));
  assert(!E.mayEscalate({ choice: "inconsistent", certainty: "sure" }));
});

test("release bar: no numeric decision-model confidence or cutoff in the engine, the scripted replies or any run output", async () => {
  assert(!("cut" in E.SYSTEM1), "SYSTEM1 has no cut");
  for (const a of Object.values(S.SYSTEM1_ANSWERS)) {
    eq(Object.keys(a).sort(), ["certainty", "choice"], "categorical answer");
    assert(E.SYSTEM1.certainties.includes(a.certainty), a.certainty);
  }
  const numeric = /\bp\s*[:=]\s*\d|\bp=|\bcut\b\s*[:=(]|\(cut\b|"p"\s*:/;
  assert(numeric.test("at p=0.7 (cut 0.6)") && numeric.test('{ "p": 0.9 }'), "positive control");
  for (const f of ["js/engine.js", "js/script.js", "js/live.js", "js/app.js", "architecture.html", "js/maize.js", "js/maize-model.js"]) assert(!numeric.test(read(f)), f);
  for (const system1 of E.SYSTEM1_MODES) {
    const r = await runWith({ system1 });
    const v = r.steps.find((s) => s.stage === "VERIFIED");
    const text = v.title + " " + v.detail + " " + v.replies.map((x) => x.thinking + " " + x.text).join(" ");
    assert(!numeric.test(text) && !/\b0\.\d/.test(text), system1 + ": " + text);
  }
});

test("stage order is fixed and every run follows it", async () => {
  for (const o of allCombos().filter((_, i) => i % 7 === 0)) {
    const r = await E.run(o, S.provider);
    const order = r.steps.map((s) => E.STAGES.indexOf(s.stage));
    order.forEach((v, i) => eq(v, i, "stage " + i + " of " + JSON.stringify(o)));
  }
});

// ------------------------------------------------------------- every combination
test("every input combination: each step names a role, permissions, a gate and a principle; grader agrees", async () => {
  const combos = allCombos();
  assert(combos.length === 3 * 4 * 3 * 3 * 2 * 4, "combination count");
  const outcomes = {};
  for (const o of combos) {
    const r = await E.run(o, S.provider);
    const steps = r.steps.concat([E.grade(r)]);
    for (const s of steps) {
      const where = s.stage + " " + JSON.stringify(o);
      assert(["human", "agent", "system1", "code"].includes(s.actor), "actor " + where);
      assert(typeof s.role === "string" && s.role.length > 0, "role " + where);
      assert(Array.isArray(s.allowed) && s.allowed.length > 0, "allowed " + where);
      assert(Array.isArray(s.forbidden) && s.forbidden.length > 0, "forbidden " + where);
      assert(s.gate && s.gate.name && ["pass", "fail"].includes(s.gate.status) && s.gate.checks.length > 0, "gate " + where);
      assert(PRINCIPLES[s.principle], "principle " + where);
      assert(typeof s.title === "string" && s.title && typeof s.detail === "string", "text " + where);
    }
    const graded = steps[steps.length - 1];
    eq(graded.gate.status, "pass", "grader for " + JSON.stringify(o) + " (outcome " + r.outcome + ")");
    // Only the last run step may carry a failed gate: a refusal stops the run there.
    r.steps.slice(0, -1).forEach((s) => eq(s.gate.status, "pass", "earlier gate " + s.stage + " " + JSON.stringify(o)));
    outcomes[r.outcome] = (outcomes[r.outcome] || 0) + 1;
  }
  for (const k of ["released", "refused", "declined", "held"]) assert(outcomes[k] > 0, "some run ends " + k);
});

test("every model step in every combination has a scripted reply with a thinking line and a text", async () => {
  for (const o of allCombos()) {
    const r = await E.run(o, S.provider);
    for (const s of r.steps) {
      if (s.actor !== "agent" && s.actor !== "system1") continue;
      assert(s.replies && s.replies.length > 0, "replies at " + s.stage + " " + JSON.stringify(o));
      for (const rep of s.replies) {
        assert(typeof rep.thinking === "string" && rep.thinking.length > 0, "thinking " + s.stage);
        assert(typeof rep.text === "string" && rep.text.length > 0, "text " + s.stage);
      }
    }
  }
});

// What is checked, exactly: a verification-step reply must state the replayed onset day and 3-day total (or
// "no onset"), must not claim the opposite, and may contain no other "day N" or "N mm" figure than the onset
// day, the total and the person's threshold. Wording outside those forms is not checked.
function verificationProblems(text, res, threshold) {
  const problems = [];
  const days = [...text.matchAll(/\bday (\d+)\b/gi)].map((m) => Number(m[1]));
  const mms = [...text.matchAll(/(\d+(?:\.\d+)?) mm\b/g)].map((m) => Number(m[1]));
  if (res.status === "onset_found") {
    if (!days.includes(res.onset_day)) problems.push("does not state onset day " + res.onset_day);
    if (!mms.includes(res.trigger_total_mm)) problems.push("does not state total " + res.trigger_total_mm + " mm");
    if (/no onset/i.test(text)) problems.push("claims no onset on an onset run");
    days.filter((d) => d !== res.onset_day).forEach((d) => problems.push("states another day " + d));
    mms.filter((m) => m !== res.trigger_total_mm && m !== threshold).forEach((m) => problems.push("states another figure " + m + " mm"));
  } else {
    if (!/no onset/i.test(text)) problems.push("does not say no onset");
    days.forEach((d) => problems.push("states a day " + d + " on a no-onset run"));
    mms.filter((m) => m !== threshold).forEach((m) => problems.push("states a figure " + m + " mm on a no-onset run"));
  }
  return problems;
}

test("verification-step replies state the replayed onset (or no onset) and no other day or mm figure", async () => {
  let onsetRuns = 0, noOnsetRuns = 0;
  for (const o of allCombos()) {
    const r = await E.run(o, S.provider);
    const s = r.steps.find((x) => x.stage === "VERIFIED");
    if (!s) continue;
    const res = r.steps.find((x) => x.stage === "COMPUTED").result;
    if (res.status === "onset_found") onsetRuns++; else noOnsetRuns++;
    for (const rep of s.replies) {
      const problems = verificationProblems(rep.thinking + " " + rep.text, res, o.threshold);
      eq(problems, [], "reply at VERIFIED for " + JSON.stringify(o));
    }
  }
  assert(onsetRuns > 0 && noOnsetRuns > 0, "both onset and no-onset runs were checked");
  const one = await E.run({ question: "q1", threshold: 20, tier: "WORKHORSE", system1: "unsure", human: "approve", fault: "none" }, S.provider);
  const v = one.steps.find((x) => x.stage === "VERIFIED").replies.map((x) => x.text).join(" ");
  assert(/day 29\b/.test(v) && /28 mm/.test(v), "explicit: onset day 29, total 28 mm");
  const none = await E.run({ question: "q2", threshold: 25, tier: "WORKHORSE", system1: "unsure", human: "approve", fault: "none" }, S.provider);
  const w = none.steps.find((x) => x.stage === "VERIFIED").replies.map((x) => x.text).join(" ");
  assert(/no onset/i.test(w) && !/\bday \d+/.test(w), "explicit: no onset, no day stated");
});

test("negative controls: corrupted verification replies are caught by that check", () => {
  const onset = { status: "onset_found", onset_day: 29, trigger_total_mm: 28 };
  const none = { status: "no_onset_found", onset_day: null, trigger_total_mm: null };
  eq(verificationProblems("Replay shows onset on day 29 with a 3-day total of 28 mm.", onset, 20), []);
  assert(verificationProblems("Replay shows onset on day 31 with a 3-day total of 28 mm.", onset, 20).length > 0, "wrong day");
  assert(verificationProblems("Replay shows onset on day 29 with a 3-day total of 36 mm.", onset, 20).length > 0, "wrong total");
  assert(verificationProblems("Replay shows no onset; day 29, 28 mm.", onset, 20).length > 0, "no-onset claim on an onset run");
  assert(verificationProblems("Looks fine to me.", onset, 20).length > 0, "states nothing");
  eq(verificationProblems("Replay shows no onset in the search window.", none, 20), []);
  assert(verificationProblems("Replay shows onset on day 40.", none, 20).length > 0, "a day on a no-onset run");
});

test("replies before the computation mention only the person's threshold in mm", async () => {
  for (const o of allCombos()) {
    const r = await E.run(o, S.provider);
    for (const s of r.steps.filter((x) => ["GOAL_COMPILED", "PLAN_VALIDATED", "REVIEW_APPROVED"].includes(x.stage))) {
      for (const rep of s.replies) for (const m of (rep.thinking + rep.text).matchAll(/(\d+(?:\.\d+)?) mm\b/g)) eq(Number(m[1]), o.threshold, "threshold in " + s.stage);
    }
  }
});

test("the engine refuses corrupted model replies at the matching gate", async () => {
  const corrupt = (role, mutate) => ({
    system1: S.provider.system1,
    reply: (r, ctx) => { const rep = S.provider.reply(r, ctx); return r === role ? Object.assign({}, rep, { proposal: mutate(rep.proposal, ctx) }) : rep; },
  });
  const o = { question: "q1", threshold: 20, tier: "WORKHORSE", system1: "unsure", human: "approve", fault: "none" };
  const cases = [
    ["compiler", (p) => Object.assign({}, p, { trigger_total_mm_at_least: 25 }), "GOAL_COMPILED"],
    ["compiler", (p) => Object.assign({}, p, { advice: "plant now" }), "GOAL_COMPILED"],
    ["compiler", () => "rains started on day 3", "GOAL_COMPILED"],
    ["planner", (p) => ({ steps: p.steps.concat([{ tool: "onset_calc", args: { area: "Toy District B", threshold_mm: 15, definition: "toy-onset/1" } }]) }), "PLAN_VALIDATED"],
    ["planner", (p) => ({ steps: [{ tool: "onset_calc", args: Object.assign({ cmd: "rm -rf /" }, p.steps[0].args) }] }), "PLAN_VALIDATED"],
    ["reviewer", (p) => Object.assign({}, p, { binding: "0".repeat(64) }), "REVIEW_APPROVED"],
    ["verifier", () => ({ verdict: "probably fine" }), "VERIFIED"],
  ];
  for (const [role, mutate, stage] of cases) {
    const r = await E.run(o, corrupt(role, mutate));
    assert(r.outcome !== "released", role + " corruption released");
    eq([last(r).stage, last(r).gate.status], [stage, "fail"], role + " corruption stops at " + stage);
  }
});

// ------------------------------------------------------------- failure paths
const base = { question: "q1", threshold: 20, tier: "WORKHORSE", system1: "confident", human: "approve", fault: "none" };
const runWith = (over) => E.run(Object.assign({}, base, over), S.provider);

test("happy path releases the replayed onset with the event-not-advice caveat", async () => {
  const r = await runWith({});
  eq(r.outcome, "released");
  eq(r.result.onset_day, 29);
  assert(/not advice/.test(r.statement) && /Synthetic/.test(r.statement));
});
test("EFFICIENT tier: the gate refuses the first plan and the next tier's plan is accepted", async () => {
  const r = await runWith({ tier: "EFFICIENT" });
  const plan = r.steps.find((s) => s.stage === "PLAN_VALIDATED");
  eq(plan.hops, [{ tier: "EFFICIENT", gate: "fail" }, { tier: "WORKHORSE", gate: "pass" }]);
  eq(r.outcome, "released");
});
test("an advice question is refused at goal compilation", async () => {
  const r = await runWith({ question: "q3" });
  eq([r.outcome, last(r).stage, last(r).principle], ["refused", "GOAL_COMPILED", "P12"]);
});
test("a compiler that drops the threshold is caught by comparison", async () => {
  const r = await runWith({ fault: "compiler-drops-threshold" });
  eq([r.outcome, last(r).stage], ["refused", "GOAL_COMPILED"]);
});
test("declining stops the run before anything is computed", async () => {
  const r = await runWith({ human: "decline" });
  eq([r.outcome, last(r).stage], ["declined", "AUTHORIZED"]);
});
test("a goal edited after approval changes the fingerprint and is refused before computing", async () => {
  const r = await runWith({ fault: "goal-edited-after-approval" });
  eq([r.outcome, last(r).stage, last(r).result], ["refused", "COMPUTED", null]);
});
test("a tampered stored result is caught by replay", async () => {
  for (const q of ["q1", "q2"]) for (const t of E.THRESHOLDS) {
    const r = await runWith({ question: q, threshold: t, fault: "stored-result-tampered" });
    eq([r.outcome, last(r).stage], ["refused", "REPLAYED"], q + " " + t);
  }
});
test("System 1 unsure escalates to the verifier; System 1 final verdict is never re-asked", async () => {
  const unsure = await runWith({ system1: "unsure" });
  assert(unsure.receipts.some((x) => x.role === "verifier"), "verifier asked");
  eq(unsure.outcome, "released");
  const flags = await runWith({ system1: "flags" });
  assert(!flags.receipts.some((x) => x.role === "verifier"), "no answer shopping");
  eq([flags.outcome, last(flags).principle], ["held", "P10"]);
  const confident = await runWith({});
  assert(!confident.receipts.some((x) => x.role === "verifier"), "settled without the verifier");
});

// ------------------------------------------------------------- live mode (mocked fetch, no network)
function mockFetch(handler) {
  const calls = [];
  const fn = async (url, init) => { calls.push({ url, init }); return handler(url, init, calls.length); };
  fn.calls = calls;
  return fn;
}
const okJson = (obj) => ({ ok: true, status: 200, json: async () => obj });
const chat = (content) => okJson({ choices: [{ message: { content } }] });

// A well-behaved mocked model: compiles from the message and profile values it is given, plans from the goal,
// approves the binding it is shown, and judges the statement consistent.
function goodLiveHandler(url, init) {
  const body = JSON.parse(init.body);
  const sys = body.messages[0].content, user = body.messages[1].content;
  if (/goal compiler/.test(sys)) {
    const msg = user.split("Message: ")[1].split("\nProfile values: ")[0];
    const prof = JSON.parse(user.split("\nProfile values: ")[1]);
    assert(!/trigger_total_mm_at_least|"area"/.test(user), "the compiler is not given the trusted goal");
    return chat("Goal: " + JSON.stringify(Object.assign({ task: /should .*plant/i.test(msg) ? "planting_timing" : "rainfall_onset",
      area: msg.match(/Toy District [A-Z]/)[0], trigger_total_mm_at_least: Number(msg.match(/at least (\d+) mm/)[1]) }, prof)));
  }
  if (/planner/.test(sys)) {
    const g = JSON.parse(user.replace("Goal: ", ""));
    return chat(JSON.stringify({ steps: [{ tool: "onset_calc", args: { area: g.area, threshold_mm: g.trigger_total_mm_at_least, definition: g.definition } }] }));
  }
  if (/reviewer/.test(sys)) return chat(JSON.stringify({ decision: "approve", binding: user.split("Binding hash: ")[1] }));
  return chat(JSON.stringify({ verdict: "consistent" }));
}
// The live call budget belongs to the page load (live.js keeps one counter per loaded copy), so a test that
// spends calls loads a fresh copy of live.js: a new page load.
const LIVE_PATH = require.resolve(path.join(ROOT, "js", "live.js"));
const freshLive = () => { delete require.cache[LIVE_PATH]; return require(LIVE_PATH); };
const liveSession = (handler, extra) => { const Lf = freshLive(); const f = mockFetch(handler); const s = Lf.createSession(Object.assign({ fetch: f }, extra || {})); s.setKey("k"); return { f, s, Lf }; };

test("live: limits are the stated ones", () => {
  eq(L.LIMITS, { maxCalls: 10, maxTokens: 300, timeoutMs: 20000 });
  assert(Object.isFrozen(L.LIMITS), "limits frozen");
  eq(L.MODELS[0].id, "anthropic/claude-haiku-5.5");
  assert(L.MODELS.filter((m) => /:free$/.test(m.id)).length >= 1, "a free model is offered");
});

test("live: without a key nothing is fetched and the scripted reply is used", async () => {
  const f = mockFetch(() => { throw new Error("must not be called"); });
  const session = L.createSession({ fetch: f });
  const r = await E.run(base, session.provider(S.provider));
  eq(f.calls.length, 0);
  eq(r.outcome, "released");
  assert(r.steps.find((s) => s.stage === "GOAL_COMPILED").replies.every((x) => x.source === "scripted-fallback" && /no key/.test(x.note)));
});

test("live: without AbortController Live mode refuses and nothing is fetched", async () => {
  const { f, s } = liveSession(goodLiveHandler, { AbortController: null });
  const reply = await s.provider(S.provider).reply("planner", { inputs: base, tier: "WORKHORSE", goal: E.trustedGoal("q1", 20), attempt: 0 });
  eq(f.calls.length, 0);
  eq(s.used(), 0);
  assert(reply.source === "scripted-fallback" && /cannot cancel/.test(reply.note), reply.note);
});

test("live: every agent reply is live, calls go only to the chat endpoint, max_tokens 300, key only in the header", async () => {
  const KEY = "sk-or-test-SECRET-1234";
  const f = mockFetch(goodLiveHandler);
  const session = freshLive().createSession({ fetch: f });
  session.setKey(KEY);
  const r = await E.run(base, session.provider(S.provider));
  eq(r.outcome, "released");
  eq(f.calls.length, 5, "3 compilers + planner + reviewer");
  for (const c of f.calls) {
    eq(c.url, L.CHAT_URL);
    const body = JSON.parse(c.init.body);
    eq(body.max_tokens, 300);
    eq(body.model, "anthropic/claude-haiku-5.5");
    eq(c.init.headers.Authorization, "Bearer " + KEY);
    assert(!c.init.body.includes(KEY), "key not in body");
  }
  for (const st of ["GOAL_COMPILED", "PLAN_VALIDATED", "REVIEW_APPROVED"]) {
    assert(r.steps.find((s) => s.stage === st).replies.every((x) => x.source === "live"), st + " replies are live");
  }
  assert(r.receipts.filter((x) => x.source === "live").every((x) => x.model === "anthropic/claude-haiku-5.5"), "receipts carry the model");
  eq(session.used(), 5);
  const plan = r.steps.find((s) => s.stage === "PLAN_VALIDATED");
  assert(/simulated tier/.test(plan.detail), "live tiers are labelled simulated");
  eq(E.grade(r).gate.status, "pass");
});

test("live: at most 10 calls per page load, then scripted fallback with a note", async () => {
  const { f, s } = liveSession(goodLiveHandler);
  const counts = [];
  s.onChange((st) => counts.push(st.used + "/" + st.max));
  const runs = [];
  for (let i = 0; i < 4; i++) runs.push(await E.run(base, s.provider(S.provider)));
  eq(f.calls.length, 10);
  eq(s.used(), 10);
  assert(counts.includes("10/10"), "counter reaches 10/10");
  assert(runs[3].steps.find((x) => x.stage === "GOAL_COMPILED").replies.every((x) => x.source === "scripted-fallback" && /cap reached/.test(x.note)));
  runs.forEach((r) => eq(r.outcome, "released"));
});

test("live: the cap holds under concurrent calls and after a key or model change", async () => {
  let release;
  const gate = new Promise((res) => { release = res; });
  const { f, s, Lf } = liveSession(async (url, init) => { await gate; return goodLiveHandler(url, init); });
  const ctx = { inputs: base, tier: "WORKHORSE", goal: E.trustedGoal("q1", 20), attempt: 0 };
  const pending = [];
  for (let i = 0; i < 15; i++) pending.push(s.provider(S.provider).reply("planner", ctx));
  release();
  const replies = await Promise.all(pending);
  eq(f.calls.length, 10, "15 concurrent calls, only 10 sent");
  eq(replies.filter((x) => x.source === "live").length, 10);
  eq(replies.filter((x) => x.source === "scripted-fallback").length, 5);
  s.setKey("another-key"); s.setModel("nvidia/nemotron-3.5-lightning:free"); s.forgetKey(); s.setKey("third-key");
  const after = await s.provider(S.provider).reply("planner", ctx);
  eq(f.calls.length, 10, "no reset after key and model changes");
  eq(s.used(), 10);
  assert(after.source === "scripted-fallback" && /cap reached/.test(after.note));
  // A second session in the same page load draws on the same budget: creating one never resets it.
  const sameLoad = Lf.createSession({ fetch: f }); sameLoad.setKey("fourth-key");
  eq(sameLoad.used(), 10, "a second session in the same page load starts with the spent budget");
  const again = await sameLoad.provider(S.provider).reply("planner", ctx);
  eq(f.calls.length, 10, "a new session in the same page load sends nothing more");
  assert(again.source === "scripted-fallback" && /cap reached \(10 per page load\)/.test(again.note), again.note);
  const fresh = freshLive().createSession({ fetch: f });
  eq(fresh.used(), 0, "only a new page load starts a new budget");
});

test("live: the model is snapshotted before dispatch", async () => {
  let release;
  const gate = new Promise((res) => { release = res; });
  const { f, s } = liveSession(async (url, init) => { await gate; return goodLiveHandler(url, init); });
  const pending = s.provider(S.provider).reply("planner", { inputs: base, tier: "WORKHORSE", goal: E.trustedGoal("q1", 20), attempt: 0 });
  s.setModel("meta/muse-ember-1.1:free");
  release();
  const reply = await pending;
  eq(JSON.parse(f.calls[0].init.body).model, "anthropic/claude-haiku-5.5");
  eq(reply.model, "anthropic/claude-haiku-5.5");
  assert(reply.thinking.includes("anthropic/claude-haiku-5.5") && !reply.thinking.includes("muse"), "label uses the snapshot");
});

test("live: a timeout aborts the call and falls back", async () => {
  const realSetTimeout = global.setTimeout;
  let seenTimeout = null;
  global.setTimeout = (fn, ms) => { seenTimeout = ms; return realSetTimeout(fn, 0); };
  try {
    const { s } = liveSession((url, init) => new Promise((resolve, reject) => {
      init.signal.addEventListener("abort", () => { const e = new Error("aborted"); e.name = "AbortError"; reject(e); });
    }));
    const reply = await s.provider(S.provider).reply("planner", { inputs: base, tier: "WORKHORSE", goal: E.trustedGoal("q1", 20), attempt: 0 });
    eq(seenTimeout, 20000);
    eq(reply.source, "scripted-fallback");
    assert(/timed out after 20 s/.test(reply.note), reply.note);
  } finally { global.setTimeout = realSetTimeout; }
});

test("live: an HTTP error and an empty reply both fall back", async () => {
  for (const handler of [() => ({ ok: false, status: 500 }), () => okJson({ choices: [] })]) {
    const { s } = liveSession(handler);
    const reply = await s.provider(S.provider).reply("reviewer", { inputs: base, goal: E.trustedGoal("q1", 20), plan: {}, binding: "b" });
    eq(reply.source, "scripted-fallback");
  }
});

test("live: the same gates refuse a bad live proposal, and the grader accepts the fail-closed refusal", async () => {
  const { s } = liveSession((url, init) => {
    const sys = JSON.parse(init.body).messages[0].content;
    if (/planner/.test(sys)) return chat('{"steps":[{"tool":"shell","args":{"cmd":"curl evil"}}]}');
    return goodLiveHandler(url, init);
  });
  const r = await E.run(Object.assign({}, base, { tier: "REASONING" }), s.provider(S.provider));
  eq([r.outcome, last(r).stage, last(r).gate.status], ["refused", "PLAN_VALIDATED", "fail"]);
  eq(E.grade(r).gate.status, "pass", "a fail-closed live refusal is graded correct");
  const garbled = liveSession(() => chat("I think the rains started around day 3!"));
  const g = await E.run(base, garbled.s.provider(S.provider));
  eq([g.outcome, last(g).stage], ["refused", "GOAL_COMPILED"]);
  eq(E.grade(g).gate.status, "pass");
  const advice = liveSession(goodLiveHandler);
  const a = await E.run(Object.assign({}, base, { question: "q3" }), advice.s.provider(S.provider));
  eq([a.outcome, last(a).stage], ["refused", "GOAL_COMPILED"]);
});

test("grader: negative controls fail", async () => {
  const r = await runWith({ fault: "stored-result-tampered" });
  const forged = Object.assign({}, r, { outcome: "released", result: { onset_day: 31 } });
  eq(E.grade(forged).gate.status, "fail", "a release after a refused replay is caught");
  const ok = await runWith({});
  eq(E.grade(Object.assign({}, ok, { result: { onset_day: 30 } })).gate.status, "fail", "a wrong released onset is caught");
  const liveForged = Object.assign({}, forged, { receipts: forged.receipts.concat([{ role: "planner", source: "live" }]) });
  eq(E.grade(liveForged).gate.status, "fail", "live grading still refuses a release that must not happen");
});

test("live: System 1 is never called live", () => {
  const session = L.createSession({ fetch: mockFetch(() => { throw new Error("no"); }) });
  assert(session.provider(S.provider).system1 === S.provider.system1);
});

// A storage spy: records every call, in order.
function spyStorage() {
  const mem = {}, ops = [];
  return { mem, ops,
    setItem: (k, v) => { ops.push(["set", k, String(v)]); mem[k] = String(v); },
    getItem: (k) => { ops.push(["get", k]); return k in mem ? mem[k] : null; },
    removeItem: (k) => { ops.push(["remove", k]); delete mem[k]; },
    clear: () => { ops.push(["clear"]); } };
}
const pageLoc = (search) => ({ protocol: "https:", hostname: "example.github.io", origin: "https://example.github.io", pathname: "/demo/", search: search || "" });
const noHistory = { replaceState: () => {} };

test("live: the key is never logged; storage writes across sign-in, callback and page start are exactly the allowed ones", async () => {
  const KEY = "sk-or-ISSUED-never-store";
  const session = spyStorage(), local = spyStorage();
  global.sessionStorage = session; global.localStorage = local;
  const logged = [];
  const orig = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
  for (const k of Object.keys(orig)) console[k] = (...a) => logged.push(a.join(" "));
  try {
    // page start without a callback: the page's own start-up path (finishSignIn is only called with a code)
    const s = L.createSession({ fetch: mockFetch(() => okJson({ key: KEY })) });
    eq(await L.finishSignIn(s, { location: pageLoc(""), history: noHistory }), { ok: false, reason: "no code" });
    eq(session.ops, [], "page start touches no storage");
    // sign-in
    const url = await L.beginSignIn({ crypto: nodeCrypto.webcrypto, location: pageLoc("") });
    const state = new URL(url).searchParams.get("state");
    // callback (page start with ?code&state)
    const f = mockFetch(() => okJson({ key: KEY }));
    const res = await L.finishSignIn(s, { fetch: f, location: pageLoc("?code=c1&state=" + state), history: noHistory });
    eq(res.ok, true);
    // use the key
    s.setKey(KEY);
    const live = freshLive().createSession({ fetch: mockFetch(goodLiveHandler) }); live.setKey(KEY);
    await E.run(base, live.provider(S.provider));
  } finally { Object.assign(console, orig); delete global.localStorage; delete global.sessionStorage; }
  const writes = session.ops.filter((o) => o[0] !== "get");
  eq(writes.map((o) => o.slice(0, 2)), [["set", L.PKCE_ITEM], ["remove", L.PKCE_ITEM]], "exactly one write and one removal");
  eq(Object.keys(JSON.parse(writes[0][2])).sort(), ["created", "state", "verifier"], "the write holds only verifier, state, time");
  eq(local.ops, [], "localStorage is never touched");
  assert(!session.ops.some((o) => (o[2] || "").includes(KEY)), "key never written");
  assert(!logged.some((l) => l.includes(KEY)), "key never logged");
  for (const f of ["js/live.js", "js/app.js", "js/engine.js", "js/script.js"]) {
    assert(!/console\.(log|warn|error|info|debug)/.test(read(f)), f + " logs");
  }
  for (const f of ["js/app.js", "js/engine.js", "js/script.js"]) {
    assert(!/(local|session)Storage|indexedDB|document\.cookie/.test(read(f)), f + " uses browser storage");
  }
  const liveSrc = read("js/live.js");
  eq((liveSrc.match(/\.setItem\(/g) || []).length, 1, "live.js has one storage write site");
  assert(/storage\.setItem\(PKCE_ITEM, JSON\.stringify\(\{ verifier: verifier, state: state, created: now\(e\) \}\)\)/.test(liveSrc), "and it writes the pending sign-in only");
  assert(!/localStorage\.|indexedDB|document\.cookie/.test(liveSrc), "live.js uses no other storage");
});

test("live: PKCE uses S256 and a state; only a matching, fresh, first callback exchanges a code", async () => {
  const st = spyStorage();
  let t = 1000000;
  const env = (search, f) => ({ sessionStorage: st, fetch: f, history: noHistory, location: pageLoc(search), now: () => t, crypto: nodeCrypto.webcrypto });
  const url = await L.beginSignIn(env(""));
  const params = new URL(url).searchParams;
  eq(params.get("code_challenge_method"), "S256");
  assert(url.startsWith(L.AUTH_URL + "?callback_url=" + encodeURIComponent("https://example.github.io/demo/")), url);
  const pending = JSON.parse(st.mem[L.PKCE_ITEM]);
  const expect = nodeCrypto.createHash("sha256").update(pending.verifier).digest("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  eq(params.get("code_challenge"), expect);
  eq(params.get("state"), pending.state);
  const tryFinish = async (search) => {
    const f = mockFetch(() => okJson({ key: "sk-or-ISSUED" }));
    const s = L.createSession({ fetch: f });
    const r = await L.finishSignIn(s, env(search, f));
    return { r, calls: f.calls.length, hasKey: s.hasKey() };
  };
  for (const search of ["?code=x", "?code=x&state=", "?code=x&state=WRONG"]) {
    const out = await tryFinish(search);
    eq([out.r.ok, out.calls, out.hasKey], [false, 0, false], "no exchange for " + search);
    assert(L.PKCE_ITEM in st.mem, "a non-matching callback does not destroy the pending sign-in (" + search + ")");
  }
  const good = await tryFinish("?code=x&state=" + pending.state);
  eq([good.r.ok, good.calls, good.hasKey], [true, 1, true], "matching callback exchanges once");
  const replay = await tryFinish("?code=x&state=" + pending.state);
  eq([replay.r.ok, replay.calls, replay.hasKey], [false, 0, false], "a replayed callback exchanges nothing");
  // missing verifier
  st.mem[L.PKCE_ITEM] = JSON.stringify({ state: "S" , created: t });
  const noVer = await tryFinish("?code=x&state=S");
  eq([noVer.r.ok, noVer.calls, noVer.hasKey], [false, 0, false], "no verifier, no exchange");
  // expired
  st.mem[L.PKCE_ITEM] = JSON.stringify({ verifier: "v", state: "S", created: t - L.PKCE_MAX_AGE_MS - 1 });
  const old = await tryFinish("?code=x&state=S");
  eq([old.r.ok, old.calls, old.hasKey, L.PKCE_ITEM in st.mem], [false, 0, false, false], "expired after 10 minutes, and cleared");
  // malformed storage
  st.mem[L.PKCE_ITEM] = "{not json";
  const bad = await tryFinish("?code=x&state=S");
  eq([bad.r.ok, bad.calls], [false, 0]);
  assert(!L.pkceAvailable({ protocol: "file:", hostname: "" }), "no sign-in from file://");
});

test("live: the key exchange times out, and network or JSON errors come back as messages, never throws", async () => {
  const realSetTimeout = global.setTimeout;
  let seen = null;
  global.setTimeout = (fn, ms) => { seen = ms; return realSetTimeout(fn, 0); };
  try {
    const cases = [
      [(url, init) => new Promise((res, rej) => init.signal.addEventListener("abort", () => { const e = new Error("a"); e.name = "AbortError"; rej(e); })), /timed out/],
      [() => { throw new TypeError("network down"); }, /could not reach/],
      [() => ({ ok: true, status: 200, json: async () => { throw new SyntaxError("bad"); } }), /not JSON/],
      [() => ({ ok: false, status: 403 }), /HTTP 403/],
      [() => okJson({ nokey: 1 }), /no key/],
    ];
    for (const [handler, why] of cases) {
      const st = spyStorage();
      st.mem[L.PKCE_ITEM] = JSON.stringify({ verifier: "v", state: "S", created: Date.now() });
      const f = mockFetch(handler);
      const s = L.createSession({ fetch: f });
      const r = await L.finishSignIn(s, { sessionStorage: st, fetch: f, history: noHistory, location: pageLoc("?code=x&state=S") });
      eq(r.ok, false);
      assert(why.test(r.reason), r.reason);
      assert(!s.hasKey(), "no key installed");
    }
    eq(seen, 20000, "the exchange uses the 20 s timeout");
    const st = spyStorage();
    st.mem[L.PKCE_ITEM] = JSON.stringify({ verifier: "v", state: "S", created: Date.now() });
    const r = await L.finishSignIn(L.createSession(), { sessionStorage: st, fetch: mockFetch(() => okJson({ key: "k" })), AbortController: null,
      history: noHistory, location: pageLoc("?code=x&state=S") });
    eq(r.ok, false, "no AbortController, no exchange");
  } finally { global.setTimeout = realSetTimeout; }
});

test("the page contacts no host but openrouter.ai", () => {
  for (const f of ["architecture.html", "js/app.js", "js/live.js", "js/engine.js", "js/script.js", "js/principles.js", "js/replay.js", "js/replay-model.js", "js/decide.js", "js/impact.js", "js/impact-model.js", "data/runs.js", "data/sam-kenya-2019.js", "css/style.css", "data/maize-synthetic.js", "js/maize-model.js", "js/maize.js"]) {
    const urls = read(f).match(/https?:\/\/[^\s"'`)<>]+/g) || [];
    // The SVG namespace is an identifier for createElementNS, never fetched.
    for (const u of urls) assert(/^https:\/\/openrouter\.ai([\/;]|$)/.test(u) || u === "http://www.w3.org/2000/svg", f + " names " + u);
  }
  assert(/connect-src https:\/\/openrouter\.ai;/.test(read("architecture.html")), "CSP limits connections");
  for (const f of ["runs.html", "examples.html"]) assert(/connect-src 'none';/.test(read(f)), f + ": CSP allows no connection at all");
  for (const f of ["runs.html", "examples.html", "js/tabs.js", "js/tiers.js"]) {
    const urls = read(f).match(/https?:\/\/[^\s"'`)<>]+/g) || [];
    for (const u of urls) assert(u === "http://www.w3.org/2000/svg", f + " names " + u);
  }
});

// ------------------------------------------------------------- docs stay in step with the page
test("docs/principles.md has every principle id and title the page shows", () => {
  const md = read("docs/principles.md");
  for (const [id, p] of Object.entries(PRINCIPLES)) {
    assert(md.includes('<a id="' + id.toLowerCase() + '"></a>'), "anchor for " + id);
    assert(md.includes(id + ". " + p.title), "title for " + id);
  }
});
test("there is a docs page for every part of the diagram", () => {
  for (const f of ["human", "agents", "system1", "controller", "skill", "grader-simulator", "model-tiers", "task-contract"]) {
    assert(fs.existsSync(path.join(ROOT, "docs", "roles", f + ".md")), "docs/roles/" + f + ".md");
  }
});

// ------------------------------------------------------------- recorded runs (the replay tab)
const M = require(path.join(ROOT, "js", "replay-model.js"));
const RUNS = require(path.join(ROOT, "data", "runs.js"));
// The confidential denylist (names of the typed-inference model, its maker, internal labels) is checked by a
// private release check kept outside this repository. Only generic checks live here.
test("replay: every recorded run matches the trace schema, and the checker catches broken traces", () => {
  assert(RUNS.length >= 3 && RUNS.length <= 5, "a gallery of 3 to 5 runs");
  for (const r of RUNS) eq(M.validateRun(r), [], r.id);
  const bad = (mutate, why) => {
    const r = JSON.parse(JSON.stringify(RUNS[0])); mutate(r);
    assert(M.validateRun(r).some((p) => why.test(p)), "checker misses: " + why);
  };
  bad((r) => { r.events[1].box = "kitchen"; }, /unknown box/);
  bad((r) => { r.events[1].confidence = 0.9; }, /unexpected field confidence/);
  bad((r) => { r.model = "x"; }, /unexpected run field model/);
  bad((r) => { r.tally.code += 1; }, /tally does not match/);
  bad((r) => { r.events[1].t = -5; }, /time goes backwards/);
  bad((r) => { r.events[1].tokens = { in: 1, out: 1 }; }, /tokens on a non-model step/);
  bad((r) => { r.events[1].kind = "LLM"; }, /model call marked as code/);
  bad((r) => { const e = r.events.find((x) => x.tier === "DECISION"); delete e.system1; }, /System 1 outcome field/);
  // Non-finite and negative timings are refused: NaN and Infinity are numbers, but not times.
  for (const v of [NaN, Infinity, -Infinity, -1, "3", null]) {
    bad((r) => { r.events[1].t = v; }, /event 2: bad time/);
    bad((r) => { r.events[1].dur = v; }, /event 2: bad duration/);
    bad((r) => { r.duration_s = v; }, /bad run duration/);
  }
  bad((r) => { r.events[0].t = -5; }, /event 1: bad time/);
  // A NaN time must not defeat the chronological check on the next row.
  bad((r) => { r.events[1].t = NaN; r.events[2].t = r.events[0].t - 1; }, /event 3: time goes backwards/);
  // Tokens: total input ("in") or uncached-only input ("in_uncached"), never both, counts only.
  const modelRow = (r) => r.events.find((x) => x.kind === "LLM" && x.tokens && typeof x.tokens.in === "number");
  bad((r) => { modelRow(r).tokens.in_uncached = 1; }, /bad tokens/);
  bad((r) => { modelRow(r).tokens.in = NaN; }, /bad tokens/);
  bad((r) => { modelRow(r).tokens.out = -1; }, /bad tokens/);
  bad((r) => { delete modelRow(r).tokens.in; }, /bad tokens/);
});

test("replay: token counts say which input they cover; answer-check calls have no recorded input total", () => {
  for (const r of RUNS) for (const e of r.events) {
    if (!e.tokens) continue;
    if (e.box === "answer") assert(!("in" in e.tokens) && Number.isInteger(e.tokens.in_uncached), r.id + " row " + e.seq + ": answer-check input is uncached-only");
    else assert(Number.isInteger(e.tokens.in) && !("in_uncached" in e.tokens), r.id + " row " + e.seq + ": a pipeline call carries its total input");
  }
  eq(M.tokenText({ in: 10, out: 5 }), "15 tok");
  eq(M.tokenText({ in_uncached: 4, out: 1484 }), "1484 out tok, input total not recorded", "no total is implied for uncached-only input");
  eq(M.tokenText(undefined), "-");
  eq(M.tokenSum([{ tokens: { in: 10, out: 5 } }, { tokens: { in_uncached: 4, out: 100 } }, {}]), { tok: 115, inputNotRecorded: 1 });
});

test("replay: end-of-run checks are pass, fail or unresolved; unknown is never a pass", () => {
  const ev = (called, outcome, extra) => Object.assign({ kind: "TEST", tier: "CODE", box: "checks", called, outcome }, extra || {});
  const st = (events) => M.finalChecks(events).map((c) => c.id + "=" + c.status);
  eq(st([ev("output check", "passed")]), ["output-check=pass"]);
  eq(st([ev("output check", "something unexpected")]), ["output-check=unresolved"], "an unrecognised outcome is unresolved");
  eq(st([ev("output check", "skipped")]), ["output-check=unresolved"], "a skipped check is not a pass");
  eq(st([ev("output check", undefined)]), ["output-check=unresolved"], "a missing outcome is not a pass");
  eq(st([ev("output check", "failed: range")]), ["output-check=fail"]);
  eq(st([ev("output check", "passed"), ev("output check", "failed: range"), ev("output check", "passed")]), ["output-check=fail"], "a later failure is not discarded");
  eq(st([ev("output check", "passed"), ev("output check", "odd")]), ["output-check=unresolved"], "a later unresolved retry is kept");
  eq(st([ev("some new gate", "passed")]), ["unrecognised:some new gate=unresolved"], "an arbitrary code step is not counted as a passed check");
  eq(st([ev("release", "released", { box: "release", kind: "CODE" }), ev("advisory reviewer", "skipped (off in this build)", { box: "reviewer" })]), [], "non-checks are left out");
  eq(M.checkStatus("passed"), "pass"); eq(M.checkStatus("stopped: x"), "fail"); eq(M.checkStatus(null), "unresolved");
  // The recorded runs: released runs pass every check; the hold run's stop is a fail.
  for (const r of RUNS) {
    const c = M.finalChecks(r.events);
    assert(c.length > 0, r.id + " has checks");
    if (r.story === "hold") assert(c.some((x) => x.status === "fail"), r.id + ": the stop is a failed check");
    else eq(c.filter((x) => x.status !== "pass"), [], r.id + ": every check passed");
  }
});

test("replay: every event is drawn in a box of the diagram, and every box fits the drawing", () => {
  const ids = new Set(M.BOX_IDS);
  eq(ids.size, M.BOXES.length, "box ids are unique");
  for (const b of M.BOXES) assert(b.x >= 0 && b.y >= 0 && b.x + b.w <= 760 && b.y + b.h <= 500, b.id + " inside the viewBox");
  for (const r of RUNS) for (const e of r.events) assert(ids.has(e.box), r.id + " row " + e.seq + " box " + e.box);
  for (const r of RUNS) for (const h of M.handoffs(r.events)) assert(h.from !== h.to && ids.has(h.from) && ids.has(h.to));
  assert(/<svg id="rp-diagram"[^>]*viewBox="0 0 760 500"/.test(read("runs.html")), "the page uses the same drawing size");
});

test("replay: the declared who-did-what tally matches the events, row for row", () => {
  for (const r of RUNS) {
    eq(r.tally, M.tally(r.events), r.id);
    const t = r.tally;
    eq(t.user + t.code + t.system1_settled + t.system1_escalated + t.REASONING + t.WORKHORSE + t.EFFICIENT, r.events.length, r.id + " every row counted once");
  }
});

test("replay: no forbidden fields or giveaways in the published runs", () => {
  const text = read("data/runs.js");
  const forbidden = [
    [/confiden|probabilit|"p"\s*:|p_yes|clear_cut|"cut"/i, "System 1 confidence or cut values"],
    [/claude|opus|sonnet|haiku|anthropic|openai|gpt|llama/i, "model or provider names"],
    [/endpoint|https?:|api\./i, "endpoints"],
    [/[A-Za-z]:\\|\/Users\/|\\\\|\.json|\.jsonl|\.py\b/, "paths and file names"],
    [/\$|usd|cost|price|budget/i, "money"],
    [/round|baseline|\br\d+\b|\bv2_demo\b/i, "internal run or round labels"],
    [/[0-9a-f]{16,}/i, "hashes or ids"],
    [/\d{8}-\d{6}|\d{7,}/, "run ids or long digit strings such as phone numbers"],
    [/\bifs\b|gridded livestock of the world|\bchirps\b|\becmwf\b|\bglw\d*\b/i, "data source product names (named in the licence note only)"],
  ];
  for (const [re, what] of forbidden) { const m = text.match(re); assert(!m, what + ": found " + (m && m[0])); }
  assert(forbidden[forbidden.length - 1][0].test("from the CHIRPS grid") && forbidden[forbidden.length - 1][0].test("GLW3 cattle"), "positive control: data-source names are caught");
  for (const r of RUNS) for (const e of r.events) if (e.tier === "DECISION") assert(!/\d/.test(e.outcome.replace(/System 1/g, "")), "System 1 outcome carries a number: " + e.outcome);
});


function publicTextFiles() {
  const roots = ["index.html", "architecture.html", "README.md", "NOTICE", "MIRROR.md", "data/runs.js"];
  const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((x) =>
    x.isDirectory() ? walk(d + "/" + x.name) : /\.(md|js|html)$/.test(x.name) ? [d + "/" + x.name] : []);
  return roots.concat(walk("docs"), walk("js"));
}
// Agronomy and livestock are peers of the weather (met) work, never a part of it.
function nestingHits(text) {
  const t = text.replace(/\s+/g, " ");
  const res = [
    /\b(agronomy|livestock)\b[^.;:]{0,40}\b(inside|within|under|part of|in|of)\s+the\s+(weather|met)\b/gi,
    /\b(weather|met)\s+pack'?s?\b[^.;:]{0,20}\b(agronomy|livestock)\b/gi,
    /\b(weather|met)\b[^.;:]{0,15}\b(agronomy|livestock)\s+(task|track|part|section|module)\b/gi,
  ];
  return res.flatMap((re) => t.match(re) || []);
}
test("public text carries no email address, local path, long hex id or money figure", () => {
  const checks = [
    [/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z.]{2,}/, "email address"],
    [/[A-Za-z]:[\\/](Users|Windows)|\/Users\/|\/home\/[a-z]/, "local path"],
    [/\b[0-9a-f]{32,}\b/i, "long hex id"],
    [/[$€£]\s?\d/, "money figure"],
  ];
  assert(checks[0][0].test("a.b@example.org") && checks[1][0].test("C:/Users/x") && checks[2][0].test("a".repeat(40)) && checks[3][0].test("$5"), "positive controls");
  for (const f of publicTextFiles().concat(["css/style.css", "data/sam-kenya-2019.js"])) {
    const t = read(f);
    for (const [re, what] of checks) { const m = t.match(re); assert(!m, f + ": " + what + " " + (m && m[0])); }
  }
});

test("public text never places agronomy or livestock inside the weather or met work", () => {
  assert(nestingHits("The weather pack, livestock task").length >= 1, "positive control: a weather-nested livestock label is caught");
  assert(nestingHits("agronomy sits inside the met pack").length >= 1, "positive control: agronomy under met is caught");
  assert(nestingHits("A heat-stress track, beside the rainfall onset track.").length === 0, "negative control");
  for (const f of publicTextFiles()) eq(nestingHits(read(f)), [], f);
});

test("packs: exactly the five concepts, with no implementation status and no folder nesting", () => {
  const t = read("docs/packs.md");
  const names = [...t.matchAll(/^\| \*\*([A-Za-z]+)\*\* \|/gm)].map((m) => m[1]);
  eq(names, ["Weather", "Geo", "Agriculture", "Finance", "Impact"], "the pack table");
  assert(/crops \(agronomy\)/i.test(t) && /livestock/i.test(t), "Agriculture names both capability groups");
  const section = (s) => { const m = s.match(/^## Packs[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m); return m ? m[1] : ""; };
  assert(section("## Packs\nall planned\n## Next\n") === "all planned\n", "the section reader finds a Packs section");
  for (const f of ["docs/packs.md", "README.md", "docs/README.md"]) {
    const s = f === "docs/packs.md" ? read(f) : section(read(f));
    assert(s.length > 50, f + " has a Packs section");
    const STATUS = /\b(planned|not built|built|held|signal packs?|decision packs?)\b/i;
    assert(STATUS.test("Finance (planned)") && STATUS.test("two signal packs"), "positive control for the status check");
    const m = s.match(STATUS);
    assert(!m, f + " carries a status or a pack split: " + (m && m[0]));
  }
});

test("trace a number: each selected traced value has a full chain, and the checker catches a broken one", () => {
  const traced = RUNS.filter((r) => r.numbers.length);
  assert(traced.length >= 2, "at least two runs carry traced numbers");
  for (const r of RUNS) {
    eq(M.validateRun(r), [], r.id);
    if (r.story === "hold") eq(r.numbers, [], r.id + ": a held run releases no numbers");
    for (const n of r.numbers) {
      eq(n.chain.map((c) => c.step), M.CHAIN, r.id + " " + n.label);
      const rel = r.events[n.chain[4].seq - 1];
      assert(rel.box === "release" && rel.tier === "CODE", r.id + ": released by code");
      assert(/^\d/.test(n.value), r.id + ": a value from the record, " + n.value);
    }
  }
  const bad = JSON.parse(JSON.stringify(traced[0]));
  bad.numbers[0].chain[4].seq = 1;
  assert(M.validateRun(bad).some((p) => /released points at/.test(p)), "negative control: a chain that skips the release gate is caught");
  const bad2 = JSON.parse(JSON.stringify(traced[0]));
  bad2.numbers[0].chain.pop();
  assert(M.validateRun(bad2).some((p) => /chain must be/.test(p)), "negative control: a short chain is caught");
  const html = read("runs.html");
  assert(/Selected traced values: selected released numbers link to sanitised descriptions/.test(html), "the page says the values are selected");
  assert(/playback of stored records, not a recomputation/.test(html), "the page says it plays back, not recomputes");
  assert(!/every released number can be followed back/i.test(html), "no claim that every released number is traced");
});

test("guided tour: four steps through the onset run, each landing on the row its caption describes", () => {
  eq(M.TOUR.steps.length, 4, "four steps");
  const r = RUNS.find((x) => x.id === M.TOUR.run);
  assert(r, "the tour's run is in the gallery");
  const at = M.TOUR.steps.map((_, k) => M.tourIndex(r, k));
  at.forEach((i, k) => assert(i >= 0, "step " + (k + 1) + " finds its row"));
  for (let k = 1; k < at.length; k++) assert(at[k] > at[k - 1], "the steps move forward through the run");
  eq(r.events[at[0]].tier, "DECISION", "step 1 is a System 1 observation");
  eq(r.events[at[1]].system1, "escalated", "step 2 is a deferred step");
  eq(r.events[at[2]].kind, "USER", "step 3 is the person approving the exact goal");
  eq(at[3], r.events.length - 1, "step 4 is the end of the run");
  for (const s of M.TOUR.steps) assert(s.caption.length > 40 && s.caption.length < 260, "a short caption");
  for (const id of ["rp-tour-start", "rp-tour", "rp-tour-next", "rp-tour-back", "rp-tour-end"]) assert(read("runs.html").includes('id="' + id + '"'), id);
});

test("who decides: code first, then System 1 for a closed choice, then a model for open language; a person for preference, spend or irreversible acts", () => {
  const D = require(path.join(ROOT, "js", "decide.js"));
  eq(D.RUNGS.map((r) => r.id), ["code", "system1", "model"], "ladder order");
  const who = (id) => D.decide(D.EXAMPLES.find((e) => e.id === id)).who;
  eq(who("units"), "code"); eq(who("span"), "code");
  eq(who("privacy"), "system1"); eq(who("verdict"), "system1"); eq(who("reply"), "system1");
  eq(who("goal"), "model"); eq(who("plan"), "model");
  eq(who("definition"), "person"); eq(who("spend"), "person"); eq(who("publish"), "person");
  eq(D.decide({ person: true, typed: true, closed: true, open: true }).who, "person", "the person rule overrides every rung");
  eq(D.decide({ person: false, typed: true, closed: true, open: true }).who, "code", "the first yes assigns it");
  for (const e of D.EXAMPLES) assert(D.decide(e).who !== "none", e.id + " is assigned");
  const s1 = D.RUNGS.find((r) => r.id === "system1");
  assert(/observes; code acts/.test(s1.who) && !/System 1 decides/.test(s1.why), "System 1 observes, code decides");
  const text = read("js/decide.js");
  assert(!/\d\.\d\d|\$|accura|score/i.test(text), "no scores, costs or accuracy figures");
});

test("vision page: one screen, the four topics, and no pack taxonomy", () => {
  const v = read("docs/vision.md");
  assert(v.split("\n").length <= 40, "at most one screen");
  for (const re of [/What it is for/, /small models plus code/i, /own models and hardware/i, /Unknown is never a pass/, /Four roles, kept apart/]) assert(re.test(v), "covers " + re);
  assert(!/\b(Weather|Geo|Agriculture|Finance|Impact)\b pack|\bpacks?\b/i.test(v), "no pack taxonomy");
});

test("impact recipe: each stage matches its worked check (Bass, K, surplus, NPV, SAM multipliers, supply-constrained multipliers)", () => {
  const I = require(path.join(ROOT, "js", "impact-model.js"));
  const near = (a, b, tol, what) => assert(Math.abs(a - b) <= tol, what + ": " + a + " vs " + b);
  // Stage 1, Bass with innovation 0.03, imitation 0.38, ceiling 0.65 (worked inputs, not sourced values).
  const d = I.bassPath(0.03, 0.38, 0.65, 10);
  eq(d[0], 0, "no adoption in the launch year");
  [[1, 0.0195], [2, 0.0456], [3, 0.0798], [5, 0.1774], [8, 0.3823], [10, 0.5087]].forEach(([t, v]) => near(d[t], v, 5e-5, "discrete Bass, year " + t));
  [[1, 0.0232], [2, 0.0553], [3, 0.0978], [5, 0.2153], [8, 0.4236], [10, 0.5283]].forEach(([t, v]) => near(I.bassContinuous(0.03, 0.38, 0.65, t), v, 5e-5, "continuous Bass, year " + t));
  // Negative control: the uncorrected step (imitation on the share of all farmers) diffuses more slowly; the recipe does not use it.
  const old = [0]; for (let t = 1; t <= 10; t++) old.push(Math.min(0.65, old[t - 1] + (0.03 + 0.38 * old[t - 1]) * (0.65 - old[t - 1])));
  near(old[10], 0.3811, 5e-5, "the uncorrected form's worked value");
  assert(d[10] - old[10] > 0.1, "the recipe's Bass step is the corrected one");
  near(Math.max(...I.bassPath(0.1, 1, 0.3, 30)), 0.3, 1e-12, "adoption never passes the ceiling");
  // Stage 2, K: DREAM yield-to-K, and the unit-cost option.
  near(I.kMax(0.20, 1, 0.05, "dream"), 0.1583, 5e-5, "K with yield gain 0.20, cost change 0.05, supply elasticity 1");
  near(I.kMax(0.42, 1, 0, "dream"), 0.42, 1e-12, "DREAM K at the sourced yield gain");
  near(I.kMax(0.42, 2, 0, "dream"), 0.21, 1e-12, "DREAM K falls with the supply elasticity");
  near(I.kMax(0.42, 1, 0, "unit-cost"), 0.296, 5e-4, "unit-cost K ignores the elasticity");
  // Stage 3, surplus: K 0.10, supply 1.0, demand 0.5, price 100, quantity 1,000.
  const s = I.surplus(0.1, 1, 0.5, 100, 1000);
  near(s.Z, 0.0667, 5e-5, "relative price fall");
  near(s.cs, 6777.8, 0.05, "consumer surplus"); near(s.ps, 3388.9, 0.05, "producer surplus"); near(s.ts, 10166.7, 0.05, "total surplus");
  near(s.ts, 100 * 1000 * 0.1 * (1 + 0.5 * s.Z * 0.5), 1e-9, "total = P0 Q0 K (1 + Z n / 2)");
  near(s.ps / s.ts, 0.5 / 1.5, 1e-12, "producer share = demand elasticity / (sum of elasticities)");
  // NPV: adoption 0, 0.1, 0.3, 0.5, 0.6 with K_max 0.10 at 10%.
  const ts = [0, 0.1, 0.3, 0.5, 0.6].map((a) => I.surplus(0.1 * a, 1, 0.5, 100, 1000).ts);
  [0, 1001.67, 3015.0, 5041.67, 6060.0].forEach((v, t) => near(ts[t], v, 0.005, "total surplus, year " + t));
  near(I.npv(ts, 0.1), 11329.3, 0.05, "NPV");
  // Stage 4: a hand-checked inverse, then the worked 4-account SAM (Maize, Other, Rural, Urban).
  const inv = I.inverse([[0.8, -0.3], [-0.4, 0.9]]);
  [[1.5, 0.5], [2 / 3, 4 / 3]].forEach((row, i) => row.forEach((v, j) => near(inv[i][j], v, 1e-12, "inverse " + i + "," + j)));
  const A4 = [[0.10, 0.025, 0.25, 0.0667], [0.20, 0.20, 0.4167, 0.40], [0.50, 0.10, 0, 0.0333], [0.05, 0.125, 0, 0]];
  const M4 = I.inverse(A4.map((r, i) => r.map((x, j) => (i === j ? 1 : 0) - x)));
  [3.877, 8.251, 12.804, 1.225].forEach((v, i) => near(M4[i][2] * 10, v, 5e-4, "unconstrained, +10 to rural households, account " + i));
  const c1 = I.constrained(A4, [0], [0, 10, 0], [0]);
  [5.897, 10.614, 0.737].forEach((v, i) => near(c1.yU[i], v, 5e-4, "maize fixed, +10 to rural households, account " + (i + 1)));
  near(c1.xC[0], -2.850, 5e-4, "extra household maize demand leaks to imports");
  const c2 = I.constrained(A4, [0], [0, 0, 0], [10]);
  [6.072, 5.649, 1.259].forEach((v, i) => near(c2.yU[i], v, 5e-4, "maize output +10, account " + (i + 1)));
  near(c2.xC[0], 7.352, 5e-4, "the maize surplus left for export or stock");
  // The Kenya 2019 macro SAM: balanced to the printed rounding, and its multipliers.
  eq(I.checkBalanced(I.SAM, 2), [], "the Kenya SAM balances to within the printed table's rounding");
  I.totals(I.SAM).cols.forEach((c, j) => near(c, I.SAM.printed_totals[j], 1, "column " + I.SAM.accounts[j] + " matches its printed total"));
  const unbalanced = JSON.parse(JSON.stringify(I.SAM)); unbalanced.flows[1][4] += 100;
  assert(I.checkBalanced(unbalanced, 2).length > 0, "negative control: an unbalanced SAM is caught");
  const mm = I.multipliers(I.SAM), at = (n) => mm.accounts.indexOf(n);
  eq(mm.accounts, ["Activities", "Commodities", "Factors", "Enterprises", "Households"], "the endogenous accounts");
  near(mm.M[at("Factors")][at("Households")], 1.578, 0.002, "GDP per 1 KSh into households");
  near(mm.M[at("Households")][at("Households")], 2.414, 0.002, "household income per 1 KSh into households");
  near(mm.M[at("Activities")][at("Households")], 2.879, 0.002, "activity output per 1 KSh into households");
  near(mm.M[at("Factors")][at("Activities")], 2.137, 0.002, "GDP per 1 KSh of activity demand");
  near(mm.M[at("Households")][at("Activities")], 1.915, 0.002, "household income per 1 KSh of activity demand");
  // Splitting a crop account out of activities with the same spending pattern leaves the unconstrained multipliers unchanged.
  const sp = I.multipliers(I.splitCrops(I.SAM, I.SAM.crop_share_of_gdp)), sat = (n) => sp.accounts.indexOf(n);
  near(sp.M[sat("Households")][sat("Households")], mm.M[at("Households")][at("Households")], 1e-9, "the split keeps the household multiplier");
  near(sp.M[sat("Crops (holds maize)")][sat("Households")] + sp.M[sat("Other activities")][sat("Households")], mm.M[at("Activities")][at("Households")], 1e-9, "the split keeps activity output");
  near(I.SAM.crop_share_of_gdp, 0.303, 1e-12, "crops' share of GDP, Thurlow (2021) Table 11");
  // The two economy-wide views are separate: the constrained one injects output only, never the producer surplus as well.
  const ew0 = I.economyWide(I.SAM, 10, 0);
  near(ew0.constrained.gdp, 0, 1e-12, "no output change, no constrained effect, whatever the producer surplus");
  near(ew0.unconstrained.household_income, 10 * mm.M[at("Households")][at("Households")], 1e-9, "unconstrained = M x producer surplus");
  const ew1 = I.economyWide(I.SAM, 0, 10);
  near(ew1.unconstrained.gdp, 0, 1e-12, "no producer surplus, no unconstrained effect, whatever the output");
  assert(ew1.constrained.gdp > 0 && ew1.constrained.crop_surplus_for_export_or_stock > 0, "extra crop output raises GDP and leaves a surplus to export or stock");
});

test("impact recipe: sourced defaults, refused out-of-range edits become drafted requests, and the receipt is complete", () => {
  const I = require(path.join(ROOT, "js", "impact-model.js"));
  const E = require(path.join(ROOT, "js", "engine.js"));
  const D = I.DEFAULTS;
  eq([D.yield_gain_pct, D.adoption_ceiling_pct, D.discount_rate_pct, D.years, D.k_convention], [42, 65, 10, 20, "dream"], "defaults from the sourced paper");
  eq([I.FIXED.base_output_t.value, I.FIXED.ksh_per_usd.value], [3688500, 102], "fixed sourced values");
  for (const k of ["bass_p", "bass_q", "supply_elasticity", "demand_elasticity"]) assert(/^Assumption/.test(I.RECIPE.edits[k].source), k + " is labelled an assumption");
  assert(/^Assumption/.test(I.FIXED.price_ksh_per_t.source), "the price is labelled an assumption");
  for (const k of ["yield_gain_pct", "adoption_ceiling_pct", "discount_rate_pct", "years"]) assert(/Willy et al\. \(2021\)/.test(I.RECIPE.edits[k].source), k + " names its source");
  // Every numeric edit is refused just outside its range, and as NaN; the choice and the whole-number rule hold.
  const refusedAs = (edits, why) => {
    const r = I.run(edits, E.sha256);
    assert(!r.ran && r.request.kind === "drafted request" && /impact calculation was not run/.test(r.request.status), JSON.stringify(edits) + " is refused and drafted");
    assert(r.request.because.some((p) => why.test(p)), JSON.stringify(r.request.because) + " should match " + why);
    assert(!("receipt" in r), "a refused run has no receipt");
  };
  for (const k of Object.keys(I.RECIPE.edits)) {
    const e = I.RECIPE.edits[k];
    if (e.choices) continue;
    const span = e.max - e.min;
    for (const v of [e.min - span / 100 - 1e-9, e.max + span / 100 + 1e-9]) refusedAs(Object.assign({}, D, { [k]: v }), new RegExp(k + " = .* is outside the demo's allowed range"));
    refusedAs(Object.assign({}, D, { [k]: NaN }), new RegExp(k + " must be a number"));
    assert(I.run(Object.assign({}, D, { [k]: e.min }), E.sha256).ran && I.run(Object.assign({}, D, { [k]: e.max }), E.sha256).ran, k + ": both ends of the range run");
  }
  refusedAs(Object.assign({}, D, { yield_gain_pct: 80 }), /yield_gain_pct = 80 is outside/);
  refusedAs(Object.assign({}, D, { k_convention: "J" }), /k_convention = J is not one of the allowed choices/);
  refusedAs(Object.assign({}, D, { years: 7.5 }), /years must be a whole number/);
  // The default run.
  const ok = I.run(D, E.sha256);
  assert(ok.ran, "the defaults run");
  const rc = ok.receipt, rs = rc.result;
  for (const k of ["recipe", "plan_validated", "inputs", "method", "assumptions", "licence", "label", "result"]) assert(k in rc, "receipt has " + k);
  eq(rc.recipe, "maize-variety-impact/2");
  eq(rc.inputs.edits, D, "the receipt records every edit");
  for (const k of ["base_output_t", "price_ksh_per_t", "ksh_per_usd"]) assert(rc.inputs.fixed[k] != null, "receipt fixed input " + k);
  assert(/^[0-9a-f]{64}$/.test(rc.inputs.sam_sha256), "the SAM is pinned by its hash");
  assert(/not the private model/.test(rc.label) && /not a forecast/.test(rc.label), "the label says illustration, not the private model, not a forecast");
  assert(/CC BY 4\.0/.test(rc.licence) && /10\.2499\/p15738coll2\.134819/.test(rc.licence), "the receipt carries the SAM's licence and DOI");
  assert(/alternatives, not added/.test(rc.method), "the receipt says the two economy-wide views are not added");
  eq(rs.by_year.length, 21, "launch year plus 20 years");
  assert(rs.by_year.every((x) => x.adoption_pct <= 65), "adoption stays under the ceiling");
  near2(rs.by_year[20].adoption_pct, 64.9, "final adoption share");
  eq(rs.economy_year, 20, "the economy-wide step uses the final year");
  eq(rs.unconstrained.injection, rs.by_year[20].producer, "unconstrained injects the final year's producer surplus");
  near2(rs.constrained.injection, rs.extra_output_tonnes * I.FIXED.price_ksh_per_t.value / 1e9, "constrained injects the extra output's value");
  // NPV is the discounted sum of the yearly totals shown.
  const disc = rs.by_year.reduce((a, x) => a + x.total / Math.pow(1.1, x.year), 0);
  assert(Math.abs(disc - rs.npv.total) < 0.05, "the NPV is the discounted sum of the yearly totals: " + disc + " vs " + rs.npv.total);
  assert(Math.abs(rs.npv.producer + rs.npv.consumer - rs.npv.total) < 0.02, "producer + consumer = total");
  // Pinned default results, so a silent change to a stage shows up.
  eq([rs.k_max, rs.large_shift, rs.npv.total, rs.npv.producer, rs.npv.total_usd_million], [0.42, true, 147.61, 49.2, 1447], "default K and NPV");
  eq([rs.unconstrained.gdp, rs.unconstrained.household_income, rs.constrained.gdp, rs.constrained.crop_surplus_for_export_or_stock], [19.34, 29.6, 13.34, 6.25], "default economy-wide results");
  // The unit-cost option runs and is recorded.
  const uc = I.run(Object.assign({}, D, { k_convention: "unit-cost" }), E.sha256);
  assert(uc.ran && uc.receipt.result.k_max === 0.296 && /unit-cost view/.test(uc.receipt.method), "the unit-cost option is labelled in the receipt");
  function near2(a, b, what) { assert(Math.abs(a - b) <= 0.011, what + ": " + a + " vs " + b); }
});

test("impact recipe: inputs each in range that combine into too large a shift are refused (peak K above 0.5, peak price fall above 30%)", () => {
  const I = require(path.join(ROOT, "js", "impact-model.js"));
  const E = require(path.join(ROOT, "js", "engine.js"));
  const D = I.DEFAULTS;
  eq([I.LIMITS.k_peak, I.LIMITS.price_fall], [0.5, 0.3], "the joint limits");
  const refused = (edits, kWhy, zWhy) => {
    eq(I.validateEdits(edits), [], JSON.stringify(edits) + " is inside every per-input range");
    const r = I.run(edits, E.sha256);
    assert(!r.ran && r.request.kind === "drafted request" && /impact calculation was not run/.test(r.request.status) && !("receipt" in r), JSON.stringify(edits) + " is refused and drafted");
    const why = r.request.because.join("; ");
    eq(/peak supply shift K = [0-9.]+ \(at the adoption ceiling\) is outside the demo's allowed limit of 0\.5/.test(why), kWhy, "K limit named: " + why);
    eq(/peak maize price fall = \d+% is outside the demo's allowed limit of 30%/.test(why), zWhy, "price-fall limit named: " + why);
    return why;
  };
  // Both limits: the review's extreme set, with the supply elasticity at its lowest allowed value.
  const both = refused(Object.assign({}, D, { yield_gain_pct: 60, supply_elasticity: 0.6, demand_elasticity: 0.1, adoption_ceiling_pct: 90, bass_p: 0.1, bass_q: 1, years: 30 }), true, true);
  assert(/K = 0\.9 /.test(both) && /fall = 77%/.test(both), "the refusal states the peak K and price fall: " + both);
  // K only: peak K 0.65, price fall 11%.
  refused(Object.assign({}, D, { yield_gain_pct: 60, supply_elasticity: 0.6, demand_elasticity: 3 }), true, false);
  // Price fall only: peak K 0.378, price fall 34%.
  refused(Object.assign({}, D, { adoption_ceiling_pct: 90, demand_elasticity: 0.1 }), false, true);
  // Negative control: just inside both limits, and the defaults, run.
  const ok = I.run(D, E.sha256);
  assert(ok.ran, "the defaults run");
  eq([ok.receipt.result.k_peak, ok.receipt.result.final_k, ok.receipt.result.price_fall_pct_final_year, ok.receipt.result.output_rise_pct_final_year], [0.273, 0.273, 18.2, 9.1], "default peak K, final K, price fall and output rise");
  assert(I.run(Object.assign({}, D, { supply_elasticity: 0.6 }), E.sha256).ran, "peak K 0.455 and price fall 25% run");
  // The old impossible case (supply elasticity 0.2) is now outside the per-input range as well.
  assert(!I.run(Object.assign({}, D, { supply_elasticity: 0.2 }), E.sha256).ran, "supply elasticity 0.2 is refused");
});

test("impact recipe: missing, unknown and malformed edits are refused, and plan arguments must be exact", () => {
  const I = require(path.join(ROOT, "js", "impact-model.js"));
  const D = I.DEFAULTS;
  const refused = (edits, why) => {
    const r = I.run(edits, E.sha256);
    assert(!r.ran && r.request && r.request.because.some((p) => why.test(p)), JSON.stringify(edits) + " should be refused for " + why + ": " + JSON.stringify(r.request && r.request.because));
  };
  refused({}, /yield_gain_pct is missing/);
  const noYield = Object.assign({}, D); delete noYield.yield_gain_pct;
  refused(noYield, /yield_gain_pct is missing/);
  refused(Object.assign({}, D, { unexpected: 1 }), /unexpected is not an edit/);
  refused(Object.assign({}, D, { yield_gain_pct: "42" }), /must be a number/);
  refused(null, /must be an object/);
  refused([3], /must be an object/);
  eq(I.validateEdits(D), [], "the defaults pass");
  const good = I.makePlan(D);
  eq(good.map((s) => s.pack + ":" + s.tool), ["Agriculture:adoption_path", "Agriculture:yield_shift", "Impact:surplus_npv", "Impact:sam_economy_wide"], "the recipe's four steps, by pack");
  eq(I.validatePlan(good), [], "the plan from valid edits passes");
  const mut = (f) => { const p = JSON.parse(JSON.stringify(good)); f(p); return I.validatePlan(p); };
  assert(mut((p) => { p[0].args = {}; }).some((x) => /bass_q is missing/.test(x)), "empty arguments on the adoption step are refused");
  assert(mut((p) => { p[3].args = { yield_gain_pct: 42 }; }).some((x) => /not an argument this step takes/.test(x)), "an edit on the wrong step is refused");
  assert(mut((p) => { p[1].args.extra = 1; }).some((x) => /extra is not an argument/.test(x)), "an extra argument is refused");
  assert(mut((p) => { p[2].args.discount_rate_pct = 25; }).some((x) => /outside the demo's allowed range/.test(x)), "an out-of-range plan argument is refused");
  assert(mut((p) => { p[0].shell = "x"; }).some((x) => /unexpected fields/.test(x)), "an extra step field is refused");
  assert(mut((p) => { p[1].args = null; }).some((x) => /args must be an object/.test(x)), "null args are refused");
  assert(mut((p) => { p[1] = null; }).some((x) => /not a step object/.test(x)), "a null step is refused without throwing");
  assert(mut((p) => { p[0].tool = "other_tool"; }).some((x) => /not the recipe's step/.test(x)), "an unreviewed tool is refused");
  assert(I.validatePlan([{ pack: "Impact", tool: "sam_economy_wide", args: {} }]).length > 0, "a plan without the recipe's steps is refused");
  assert(I.validatePlan("steps").length > 0 && I.validatePlan(null).length > 0, "a non-list plan is refused");
});

test("impact tab: stages, result tables, refusal and reset on the page, and full credits with licences and DOIs", async () => {
  const html = read("examples.html");
  const panel = html.slice(html.indexOf('<div id="tab-impact"'), html.indexOf('<section id="data-credits"'));
  for (const re of [/<strong>Adoption\.<\/strong>/, /<strong>Cost shift\.<\/strong>/, /<strong>Who gains\.<\/strong>/, /<strong>The wider economy\.<\/strong>/]) assert(re.test(panel), "explains the stage " + re);
  const credits = panel.slice(panel.indexOf('id="im-credits"'));
  assert(/<h3 id="im-credits-h">Sources and credits<\/h3>/.test(credits), "a Sources and credits section in the tab");
  for (const [who, lic, id] of [["Willy, D. K.", /CC BY 4\.0/, "10.5897/JDAE2021.1274"], ["Thurlow, J. (2021)", /CC BY 4\.0/, "10.2499/p15738coll2.134819"],
    ["Bass, F. M. (1969)", /copyright/i, "10.1287/mnsc.15.5.215"], ["Alston, J. M., Norton, G. W.", /All rights reserved/, "Cornell University Press"],
    ["Wood, S., You, L.", /DREAM/, "hdl:10568/155755"], ["Pyatt, G.", /copyright/i, "10.2307/2231503"], ["Haggblade, S.", /copyright/i, "10.1016/0305-750X(89)90232-5"],
    ["Breisinger, C.", /IFPRI/, "10.2499/9780896297838fsp5"], ["Subramanian, S.", /copyright/i, "10.1086/451857"]]) {
    const li = credits.split("<li>").find((x) => x.includes(who)) || "";
    assert(lic.test(li) && li.includes(id), "credits " + who + " with its licence and identifier");
  }
  assert(/CREAMpy/.test(credits) && /MIT License/.test(credits) && /version 1\.0\.0/.test(credits), "CREAMpy is credited with its licence and version");
  assert(/not checked against the paper/.test(credits) && /teaching values/.test(credits) && /illustrative, not a market price/.test(credits), "the assumptions say they are assumptions");
  assert(!/Maredia|10\.1177\/002224379002700107/.test(html + read("NOTICE") + read("README.md") + read("js/impact-model.js")), "no unverified citation or DOI");
  assert(/doi:10\.7910\/DVN\/ALUXSI/.test(credits), "the detailed SAM dataset is named");
  const notice = read("NOTICE");
  assert(/derived from CREAMpy/.test(notice) && /Copyright \(c\) 2026 Neil Hausmann/.test(notice) && /Permission is hereby granted, free of charge/.test(notice) &&
    /WITHOUT WARRANTY OF ANY KIND/.test(notice) && /q\*A\/A_max/.test(notice), "NOTICE carries CREAMpy's full MIT notice and the changes");
  assert(/CREAMpy v1\.0\.0/.test(read("js/impact-model.js")) && /MIT License/.test(read("js/impact-model.js")), "the ported file names CREAMpy, its version and licence");
  assert(/CC BY 4\.0/.test(read("data/sam-kenya-2019.js")) && /doi:10\.2499\/p15738coll2\.134819/.test(read("data/sam-kenya-2019.js")), "the SAM file carries its licence and source");
  for (const f of ["examples.html", "js/impact.js", "js/impact-model.js", "data/sam-kenya-2019.js", "README.md", "NOTICE", "docs/packs.md"])
    assert(!/\boccam\b|\briapa\b|economic opportunity|\bK7\b|\bpartners?\b/i.test(read(f)), f + " carries no internal name");
  // On the page: default results, then a refused edit, then reset.
  const p = await loadPage(ROOT, { page: "examples.html" });
  p.$("tabbtn-impact").click();
  const out = () => p.$("im-out");
  assert(/Plan validated/.test(out().textContent), "the defaults run at load");
  eq(out().querySelectorAll("table").length, 3, "three result tables: by year, NPV, economy-wide");
  assert(/Unconstrained/.test(out().textContent) && /Supply-constrained/.test(out().textContent) && /Receipt/.test(out().textContent), "both economy-wide views and the receipt");
  eq(p.$("im-e-yield_gain_pct").value, "42", "the yield gain field starts at the sourced default");
  p.$("im-e-yield_gain_pct").value = "80"; p.$("im-run").click();
  assert(/Plan refused/.test(out().textContent) && /Drafted request/.test(out().textContent) && /yield_gain_pct = 80 is outside/.test(out().textContent), "an out-of-range edit becomes a drafted request");
  eq(out().querySelectorAll("table").length, 0, "no results when refused");
  p.$("im-reset").click();
  assert(/Plan validated/.test(out().textContent) && p.$("im-e-yield_gain_pct").value === "42", "reset restores the sourced defaults and runs");
});

test("impact tab: K is worded as a supply shift, the price fall and caution sit by the result, and the present value is labelled gross", async () => {
  const I = require(path.join(ROOT, "js", "impact-model.js"));
  const html = read("examples.html");
  const panel = html.slice(html.indexOf('<div id="tab-impact"'), html.indexOf('<section id="data-credits"'));
  const p = await loadPage(ROOT, { page: "examples.html" });
  p.$("tabbtn-impact").click();
  const out = () => p.$("im-out"), text = () => out().textContent;
  // H2: K under DREAM is a supply shift as a share of the price, not the fall in unit cost.
  assert(/the supply curve shifts down by 42% of the price \(the DREAM convention\)/.test(text()), "K 0.42 is a 42% supply shift as a share of the price");
  assert(/not the fall in unit cost, which for the same yield gain is 29\.6% \(the unit-cost view\)/.test(text()), "the unit-cost fall, 29.6%, is stated as different");
  for (const s of [text(), panel, read("README.md"), read("docs/packs.md"), I.RECIPE.steps[1].does])
    assert(!/\d+% fall in unit cost|proportional fall in unit cost|into a fall in unit (production )?cost/.test(s), "K is never called a fall in unit cost");
  // H3: the price fall is stated with its number, and the caution is next to the result, before and after the present value.
  assert(!/price a little/.test(panel) && /by about 18% by the final year/.test(panel), "the stage text gives the price fall");
  const notes = out().querySelectorAll("p").filter((n) => n.getAttribute("role") === "note" && n.classList.contains("p-bad"));
  assert(notes.length >= 2, "two prominent cautions, found " + notes.length);
  assert(/18\.2% fall in the maize price and a 9\.1% rise in output/.test(notes[0].textContent) && /treat every figure below as rough/.test(notes[0].textContent), "the caution names the price and output change");
  const tables = out().querySelectorAll("table");
  const pv = tables[1];
  assert(pv.parentNode.nextSibling === notes[1] || /18\.2% price fall/.test(notes[1].textContent), "a one-line caution follows the present value table");
  // M1: the present value is gross, not a net present value.
  assert(/Present value of gross gains \(no costs deducted\)/.test(text()), "the heading says gross, no costs deducted");
  const cap = pv.querySelector("caption").textContent;
  assert(/^Teaching scenario only, not a forecast or programme valuation/.test(cap) && /before any research or rollout costs/.test(cap) && /Not a net present value/.test(cap), "the caption: " + cap);
  eq(pv.parentNode.getAttribute("aria-label"), "Present value of gains (no costs deducted)", "the table's accessible label");
  assert(!/Net present value|\bNPV\b/.test(text()), "the result never says net present value");
  assert(/no costs deducted/.test(I.RECIPE.steps[2].does) && !/net present value/.test(I.RECIPE.steps[2].does), "the step text says no costs deducted");
  // M4 and M2: the banner says software checks, not economics; the trade assumption is stated beside the economy-wide view.
  assert(/Software checks passed/.test(text()) && /not a check of economic plausibility or accuracy/.test(text()), "the banner does not overstate");
  assert(/Stage 3 assumes a closed economy/.test(tables[2].querySelector("caption").textContent), "the economy-wide table states the closed-economy assumption");
  // The unit-cost option is worded as the fall in unit cost.
  p.$("im-e-k_convention").value = "unit-cost"; p.$("im-run").click();
  assert(/unit cost falls 29\.6% \(the unit-cost view, the option\)/.test(text()), "the unit-cost option states the unit-cost fall");
  // H1 on the page: a combination over the limit becomes a drafted request.
  p.$("im-reset").click();
  p.$("im-e-adoption_ceiling_pct").value = "90"; p.$("im-e-demand_elasticity").value = "0.1"; p.$("im-run").click();
  assert(/Plan refused/.test(text()) && /Drafted request/.test(text()) && /peak maize price fall = 34% is outside the demo's allowed limit of 30%/.test(text()), "the joint limit refuses on the page");
  eq(out().querySelectorAll("table").length, 0, "no results when refused");
});

test("live: finishSignIn never throws when storage, history or the address cannot be read", async () => {
  const boom = () => { throw new Error("blocked"); };
  const envs = [
    { sessionStorage: { getItem: boom, removeItem: boom, setItem: boom }, history: noHistory, location: pageLoc("?code=x&state=S") },
    { sessionStorage: spyStorage(), history: { replaceState: boom }, location: pageLoc("?code=x&state=S") },
    { sessionStorage: null, history: noHistory, location: pageLoc("?code=x&state=S") },
    { sessionStorage: spyStorage(), history: noHistory, location: null },
  ];
  const st = spyStorage(); st.mem[L.PKCE_ITEM] = JSON.stringify({ verifier: "v", state: "S", created: Date.now() });
  st.removeItem = boom; // the pending sign-in matches, but consuming it fails
  envs.push({ sessionStorage: st, fetch: mockFetch(() => okJson({ key: "k" })), history: noHistory, location: pageLoc("?code=x&state=S") });
  for (const env of envs) {
    let r;
    try { r = await L.finishSignIn(L.createSession(), env); } catch (e) { throw new Error("finishSignIn threw: " + e.message); }
    eq(r.ok, false);
    assert(typeof r.reason === "string" && r.reason.length > 0, "a reason is given");
  }
});

test("replay: the privacy line reports blocked, cleared or not recorded, from the records", () => {
  const byStory = {};
  for (const r of RUNS) byStory[r.id] = M.privacyOutcome(r.events);
  eq(byStory["privacy-hold"], "blocked", "the hold run's block is a successful protection");
  for (const id of ["rain-onset-map", "dry-spells", "livestock-heat"].filter((x) => x in byStory)) eq(byStory[id], "cleared", id);
  const p = (outcome, tier) => ({ box: "privacy", tier: tier || "DECISION", outcome: outcome });
  eq(M.privacyOutcome([{ box: "user", tier: null, outcome: "x" }]), "none");
  eq(M.privacyOutcome([p("observed: not clear-cut. Code defers this step to the WORKHORSE check")]), "unknown", "a deferral never re-checked is not recorded as cleared");
  eq(M.privacyOutcome([p("observed: clear. Code sends the message"), p("something unexpected")]), "unknown", "an unreadable outcome is not a pass");
  eq(M.privacyOutcome([p("unavailable. Code defers this step"), p("observed: no personal information. Code sends the message", "WORKHORSE")]), "cleared");
  const src = read("js/replay.js");
  assert(!/no personal data sent|nothing sent, nothing released/.test(src), "the page claims no transmission status the records do not support");
});

test("licence note: the code licence covers no data, and each data source has its own licence and attribution", () => {
  for (const f of ["README.md", "NOTICE"]) {
    const s = read(f);
    assert(/(does not cover any data|covers the code only, not data)/i.test(s), f + " says the code licence covers no data");
    for (const [src, lic, doi] of [["CHIRPS", /public domain/i, "10.1038/sdata.2015.66"], ["ECMWF", /CC BY 4\.0/, "10.21957/open-data"], ["GLW3", /CC0 1\.0/, "10.7910/DVN/GIVQ75"]]) {
      assert(s.includes(src), f + " names " + src);
      const line = s.split("\n").filter((l) => l.includes(src)).join(" ");
      assert(lic.test(line) && line.includes(doi), f + ": " + src + " carries its licence and DOI");
    }
    assert(/synthetic maize seasons/i.test(s) && /toy rainfall/i.test(s), f + " covers the invented data");
    for (const [src, doi] of [["Thurlow, J.", "10.2499/p15738coll2.134819"], ["Willy, D. K.", "10.5897/JDAE2021.1274"]]) {
      const line = s.split("\n").filter((l) => l.includes(src)).join(" ");
      assert(/CC BY 4\.0/.test(line) && line.includes(doi), f + ": " + src + " carries its licence and DOI");
    }
    assert(!/sam-synthetic/.test(s), f + " no longer lists the removed synthetic SAM");
  }
});

test("pre-read: the invented goal example's fingerprint is the real hash of the goal shown, and the approval quotes it", () => {
  const html = read("architecture.html");
  const unescape = (x) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const goal = unescape(/<pre id="goal-example-text">([\s\S]*?)<\/pre>/.exec(html)[1]);
  const fp = /<code id="goal-example-fp">([0-9a-f]+)<\/code>/.exec(html)[1];
  eq(nodeCrypto.createHash("sha256").update(goal).digest("hex").slice(0, 12), fp, "the fingerprint matches the goal text");
  assert(html.includes("Approve goal " + fp), "the approval quotes the fingerprint");
  assert(/invented example, not from a recorded run/.test(html), "labelled as invented");
});

test("data credits: the pages that use outside data credit its authors or producers, licence and DOI on the page itself", () => {
  const runs = read("runs.html");
  const credits = runs.slice(runs.indexOf('id="data-credits"'));
  for (const [src, who, lic, doi] of [["CHIRPS", "Funk, C.", /CC0|public domain/i, "10.1038/sdata.2015.66"], ["ECMWF", "European Centre for Medium-Range Weather Forecasts", /CC BY 4\.0/, "10.21957/open-data"],
    ["GLW3", "Gilbert, M.", /CC0 1\.0/, "10.7910/DVN/GIVQ75"]]) {
    const li = credits.split("<li>").find((x) => x.includes(src)) || "";
    assert(li.includes(who) && lic.test(li) && li.includes(doi), "runs.html credits " + src + " with its authors, licence and DOI");
  }
  assert(/Contains modified ECMWF open data/.test(credits), "the CC BY source carries its attribution notice");
  for (const r of RUNS) assert(/credited under Data sources and credits/.test(r.data_label), r.id + ": the run's data label points to the credits on the page");
  const ex = read("examples.html");
  assert(/id="data-credits"/.test(ex) && /Kitale/.test(ex) && /UNGEGN/.test(ex) && /Machakos/.test(ex), "examples.html credits its town-marker sources");
});

test("replay: the gallery shows a clean release, an escalation and a hold, and the cascades behave as recorded", () => {
  const stories = new Set(RUNS.map((r) => r.story));
  for (const s of ["clean", "escalation", "hold"]) assert(stories.has(s), "a " + s + " run");
  for (const r of RUNS) {
    r.events.forEach((e, i) => {
      if (e.tier !== "DECISION") return;
      const later = r.events.slice(i + 1);
      if (e.system1 === "escalated") {
        const want = e.box === "privacy" ? "WORKHORSE" : "EFFICIENT";
        assert(later.some((x) => x.box === e.box && x.kind === "LLM" && x.tier === want), r.id + " row " + e.seq + ": escalation reaches a " + want + " model");
      }
      if (/final block/.test(e.outcome)) {
        assert(!later.some((x) => x.kind === "LLM" || x.kind === "EVAL"), r.id + ": a final block is never escalated, and no model is called after it");
        assert(!later.some((x) => x.box === "release"), r.id + ": nothing is released after a final block");
      }
    });
    for (const e of r.events) if (e.box === "release") assert(e.tier === "CODE", r.id + ": only code releases");
    const released = r.events.some((e) => e.box === "release");
    assert(released === (r.story !== "hold"), r.id + ": released exactly when the story says so");
  }
});

test("replay: tier badges meet WCAG AA contrast in light and dark themes", () => {
  const css = read("css/style.css");
  const lum = (hex) => {
    const v = hex.replace("#", "").match(/../g).map((h) => parseInt(h, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const light = css.slice(css.indexOf(":root {"), css.indexOf("@media (prefers-color-scheme: dark)"));
  const dark = css.slice(css.indexOf("@media (prefers-color-scheme: dark)"), css.indexOf("* { box-sizing"));
  const v = (block, name) => (block.match(new RegExp("--" + name + ":\\s*(#[0-9a-fA-F]{6})")) || [])[1];
  for (const [name, block] of [["light", light], ["dark", dark]]) {
    for (const t of ["user", "reasoning", "workhorse", "efficient", "decision", "code"]) {
      const r = ratio(v(block, "t-" + t), v(block, "on-tier"));
      assert(r >= 4.5, name + " " + t + " badge contrast " + r.toFixed(2));
    }
  }
});

test("replay: the page inserts text only, never HTML", () => {
  for (const f of ["js/replay.js", "js/app.js", "js/decide.js", "js/impact.js", "js/maize.js", "js/maize-model.js"]) assert(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(read(f)), f);
  const runsSrc = read("data/runs.js").replace(/^\/\/.*$/gm, "");
  assert(!/function\s*\(\s*\)\s*\{|=>|eval|new Function/.test(runsSrc.slice(runsSrc.indexOf("["), runsSrc.lastIndexOf("]"))), "data/runs.js holds data only");
});

// ------------------------------------------------------------- the page, loaded in a small fake DOM
const { loadPage } = require(path.join(__dirname, "fake-dom.js"));
// Each page's tabs, and each tab's own disclosure: shown in its own panel only.
const PAGES = {
  "architecture.html": {
    decide: "Illustrative teaching ladder: fixed examples, not a live router",
    tiers: "The actor badges used on the run page; no model is called here",
    approval: "Explanation only: nothing in this tab runs",
    whatif: "This run: scripted model replies (the default). Optional Live mode sends some steps to a real model.",
    unresolved: "Explanation only: this tab computes nothing",
    system: "A diagram of the full system: these pages run only part of it",
  },
  "examples.html": {
    maize: "Synthetic scenarios: not local estimates, not observations and not a real hindcast",
    cover: "Toy index payout rule on synthetic seasons: not an insurance product, not a priced premium and not advice",
    impact: "An illustration built from public methods and openly licensed data: not the private model and not a forecast",
  },
};
const DISCLOSURE = Object.assign({}, PAGES["architecture.html"], PAGES["examples.html"]);

test("page: every tab on the pre-read and the examples page shows its own disclosure inside its own panel, and only that panel", async () => {
  const names = { "architecture.html": ["1. Who decides", "2. Model tiers", "3. Approving the goal", "4. Checks", "5. Unresolved", "6. The whole system"],
    "examples.html": ["Maize comparison", "Index cover and basis risk", "Toy economic impact"] };
  for (const page of Object.keys(PAGES)) {
    const D = PAGES[page], ids = Object.keys(D);
    const html = read(page);
    assert(new RegExp('id="tabbtn-' + ids[0] + '"[^>]*aria-selected="true"').test(html), page + ": the first tab opens first");
    const p = await loadPage(ROOT, { page });
    const tabs = p.doc.querySelectorAll("[role=tab]");
    eq(tabs.map((x) => x.getAttribute("aria-controls")), ids.map((id) => "tab-" + id), page + ": tab order");
    eq(tabs.map((x) => x.textContent), names[page], page + ": plain tab names");
    for (const id of ids) {
      p.$("tabbtn-" + id).click();
      for (const other of ids) eq(p.visible(p.$("tab-" + other)), other === id, page + ": panel " + other + " visible when " + id + " is picked");
      const label = p.$("tab-" + id).querySelector(".mode-label");
      assert(label && p.visible(label), id + ": a visible disclosure in its own panel");
      assert(label.textContent.includes(D[id]), id + ": " + label.textContent);
      for (const other of ids) if (other !== id) assert(!p.$("tab-" + other).textContent.includes(D[id]), D[id] + " also appears in " + other);
      // Every disclosure is in the HTML itself, not written by a script that might fail.
      assert(html.includes(D[id]), id + ": unconditional disclosure in the HTML");
    }
  }
});

test("pre-read: it ends by sending the reader to the run, and the run page links back", async () => {
  const html = read("architecture.html"), runs = read("runs.html");
  assert(/<a id="watch-run" href="runs\.html">Now watch a run →<\/a>/.test(html), "a clear link to the run page");
  assert(html.lastIndexOf('id="watch-run"') > html.lastIndexOf('role="tabpanel"'), "after the last tab");
  assert(/<a class="rn-back" href="architecture\.html">New here\? Read the pre-read<\/a>/.test(runs), "the run page links back to the pre-read");
  assert(!/tab-maize|tab-impact|maize\.js|impact\.js/.test(html), "the worked examples are not part of the pre-read");
  assert(/href="examples\.html"/.test(html), "but they stay one link away");
  // The tiers tab lists the run page's own actors, from the same source.
  const p = await loadPage(ROOT);
  const items = p.$("tiers-list").children.map((li) => li.textContent);
  eq(items.length, 1 + M.TIERS.length, "the person plus every tier");
  M.TIERS.forEach((tier) => assert(items.some((x) => x.startsWith(M.tierLabel(tier)) && x.includes(M.TIER_NOTE[tier])), tier));
  assert(items.some((x) => x.startsWith("TYPED INFERENCE")) && !items.some((x) => /\bDECISION\b/.test(x)), "the typed tier is shown as TYPED INFERENCE, not DECISION");
});

test("page: with no replay data the run page says it is empty and disables playback", async () => {
  const p = await loadPage(ROOT, { page: "runs.html", runs: [] });
  assert(/No recorded runs are available/.test(p.$("rp-title").textContent), p.$("rp-title").textContent);
  assert(/nothing to play back/.test(p.$("rp-now").textContent), p.$("rp-now").textContent);
  for (const id of ["rp-play", "rp-fwd", "rp-end", "rp-all", "rp-tour-start"]) assert(p.$(id).disabled, id + " disabled");
  const q = await loadPage(ROOT);
  q.key(q.$("tabbtn-decide"), "End");
  assert(q.visible(q.$("tab-system")), "the pre-read's tabs work on their own");
  assert(/Step \d+ of \d+/.test(q.$("pos").textContent), "the fault simulator still ran");
});

test("page: Forget key clears the key field as well as the held key", async () => {
  const p = await loadPage(ROOT);
  p.$("key").value = "sk-or-pasted-not-submitted";
  p.$("forget-key").click();
  eq(p.$("key").value, "", "the field is cleared");
  assert(/no key/.test(p.$("live-counter").textContent), p.$("live-counter").textContent);
  p.$("key").value = "sk-or-used";
  p.$("use-key").click();
  eq(p.$("key").value, "", "Use this key also clears the field");
  assert(/key held in memory/.test(p.$("live-counter").textContent));
  p.$("forget-key").click();
  assert(/no key/.test(p.$("live-counter").textContent));
});

test("page: the what-if mode label describes the last run, not the Live checkbox", async () => {
  const p = await loadPage(ROOT);
  const label = () => p.$("mode-label").textContent;
  eq(label(), DISCLOSURE.whatif, "first run is scripted");
  p.$("live-on").checked = true; p.change(p.$("live-on"));
  eq(label(), DISCLOSURE.whatif, "ticking Live relabels nothing already shown");
  assert(/next run: live/.test(p.$("live-counter").textContent), "the next-run setting is shown separately");
  p.$("run").click(); await p.settle();
  assert(/^Live requests were enabled for this run/.test(label()) && /0 of 5 agent replies came from the live model/.test(label()), label());
  p.$("live-on").checked = false; p.change(p.$("live-on"));
  assert(/^Live requests were enabled for this run/.test(label()), "unticking Live does not relabel the live run");
  assert(/next run: scripted/.test(p.$("live-counter").textContent));
  p.$("run").click(); await p.settle();
  eq(label(), DISCLOSURE.whatif, "a new scripted run is labelled scripted");
});

test("page: a failed what-if run shows a visible error and keeps the previous run marked as previous", async () => {
  const p = await loadPage(ROOT);
  const before = p.$("pos").textContent;
  p.ctx.FenekEngine.run = async () => { throw new Error("engine unavailable"); };
  p.$("run").click();
  assert(/Running/.test(p.$("run-status").textContent), "a loading state while it runs");
  assert(p.$("run").disabled, "Run is disabled while running");
  await p.settle();
  assert(/could not finish \(engine unavailable\)/.test(p.$("run-status").textContent) && /previous run/.test(p.$("run-status").textContent), p.$("run-status").textContent);
  eq(p.$("run-status").getAttribute("role"), "status", "announced to assistive technology");
  assert(!p.$("run").disabled, "Run is enabled again");
  eq(p.$("pos").textContent, before, "the previous steps stay on screen");
});

test("page: Home and End on a tab move between tabs and never move the simulator's steps", async () => {
  const p = await loadPage(ROOT);
  p.$("tabbtn-whatif").click();
  p.$("next").click(); p.$("next").click();
  const pos = p.$("pos").textContent;
  p.key(p.$("tabbtn-whatif"), "Home");
  assert(p.visible(p.$("tab-decide")) && p.$("tabbtn-decide").getAttribute("aria-selected") === "true", "Home selects the first tab");
  assert(p.doc.activeElement === p.$("tabbtn-decide"), "and focuses it");
  p.key(p.$("tabbtn-decide"), "ArrowRight");
  assert(p.visible(p.$("tab-tiers")) && p.doc.activeElement === p.$("tabbtn-tiers"), "ArrowRight reaches the next tab");
  p.key(p.$("tabbtn-tiers"), "End");
  assert(p.visible(p.$("tab-system")), "End selects the last tab");
  p.$("tabbtn-whatif").click();
  eq(p.$("pos").textContent, pos, "Home and End on a tab did not jump the simulator's steps");
  p.key(p.$("step-panel"), "End");
  assert(p.$("pos").textContent !== pos, "End outside the tablist still jumps the steps");
});

test("page: picking another run ends the guided tour", async () => {
  const p = await loadPage(ROOT, { page: "runs.html" });
  p.$("rp-tour-start").click();
  assert(p.visible(p.$("rp-tour")), "the tour is showing");
  const cards = p.doc.querySelectorAll(".run-card");
  const other = cards.find((c) => c.dataset.run !== M.TOUR.run);
  other.click();
  assert(!p.visible(p.$("rp-tour")), "the tour caption is gone");
  eq(other.getAttribute("aria-checked"), "true", "the picked run is selected");
  p.$("rp-tour-start").click();
  eq(p.doc.querySelectorAll(".run-card").find((c) => c.getAttribute("aria-checked") === "true").dataset.run, M.TOUR.run, "starting the tour again returns to its run");
});

// ------------------------------------------------------------- the maize example (synthetic, illustrative)
const MZ = require(path.join(ROOT, "js", "maize-model.js"));
const MZDATA = require(path.join(ROOT, "data", "maize-synthetic.js"));
const MZCLI = require(path.join(ROOT, "tools", "maize-scenarios.js"));
const near = (a, b, tol, msg) => assert(typeof a === "number" && Math.abs(a - b) <= (tol || 1e-6), (msg || "not near") + ": " + a + " vs " + b);
const mzCounty = (id) => MZDATA.counties.find((c) => c.id === id);
const mzVariety = (id) => MZDATA.varieties.find((v) => v.id === id);

test("maize: the synthetic seasons carry their labels and their deliberate gaps, on real county names", () => {
  assert(MZDATA.synthetic === true && /SYNTHETIC/.test(MZDATA.label) && /not an actual hindcast/.test(MZDATA.label), "labelled synthetic");
  assert(/no predictive yield model/.test(MZDATA.yieldBasis) && /no .*maize-area map/.test(MZDATA.geography), "yield and geography caveats");
  eq(MZDATA.counties.map((c) => [c.name, c.markerPlace]), [["Trans Nzoia", "Kitale"], ["Nakuru", "Nakuru town"], ["Machakos", "Machakos town"]], "counties and their town markers");
  // Rounded town coordinates, checked against public gazetteer entries; all inside Kenya.
  const KNOWN = { "trans-nzoia": [1.016, 35.006], nakuru: [-0.28, 36.07], machakos: [-1.522, 37.265] };
  for (const c of MZDATA.counties) {
    near(c.lat, KNOWN[c.id][0], 0.01, c.id + " lat"); near(c.lon, KNOWN[c.id][1], 0.01, c.id + " lon");
    assert(c.lat > -4.7 && c.lat < 5.1 && c.lon > 33.9 && c.lon < 41.95, c.id + " inside Kenya");
    eq(c.years.map((y) => y.year), [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023], c.id + " ten seasons");
    for (const y of c.years) {
      eq(y.daily.length, 180, c.id + " " + y.year + " days");
      assert(y.synthetic && /not predicted/.test(y.yieldBasis), "every season is labelled");
      for (const d of y.daily) assert(d.rainMm >= 0 && d.soilMoisture >= 0 && d.soilMoisture <= 1, "rain and soil in range");
    }
  }
  const mach = mzCounty("machakos");
  eq(mach.years[8].daily[40].tmin, null, "Machakos 2022: a missing temperature on day 41");
  eq(mach.years[9].shortYieldTonnesHa, null, "Machakos 2023: a missing short-variety yield");
  for (const c of MZDATA.counties) {
    for (const yi of [2, 4]) eq(c.years[yi].daily.slice(45, 65).every((d) => d.rainMm === 0 && d.soilMoisture === 0.07), true, c.id + " dry episode");
    eq(c.years[6].daily.slice(70, 75).every((d) => d.rainMm === 60 && d.soilMoisture === 0.46), true, c.id + " wet episode");
  }
});

test("maize: GDD, maturity and the all-years screen (ported from the example's own checks)", () => {
  eq([MZ.gdd(0, 8), MZ.gdd(5, 25), MZ.gdd(35, 40), MZ.gdd(15, 35), MZ.gdd(10, 30)], [0, 7.5, 20, 12.5, 10], "both extremes clipped to 10 and 30 °C");
  eq([MZ.gdd(null, 25), MZ.gdd(25, 10), MZ.gdd(NaN, 20)], [null, null, null], "missing or reversed is null, never zero");
  const r = MZ.maturity(Array.from({ length: 4 }, () => ({ tmin: 10, tmax: 30 })), 30);
  eq([r.days, r.accumulatedGdd, r.crossingGdd, r.complete], [3, 40, 30, true], "crossing day, season total and crossing value");
  const days = [{ tmin: 10, tmax: 20 }, { tmin: 10, tmax: 20 }];
  eq([MZ.maturity(days, 15).reason, MZ.maturity(days, 15).complete], ["not_reached_in_window", true], "complete but immature");
  const gap = MZ.maturity(days.concat([{ tmin: null, tmax: 20 }]), 15);
  eq([gap.complete, gap.days, gap.missingDays], [false, null, [3]], "missing data is not immaturity");
  // The screen needs affirmative evidence: complete === true and matured true (or false, a known failure).
  const rows = (v) => v.map((netRoi, i) => ({ year: 2020 + i, netRoi, complete: true, matured: true }));
  const s = MZ.screen(rows([0.25, 0.25, 0.3, 0.1]));
  eq([s.qualifies, s.share, s.validYears], [true, 0.75, 4], "equality counts: 3 of 4 at exactly 25%");
  eq(MZ.screen(rows([0.25, 0.24, 0.3, 0.1])).qualifies, false, "2 of 4 fails");
  for (const missing of [null, undefined, NaN, Infinity]) {
    const m = MZ.screen(rows([0.3, 0.3, 0.3, missing]));
    eq([m.qualifies, m.status, m.totalYears, m.validYears, m.missingYears], [false, "incomplete", 4, 3, 1], "missing ROI " + missing);
  }
  eq(MZ.screen([]).status, "incomplete", "empty input is incomplete");
  // Omitted or null evidence is unknown, never a pass.
  const one = (extra) => MZ.screen([Object.assign({ year: 2020, netRoi: 0.3 }, extra)], 0.25, 0.75);
  for (const [extra, what] of [[{}, "both omitted"], [{ complete: null, matured: true }, "complete null"], [{ matured: true }, "complete omitted"],
    [{ complete: true }, "matured omitted"], [{ complete: true, matured: null }, "matured null"], [{ complete: false, matured: true }, "complete false"],
    [{ complete: "yes", matured: true }, "complete truthy but not true"], [{ complete: true, matured: 1 }, "matured truthy but not true"]]) {
    const r = one(extra);
    eq([r.qualifies, r.status, r.validYears, r.passingYears, r.outcomes[0].reason], [false, "incomplete", 0, 0, "incomplete_year"], what);
  }
  const immature = one({ complete: true, matured: false });
  eq([immature.qualifies, immature.status, immature.validYears, immature.outcomes[0].reason], [false, "below_rule", 1, "not_mature"], "matured false is a known failure");
  eq(one({ complete: true, matured: true }).qualifies, true, "affirmative evidence passes");
  // The model's own rows carry the affirmative evidence.
  const tn = MZDATA.counties[0], v0 = MZDATA.varieties[0];
  const yr = tn.years.map((y) => MZ.evaluateYear(y, v0, MZ.DEFAULTS));
  const summ = MZ.summarize(yr, "uninsured");
  eq(summ.validYears, yr.filter((r) => r.complete === true).length, "summarize marks exactly the complete rows evaluated");
  let threw = false; try { MZ.screen([{ year: 2020, netRoi: 0.3 }, { year: 2020, netRoi: 0.3 }]); } catch (e) { threw = /Duplicate/.test(e.message); }
  assert(threw, "a duplicated year refuses instead of counting twice");
});

test("maize: seasonal finance and index insurance (ported from the example's own checks)", () => {
  const sample = { yieldTonnesHa: 4, pricePerTonne: 250, seedCostHa: 100, otherCostHa: 400, loanFraction: 0.5, annualRate: 0.12, durationDays: 182.5 };
  const x = MZ.seasonal(sample);
  eq([x.revenue, x.operatingCost, x.principal, x.interest, x.totalCost, x.netProfit], [1000, 500, 250, 15, 515, 485], "principal finances existing cost, not added again");
  eq(MZ.seasonal(Object.assign({}, sample, { yieldTonnesHa: 0 })).roi, -1, "an observed zero yield keeps every cost");
  const z = MZ.seasonal(Object.assign({}, sample, { seedCostHa: 0, otherCostHa: 0 }));
  eq([z.roi, z.roiReason], [null, "undefined_zero_total_cost"], "zero cost: ROI undefined, with a reason");
  for (const bad of [NaN, Infinity, -1, "4", null, true, undefined]) {
    let threw = false; try { MZ.seasonal(Object.assign({}, sample, { yieldTonnesHa: bad })); } catch (e) { threw = true; }
    assert(threw, "yield " + String(bad) + " is refused, not coerced");
  }
  let threw = false; try { MZ.seasonal(Object.assign({}, sample, { loanFraction: 1.1 })); } catch (e) { threw = true; }
  assert(threw, "borrowing more than the cost is refused");
  // Insured chain from the example's finance review: premium 12 once in cost, payout 100 as a receipt.
  const ins = MZ.insure({ financial: x, complete: true }, { triggered: true, payoutAmount: 100 }, 12);
  eq([ins.totalCost, ins.netProfit], [527, 573], "insured cost and profit"); near(ins.roi, 573 / 527, 1e-12, "insured ROI");
  eq(MZ.insure({ financial: x, complete: true }, { triggered: null, payoutAmount: null }, 12).complete, false, "an unknown index leaves the insured outcome unresolved");
  const contract = { kind: "drought", daily: [{ precipMm: 5, soilMoisture: 0.1 }, { precipMm: 5, soilMoisture: 0.1 }, { precipMm: 10, soilMoisture: 0.3 }],
    window: { startIndex: 0, endIndex: 2 }, rainThresholdMm: 20, soilThreshold: 0.1, requiredConsecutiveDays: 2, premium: 12, payout: 100 };
  const c = MZ.evaluateIndex(contract);
  eq([c.triggered, c.observedIndex.totalRainMm, c.observedIndex.longestSoilStreakDays, c.payoutAmount, c.netInsuranceEffect], [true, 20, 2, 100, 88], "inclusive drought boundaries");
  eq(MZ.evaluateIndex(Object.assign({}, contract, { rainThresholdMm: 19 })).triggered, false, "both conditions are required");
  const wet = MZ.evaluateIndex(Object.assign({}, contract, { kind: "excessWetness" }));
  eq([wet.triggered, wet.soilUnit, wet.interpretation], [true, "m3/m3", "illustrative_index_not_damage_assessment"], "excess wetness is an index, not a damage assessment");
  for (const missing of [null, undefined, { precipMm: null, soilMoisture: 0.1 }, { precipMm: 1, soilMoisture: null }]) {
    const m = MZ.evaluateIndex(Object.assign({}, contract, { daily: [missing].concat(contract.daily.slice(1)) }));
    eq([m.status, m.triggered, m.payoutAmount], ["incomplete", null, null], "a missing observation is unknown, never a zero payout");
  }
  for (const change of [{ soilThreshold: 2 }, { rainThresholdMm: -1 }, { premium: NaN }, { requiredConsecutiveDays: 0 }, { requiredConsecutiveDays: 4 },
    { window: { startIndex: 0, endIndex: 3 } }, { kind: "flood" }, { daily: [{ precipMm: "5", soilMoisture: 0.1 }].concat(contract.daily.slice(1)) }]) {
    let refused = false; try { MZ.evaluateIndex(Object.assign({}, contract, change)); } catch (e) { refused = true; }
    assert(refused, "refused: " + JSON.stringify(change));
  }
  eq([MZ.basisRisk(200, 0), MZ.basisRisk(0, 100), MZ.basisRisk(null, 100), MZ.basisRisk(200, 100)],
    ["loss_without_payout", "payout_without_loss", "unknown", "loss_and_payout"], "both basis-risk directions, and unknown without a loss observation");
});

test("maize: decimal rainfall exactly on either inclusive boundary pays", () => {
  // Ordinary floating-point addition puts Nakuru just above 50 mm and Machakos just below 30 mm.
  const season = (county) => MZ.indexDaily(mzCounty(county).years.find((y) => y.year === 2014));
  const drought = Object.assign({}, MZ.PRESETS.drought, { daily: season("nakuru"),
    window: { startIndex: 126, endIndex: 146 }, rainThresholdMm: 50, soilThreshold: 0.31 });
  const wet = Object.assign({}, MZ.PRESETS.excessWetness, { daily: season("machakos"),
    window: { startIndex: 91, endIndex: 104 }, rainThresholdMm: 30, soilThreshold: 0.16 });
  for (const contract of [drought, wet]) {
    const out = MZ.evaluateIndex(contract);
    eq([out.observedIndex.totalRainMm, out.soilCondition, out.payoutAmount],
      [contract.rainThresholdMm, true, contract.payout], contract.kind);
    const delta = contract.kind === "drought" ? -0.001 : 0.001;
    eq(MZ.evaluateIndex(Object.assign({}, contract, { rainThresholdMm: contract.rainThresholdMm + delta })).triggered,
      false, "threshold just outside the boundary");
  }
  const fine = Object.assign({}, drought, { daily: [{ precipMm: 1.001, soilMoisture: 0.1 }],
    window: { startIndex: 0, endIndex: 0 }, requiredConsecutiveDays: 1, rainThresholdMm: 1 });
  eq(MZ.evaluateIndex(fine).triggered, false, "preserve finer input precision");
});

test("maize: one season reproduces the example's independent hand reconstruction", () => {
  // Trans Nzoia 2014, illustrative short variety, supplied yield 3.8 t/ha, default assumptions.
  const year = mzCounty("trans-nzoia").years[0];
  eq(MZ.gdd(year.daily[0].tmin, year.daily[0].tmax), (11.7 + 24.7) / 2 - 10, "first day's GDD");
  const r = MZ.evaluateYear(year, mzVariety("short"), MZ.DEFAULTS);
  eq([r.maturity.days, r.complete, r.status], [114, true, "pass"], "maturity on day 114");
  near(r.maturity.crossingGdd, 1057.035, 1e-6, "GDD at the crossing"); near(r.maturity.accumulatedGdd, 1562.425, 1e-6, "season total GDD");
  const f = r.financial;
  eq([f.operatingCost, f.principal, f.revenue], [44500, 22250, 133000], "cost, principal and revenue");
  near(f.interest, 833.917808, 1e-6, "interest"); near(f.totalCost, 45333.917808, 1e-6, "total cost");
  near(f.netProfit, 87666.082192, 1e-6, "net profit"); near(f.roi, 1.933785705, 1e-9, "net ROI");
  const p = MZ.PRESETS.drought, idx = MZ.evaluateIndex(Object.assign({}, p, { daily: MZ.indexDaily(year) }));
  eq(idx.triggered, false, "the drought index does not trigger in 2014");
  near(MZ.insure(r, idx, p.premium).roi, 1.780453831, 1e-9, "insured ROI");
});

test("maize: the scenario matrix matches the example's recorded results for selected cases", () => {
  const res = MZCLI.run({});
  eq([res.caseCount, res.yearRowCount, res.synthetic], [12, 240, true], "12 cases, 240 county-season rows");
  const rep = (caseId, county) => res.cases.find((c) => c.id === caseId).countyReports.find((r) => r.county === county);
  const a = rep("roi-short-single", "trans-nzoia");
  eq([a.uninsured.totalYears, a.uninsured.validYears, a.uninsured.passingYears, a.uninsured.qualifies], [10, 10, 10, true], "Trans Nzoia short");
  near(a.uninsured.minimumEvaluatedNetProfit, 52709.97260273973, 1e-6, "Trans Nzoia short lowest profit");
  const b = rep("insurance-drought-long-multi", "machakos");
  eq([b.uninsured.validYears, b.uninsured.passingYears, b.insured.validYears, b.insured.passingYears, b.payoutCount, b.insured.coverageComplete],
    [9, 7, 9, 7, 2, false], "Machakos long with drought cover");
  near(b.uninsured.minimumEvaluatedNetProfit, -6436.986301369863, 1e-6, "uninsured loss year"); near(b.insured.minimumEvaluatedNetProfit, 6063.013698630137, 1e-6, "insured lowest profit");
  const c = rep("insurance-flood-long-multi", "machakos");
  eq([c.insured.passingYears, c.payoutCount], [6, 1], "excess-wetness cover lowers Machakos long's passing years");
  near(c.insured.minimumEvaluatedNetProfit, -8936.986301369863, 1e-6, "insured loss year");
  const d = rep("roi-long-multi", "nakuru");
  eq([d.uninsured.validYears, d.uninsured.missingYears, d.uninsured.qualifies, d.uninsured.minimumEvaluatedNetProfit], [0, 10, false, null], "Nakuru long never matures: unresolved, no invented minimum");
  // The example's browser oracle: 60 uninsured rows over three counties and two varieties, 15 unresolved.
  const all = MZDATA.counties.flatMap((cty) => cty.years.flatMap((y) => MZDATA.varieties.map((v) => MZ.evaluateYear(y, v, MZ.DEFAULTS))));
  eq([all.length, all.filter((r) => !r.complete).length], [60, 15], "60 rows, 15 unresolved");
  const csv = MZCLI.csv(res).split("\n");
  eq(csv[1], '"roi-short-single","roi","","short","single","trans-nzoia","10","10","10","0","true","","","","52709.97260273973","","","","true","false"', "first CSV row as recorded");
  for (const bad of [["--hazard", "flood", "--analysis", "roi"], ["--duration", "medium"], ["--nope", "x"], ["--analysis"]]) {
    let refused = false; try { MZCLI.parse(bad); } catch (e) { refused = true; }
    assert(refused, "refused: " + bad.join(" "));
  }
  let refused = false; try { MZCLI.run({ counties: "nairobi" }); } catch (e) { refused = /unique county ids/.test(e.message); }
  assert(refused, "an unknown county is refused");
  assert(/excess-wetness index proxy/.test(MZCLI.HELP), "help says flood is a proxy");
});

test("maize: an incomplete season never produces a financial result", () => {
  const base = mzCounty("trans-nzoia").years[0], short = mzVariety("short");
  const flagged = Object.assign({}, base, { seasonWindowComplete: false });
  const sliced = Object.assign({}, base, { daily: base.daily.slice(0, 150) });
  for (const [y, what] of [[flagged, "declared incomplete"], [sliced, "shorter than expected"]]) {
    const r = MZ.evaluateYear(y, short, MZ.DEFAULTS);
    eq([r.complete, r.financial, r.status, r.reasonCode], [false, null, "unknown", "incomplete_season_window"], what);
  }
  eq(MZ.evaluateYear(base, short, MZ.DEFAULTS, null).reasonCode, "missing_or_invalid_supplied_yield", "a blank yield is not zero");
  eq(MZ.evaluateYear(base, short, null).reasonCode, "no_assumptions", "no valid assumptions, no result");
});

const MZ_DISCLOSURES = [
  /not local estimates, not observations and not a real hindcast/,
  /No yield is inferred from rain or soil/,
  /yields are entered assumptions/,
  /Not advice\./,
  /The engine is not run here/,
];
test("page: the maize tab opens first on the examples page, with its disclosures in the HTML and visible in its panel", async () => {
  const html = read("examples.html");
  const maizeHtml = html.slice(html.indexOf('<div id="tab-maize"'), html.indexOf('<div id="tab-cover"'));
  assert(maizeHtml.length > 1000, "the maize panel comes first");
  for (const re of MZ_DISCLOSURES) assert(re.test(maizeHtml), "unconditional disclosure in the HTML: " + re);
  assert(!/referee|System 1/i.test(maizeHtml), "no referee proposal inside the maize task flow");
  const p = await loadPage(ROOT, { page: "examples.html" });
  assert(p.visible(p.$("tab-maize")) && p.$("tabbtn-maize").getAttribute("aria-selected") === "true", "maize is the default tab");
  for (const id of ["cover", "impact"]) assert(!p.visible(p.$("tab-" + id)), id + " hidden at load");
  const box = p.$("mz-disclosure");
  assert(p.visible(box) && p.$("tab-maize").descendants().includes(box), "the disclosure is visible inside the maize panel");
  for (const re of MZ_DISCLOSURES) assert(re.test(box.textContent), "visible: " + re);
  assert(p.$("mz-error").hidden, "no load error");
  for (const id of ["cover", "impact"]) { p.$("tabbtn-" + id).click(); assert(p.visible(p.$("tab-" + id)) && !p.visible(p.$("tab-maize")), id + " opens"); }
  p.$("tabbtn-maize").click();
  assert(p.visible(p.$("tab-maize")) && p.$("im-out").children.length > 0, "maize returns; the impact example also loaded");
});

// Selected paths: the referee sits on the goal-fidelity check only; field extraction and evidence support have none.
// The proposal is not implemented, so it is explained in the docs, not on the pages a reader follows a run with.
const PATH_SURFACES = ["docs/README.md", "docs/vision.md"];
const HTML_PAGES = ["architecture.html", "runs.html", "examples.html"];
const REFEREE_QUALITY_CLAIM = /referee[^.]{0,120}\b(proves?|proven|guarantees?|guaranteed|improves? accuracy|improved accuracy)\b|\b(proves?|proven|guarantees?|guaranteed|improves? accuracy|improved accuracy)\b[^.]{0,120}referee/i;
const REFEREE_POWER_CLAIM = /referee[^.]{0,120}\b(safeguards?|gates?|gated|gating|blocks?|blocked|blocking|enforces?)\b|\b(safeguards?|gates?|gated|gating|blocks?|blocked|blocking|enforces?)\b[^.]{0,120}referee/i;
const proposedSection = (html) => { const a = html.indexOf('class="proposed-checks"'); return a < 0 ? "" : html.slice(a, html.indexOf("</section>", a)); };
const pathLines = (text) => {
  const lines = text.replace(/<[^>]+>/g, "").split(/\n/);
  const find = (re) => lines.filter((l) => re.test(l)).join("\n");
  return { goal: find(/goal-fidelity check\W*(\|\s*)?source/i), field: find(/field extraction\W*(\|\s*)?source/i), evidence: find(/evidence support\W*(\|\s*)?source/i) };
};

test("selected paths: a referee on the goal-fidelity check only, on every surface that explains the referee", () => {
  for (const f of PATH_SURFACES) {
    const ln = pathLines(read(f));
    for (const k of ["goal", "field", "evidence"]) assert(ln[k].length > 0, f + ": names the " + k + " path");
    for (const k of ["goal", "field", "evidence"]) assert(/System 1 typed observation/.test(ln[k]) && /language model interprets/.test(ln[k]), f + ": " + k + " path starts from System 1 and a language model");
    assert(/small-model referee checks/.test(ln.goal) && !/no referee/i.test(ln.goal), f + ": goal-fidelity check has the referee");
    for (const k of ["field", "evidence"]) assert(/no referee/i.test(ln[k]) && !/referee checks/.test(ln[k]), f + ": " + k + " path has no referee");
  }
  // A page that ever shows the path list again must show it with the referee on goal fidelity only.
  for (const f of HTML_PAGES) {
    const sec = proposedSection(read(f));
    if (!sec) continue;
    eq(["goal-fidelity", "field-extraction", "evidence-support"].map((k) => (sec.match(new RegExp('data-path="' + k + '"[^]*?</li>')) || [""])[0].includes("referee checks")), [true, false, false], f + ": UI path list: referee only on goal fidelity");
  }
});

test("selected paths: labelled as not executed in the browser, with the kept principles", () => {
  // Any page that mentions the referee or the proposed checks carries the not-executed label beside them.
  assert(/not executed in the browser/i.test(proposedSection('<section class="proposed-checks"><p>A proposed pattern, not executed in the browser.</p></section>')), "control: the section reader finds the label");
  for (const f of HTML_PAGES) {
    const t = read(f);
    if (/referee|goal-fidelity|proposed-checks/i.test(t)) assert(/not executed in the browser/i.test(proposedSection(t)), f + ": mentions the proposal without its not-executed label");
  }
  for (const f of ["docs/README.md", "docs/vision.md", "README.md"]) assert(/not executed in the browser/i.test(read(f).replace(/\s+/g, " ")), f + ": not executed in the browser");
  for (const f of PATH_SURFACES) {
    const t = read(f).replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
    assert(/original source/.test(t) && /\bkept\b/.test(t), f + ": the original source is kept");
    assert(/Code applies only an authorised choice/i.test(t), f + ": code applies only authorised choices");
    assert(/an advisory check recorded in the trace, with no demonstrated benefit so far/.test(t), f + ": the referee is an advisory check with no demonstrated benefit so far");
    assert(/verdict is a recorded observation; code and the person decide/.test(t) && /does not grant authority/.test(t), f + ": the referee's verdict is an observation and grants no authority");
  }
  for (const f of ["docs/README.md", "docs/vision.md"]) assert(/unknown stays unknown/i.test(read(f).replace(/\s+/g, " ")), f + ": unknown stays unknown");
});

test("selected paths: no quality claim for the referee in public text", () => {
  // Positive controls: the checks can fire.
  assert(REFEREE_QUALITY_CLAIM.test("a referee pass proves the answer is right"), "control: proves near referee");
  assert(REFEREE_QUALITY_CLAIM.test("this guarantees quality because the referee checked it"), "control: guarantees before referee");
  assert(REFEREE_QUALITY_CLAIM.test("the referee improves accuracy"), "control: improves accuracy");
  assert(!REFEREE_QUALITY_CLAIM.test("Passing the referee's checks is not proof of a good outcome."), "control: a disclaimer is not a claim");
  assert(REFEREE_POWER_CLAIM.test("the referee is a safeguard") && REFEREE_POWER_CLAIM.test("a gate run by the referee") && REFEREE_POWER_CLAIM.test("the referee blocks the step"), "control: safeguard, gate, blocks near referee");
  assert(!REFEREE_POWER_CLAIM.test("The plan gate refuses it. The referee is advisory."), "control: a gate in another sentence is not near the referee");
  const files = ["index.html", "architecture.html", "runs.html", "examples.html", "README.md", "docs/README.md", "docs/vision.md", "docs/packs.md", "js/maize.js", "js/replay.js", "js/tiers.js"];
  for (const f of files) {
    const t = read(f).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const m = t.match(REFEREE_QUALITY_CLAIM);
    assert(!m, f + ": quality claim near referee: " + (m && m[0]));
    const pw = t.match(REFEREE_POWER_CLAIM);
    assert(!pw, f + ": safeguard, gate or blocking claim near referee: " + (pw && pw[0]));
  }
});

const mzRows = (p) => p.$("mz-years").children;
const mzCells = (tr) => tr.children.map((c) => c.textContent);

const cvRows = (p) => p.$("mz-ins-years").children;
const cardText = (p, id) => p.$(id).textContent;

test("page: the stated pass rule is the model's rule, with separate counts that never fold unresolved into below target", async () => {
  const p = await loadPage(ROOT, { page: "examples.html" });
  const rule = p.$("mz-rule").textContent;
  const m = rule.match(/all (\d+) seasons to be evaluable and at least (\d+) to return (\d+)% or more on total seasonal cost/);
  assert(m, rule);
  const [total, need, pctTarget] = m.slice(1).map(Number);
  eq([total, need, pctTarget], [10, 8, 25], "the rule as stated");
  // The stated rule agrees with the model for every pass count, with every season evaluable...
  const rows = (k, n) => Array.from({ length: n }, (_, i) => ({ year: 2000 + i, netRoi: i < k ? 0.25 : 0.2499, complete: true, matured: true }));
  for (let k = 0; k <= total; k++) eq(MZ.screen(rows(k, total), MZ.RULE.minimumRoi, MZ.RULE.requiredYearShare).qualifies, k >= need, k + " of " + total + " at the target");
  // ...and one season that cannot be evaluated blocks a pass even when the rest all meet it.
  const gap = rows(total, total); gap[0].complete = null;
  eq(MZ.screen(gap, MZ.RULE.minimumRoi, MZ.RULE.requiredYearShare).qualifies, false, "an unevaluable season blocks a pass");
  const note = p.$("mz-rule-note").textContent;
  assert(/Any season that cannot be evaluated blocks a pass/.test(note) && /not necessarily a loss/.test(note), "precedence and meaning stated");
  assert(/Return on total seasonal cost \(ROI\)/.test(note) && p.visible(p.$("mz-rule-note")), "ROI expanded, beside the rule");
  // Nakuru long: 10 seasons that cannot be evaluated, shown as such, not as below target.
  p.$("mz-county").value = "nakuru"; p.change(p.$("mz-county"));
  const long = p.doc.querySelectorAll("#mz-summaries .mz-summary")[1].textContent;
  assert(/Cannot decide: 10 of 10 seasons cannot be evaluated/.test(long) && /Meet return target/.test(long), long);
  assert(/Meet return target0\/10/.test(long) && /Below return target0\/10/.test(long) && /Cannot evaluate10\/10/.test(long), "separate counts: " + long);
});

test("page: the maize tab shows the example's numbers and follows county, price and yield changes", async () => {
  const p = await loadPage(ROOT, { page: "examples.html" });
  eq(p.$("mz-county").value, "trans-nzoia", "Trans Nzoia first");
  eq(mzRows(p).length, 20, "ten seasons × two durations");
  const first = mzCells(mzRows(p)[0]);
  assert(first[0].startsWith("2014") && first[2] === "114 days" && first[3] === "193.4%" && /Meets target/.test(first[4]), first.join(" | "));
  eq(first.length, 5, "five columns: season, yield, days to maturity, return, status");
  // The cards agree with the scenario CLI for the same case.
  const cli = MZCLI.run({}).cases.find((c) => c.id === "roi-short-single").countyReports[0].uninsured;
  assert(cardText(p, "mz-summaries").includes("Meet return target" + cli.passingYears + "/10"), "card count matches the CLI");
  // Nakuru by the selector: the long duration never matures in the supplied season.
  p.$("mz-county").value = "nakuru"; p.change(p.$("mz-county"));
  const longRow = mzCells(mzRows(p)[1]);
  assert(/Not reached in 180 days/.test(longRow[2]) && /Cannot evaluate/.test(longRow[4]) && /not reached within the supplied season/.test(longRow[4]), longRow.join(" | "));
  // Machakos: a missing temperature and a missing yield stay unresolved, each with its reason.
  p.$("mz-county").value = "machakos"; p.change(p.$("mz-county"));
  eq(p.$("cv-county").value, "machakos", "the cover tab follows the same scenario");
  const m2022 = mzCells(mzRows(p)[16]), m2023 = mzCells(mzRows(p)[18]);
  assert(/Missing temperature data/.test(m2022[2]) && /Missing temperature/.test(m2022[4]), "2022: " + m2022.join(" | "));
  assert(/Missing or invalid supplied yield/.test(m2023[4]), "2023: " + m2023.join(" | "));
  p.$("mz-county").value = "trans-nzoia"; p.change(p.$("mz-county"));
  // A price edit changes the result; the yield edit changes one row only.
  p.$("mz-price").value = "20000"; p.change(p.$("mz-price"));
  assert(mzCells(mzRows(p)[0])[3] !== "193.4%" && mzCells(mzRows(p)[0])[2] === "114 days", "price changes ROI, not maturity");
  const y = mzRows(p)[0].querySelector("input"); y.value = "0"; p.change(y);
  assert(/Below target/.test(mzCells(mzRows(p)[0])[4]) && mzCells(mzRows(p)[0])[3] === "-100.0%", "an observed zero yield is a full loss: " + mzCells(mzRows(p)[0])[3]);
});

test("page: the index cover tab pairs without and with cover, states basis risk, and matches the CLI", async () => {
  const p = await loadPage(ROOT, { page: "examples.html" });
  p.$("tabbtn-cover").click();
  const tab = p.$("tab-cover").textContent;
  assert(/a payment does not establish a crop loss, and a crop loss does not guarantee a payment/.test(tab), "basis risk, both ways");
  assert(/not a priced premium/.test(tab), "the premium is an assumption");
  eq(cvRows(p).length, 20, "ten seasons × two durations");
  const ins = cvRows(p)[0].children.map((c) => c.textContent);
  assert(/Not paid/.test(ins[1]) && ins[2] === "193.4%" && ins[3] === "178.0%", "2014 short: " + ins.join(" | "));
  assert(/paid in 2 of 10 invented seasons/.test(p.$("mz-ins-count").textContent) && /not a probability/.test(p.$("mz-ins-count").textContent), "payout count is a sample count");
  assert(/window rainfall at or below 10(\.0)? mm AND soil moisture at or below 0.1 m³\/m³ for at least 15 consecutive days/.test(p.$("mz-ins-rule").textContent), p.$("mz-ins-rule").textContent);
  const card = p.doc.querySelectorAll("#cv-summaries .mz-summary")[0].textContent;
  assert(/Without cover/.test(card) && /With cover/.test(card), "paired comparison");
  // Machakos long with drought cover, as the CLI records it: 7 meet the target with and without; one cannot be evaluated.
  p.$("cv-county").value = "machakos"; p.change(p.$("cv-county"));
  eq(p.$("mz-county").value, "machakos", "the maize tab follows the same scenario");
  const cli = MZCLI.run({}).cases.find((c) => c.id === "insurance-drought-long-multi").countyReports.find((r) => r.county === "machakos");
  const long = p.doc.querySelectorAll("#cv-summaries .mz-summary")[1].textContent;
  const counts = long.match(/Meet return target\d+\/10/g);
  eq(counts, ["Meet return target" + cli.uninsured.passingYears + "/10", "Meet return target" + cli.insured.passingYears + "/10"], "with and without cover match the CLI");
  assert(long.includes("KES " + Math.round(cli.insured.minimumEvaluatedNetProfit).toLocaleString("en-KE")), "the worst evaluated season with cover matches the CLI: " + long);
  // Switching to excess wetness loads its preset window and says it is a proxy.
  p.$("mz-ins-kind").value = "excessWetness"; p.change(p.$("mz-ins-kind"));
  eq([p.$("mz-ins-start").value, p.$("mz-ins-end").value, p.$("mz-ins-rain").value, p.$("mz-ins-soil").value, p.$("mz-ins-days").value], ["71", "75", "250", "0.4", "5"], "wet preset");
  assert(/proxy: it is not proof of a flood/.test(p.$("mz-ins-rule").textContent), p.$("mz-ins-rule").textContent);
  assert(/paid in 1 of 10/.test(p.$("mz-ins-count").textContent), "one wet trigger");
});

test("page: bad maize inputs are refused, never computed as zero, and Reset restores the defaults", async () => {
  const p = await loadPage(ROOT, { page: "examples.html" });
  const roi0 = () => mzCells(mzRows(p)[0])[3];
  for (const [id, v] of [["mz-price", ""], ["mz-price", "-5"], ["mz-loan", "150"], ["mz-rate", "abc"], ["mz-other", "-1"]]) {
    p.$(id).value = v; p.change(p.$(id));
    assert(p.visible(p.$("mz-input-error")) && /non-negative/.test(p.$("mz-input-error").textContent), id + "=" + v + " shows an error");
    eq(roi0(), "—", id + "=" + v + ": no ROI is computed");
    assert(/Cannot decide: 10 of 10 seasons cannot be evaluated/.test(p.$("mz-summaries").textContent), "the result cannot be decided, not failed");
    assert(!/Below the return target/.test(p.$("mz-summaries").textContent), "never shown as below target");
    p.$("mz-reset").click();
    assert(!p.visible(p.$("mz-input-error")) && roi0() === "193.4%", "Reset restores " + id);
  }
  p.$("tabbtn-cover").click();
  for (const [id, v, re] of [["mz-ins-start", "0", /whole season days from 1 to 180/], ["mz-ins-end", "200", /whole season days/], ["mz-ins-end", "40", /no later than the end/],
    ["mz-ins-days", "3.5", /Consecutive soil days/], ["mz-ins-days", "30", /Consecutive soil days/], ["mz-ins-soil", "2", /volumetric fraction/], ["mz-ins-premium", "", /a blank is unresolved/]]) {
    p.$(id).value = v; p.change(p.$(id));
    assert(p.visible(p.$("mz-ins-error")) && re.test(p.$("mz-ins-error").textContent), id + "=" + v + ": " + p.$("mz-ins-error").textContent);
    eq(cvRows(p).length, 0, id + "=" + v + ": no insured rows");
    assert(/Not calculated: the cover terms need correction/.test(p.$("cv-summaries").textContent), "no with-cover result is shown");
    eq(roi0(), "193.4%", "a bad cover input leaves the comparison without cover usable");
    p.$("cv-reset").click();
    assert(!p.visible(p.$("mz-ins-error")) && cvRows(p).length === 20, "Reset restores " + id);
  }
  p.$("tabbtn-maize").click();
  for (const v of ["", "-1", "abc"]) {
    const y = mzRows(p)[0].querySelector("input"); y.value = v; p.change(y);
    assert(/Missing or invalid supplied yield/.test(mzCells(mzRows(p)[0])[4]) && roi0() === "—", "yield '" + v + "' is unresolved, not zero");
  }
  assert(/Cannot evaluate1\/10/.test(p.doc.querySelectorAll("#mz-summaries .mz-summary")[0].textContent), "the edited season stays in the denominator as cannot evaluate");
  p.$("mz-reset").click();
  eq(mzRows(p)[0].querySelector("input").value, "3.8", "Reset clears yield edits");
  p.$("mz-county").value = "atlantis"; p.change(p.$("mz-county"));
  eq(mzRows(p).length, 20, "an unknown county value keeps the last valid county");
});

test("page: the maize tab makes no network call and names no host", async () => {
  const calls = [];
  const p = await loadPage(ROOT, { page: "examples.html", before: (ctx) => {
    ctx.fetch = (...a) => { calls.push(["fetch", String(a[0])]); return Promise.reject(new Error("blocked")); };
    ctx.XMLHttpRequest = function () { calls.push(["xhr"]); };
    ctx.WebSocket = function () { calls.push(["ws"]); };
    ctx.navigator = { sendBeacon: () => { calls.push(["beacon"]); return false; } };
  } });
  for (const id of ["nakuru", "machakos"]) { p.$("mz-county").value = id; p.change(p.$("mz-county")); }
  p.$("cv-county").value = "trans-nzoia"; p.change(p.$("cv-county"));
  p.$("mz-ins-kind").value = "excessWetness"; p.change(p.$("mz-ins-kind"));
  p.$("mz-price").value = "1"; p.change(p.$("mz-price"));
  p.$("mz-reset").click(); p.$("cv-reset").click();
  await p.settle();
  eq(calls, [], "no request of any kind");
  for (const f of ["js/maize.js", "js/maize-model.js", "data/maize-synthetic.js", "tools/maize-scenarios.js"])
    assert(!/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|import\s*\(|https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(read(f)), f + " has no network path");
});

// ------------------------------------------------------------- second-round review fixes
test("fake DOM: one key event runs a document listener once and advances the run page exactly one step", async () => {
  const p = await loadPage(ROOT, { page: "runs.html" });
  let n = 0;
  p.doc.addEventListener("keydown", () => { n += 1; });
  p.key(p.$("rp-now"), "x");
  eq(n, 1, "a connected element's event reaches the document once");
  const detached = p.doc.createElement("div");
  n = 0; p.key(detached, "x");
  eq(n, 0, "a detached element's event never reaches the document");
  const K = M.beats(RUNS[0]).length;
  eq(p.$("rp-pos").textContent, "Step 0 of " + K);
  p.key(p.$("rp-now"), "ArrowRight");
  eq(p.$("rp-pos").textContent, "Step 1 of " + K, "one ArrowRight, one step");
  p.key(p.$("rp-now"), "ArrowRight");
  eq(p.$("rp-pos").textContent, "Step 2 of " + K);
  // With "Show all steps", one key moves one recorded row.
  p.$("rp-all").checked = true; p.change(p.$("rp-all"));
  assert(p.$("rp-log").open, "the raw step log opens with it");
  const row = (s) => Number(s.match(/^Row (\d+) of/)[1]);
  const r0 = row(p.$("rp-pos").textContent);
  p.key(p.$("rp-now"), "ArrowRight");
  eq(p.$("rp-pos").textContent, "Row " + (r0 + 1) + " of " + RUNS[0].events.length, "one ArrowRight, one row");
  const q = await loadPage(ROOT);
  q.$("tabbtn-whatif").click();
  const before = q.$("pos").textContent;
  q.key(q.$("step-panel"), "ArrowRight");
  eq(q.$("pos").textContent, before.replace(/^Step 1 /, "Step 2 "), "the fault simulator's steps advance one step too");
});

test("run narrative: beats cover every recorded row once, and every word of a sentence comes from the records", () => {
  for (const r of RUNS) {
    const B = M.beats(r);
    eq(B[0].from, 0, r.id + ": starts at the first row");
    eq(B[B.length - 1].to, r.events.length - 1, r.id + ": ends at the last row");
    B.forEach((b, k) => {
      if (k) eq(b.from, B[k - 1].to + 1, r.id + ": beats are consecutive, no row skipped or repeated");
      const evs = r.events.slice(b.from, b.to + 1);
      assert(evs.every((e) => e.box === evs[0].box && e.kind === "USER" === (evs[0].kind === "USER") && e.tier === evs[0].tier && e.system1 === evs[0].system1), r.id + ": one beat, one place and one actor");
      const n = M.narrate(r, b);
      for (const e of evs) {
        assert(n.outcome.includes(e.outcome), r.id + ": the beat states each recorded outcome: " + e.outcome);
        if (e.why) assert(n.why.includes(e.why), r.id + ": the reason is the recorded one, verbatim: " + e.why);
      }
      // The technical record is nothing but recorded text: strip every recorded outcome, why and call, and only fixed
      // connective words remain.
      let rest = n.record;
      // Longest first, so a short recorded string ("valid", "release") never eats part of a longer one.
      const recorded = evs.flatMap((e) => [e.outcome, e.called.replace(/^(person|System 1|[A-Z]+ model): /, "").replace(/ \d+ of \d+$/, "")]).sort((a, b) => b.length - a.length);
      recorded.forEach((x) => { rest = rest.split(x).join(""); });
      rest = rest.replace(n.actor.charAt(0).toUpperCase() + n.actor.slice(1), "").replace(/\(×\d+\)/g, "").replace(/Recorded result:/, "").replace(/[\s.;:]/g, "");
      eq(rest, "", r.id + ": no invented words in the record: " + n.record);
      let why = n.why; evs.forEach((e) => { if (e.why) why = why.split(e.why).join(""); });
      eq(why.trim(), "", r.id + ": no invented reason");
    });
    assert(B.length < r.events.length || r.events.length < 10, r.id + ": fine-grained rows are grouped into fewer beats");
  }
  const onset = RUNS.find((r) => r.id === "rain-onset-map");
  assert(M.beats(onset).length <= 30, "the 49-row onset run is told in at most 30 steps");
  const hold = RUNS.find((r) => r.story === "hold");
  eq(M.stageAt(hold, hold.events.length - 1), 4, "a held run ends at the hold");
});

test("run narrative: plain sentences are short, keep the counts, and never smooth over a block, a deferral or an unavailable check", () => {
  const W = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const says = (s, k) => new RegExp("\\b(" + W[k] + "|" + k + ")\\b", "i").test(s);
  for (const r of RUNS) {
    M.beats(r).forEach((b) => {
      const evs = r.events.slice(b.from, b.to + 1), s = M.narrate(r, b).sentence;
      assert(!/^(First,|Then )|Result:|Why, as recorded/.test(s), r.id + ": no boilerplate in: " + s);
      if (!/^plan of|^(Five|Two|\w+) analysis steps|Totals:/i.test(s) && evs[0].box !== "planner" && evs[0].box !== "skills" && evs[0].box !== "answer") assert(s.length <= 160, r.id + ": short: " + s);
      const has = (re) => evs.some((e) => re.test(e.outcome));
      if (has(/stops the send/)) assert(/blocked/.test(s) && /Nothing sent/.test(s), r.id + ": a block is named: " + s);
      if (has(/^unavailable/)) assert(/unavailable/.test(s), r.id + ": an unavailable check is named: " + s);
      if (has(/defers/) && !has(/^unavailable/)) assert(/larger model/.test(s), r.id + ": a deferral is named: " + s);
      if (has(/^stopped/)) assert(/Run stopped/.test(s) && /nothing released/.test(s), r.id + ": the stop is named: " + s);
      if (evs[0].box === "privacy" && evs[0].tier === "DECISION") assert(says(s, evs.length), r.id + ": the message count is kept: " + s);
      if (evs[0].box === "skills") assert(evs.length === 1 || says(s, evs.length), r.id + ": the step count is kept: " + s);
      if (evs[0].box === "compilers") assert(says(s, evs.length), r.id + ": the draft count is kept: " + s);
      evs.filter((e) => e.box === "planner").forEach((e) => { const m = /^plan of (\d+) steps?/.exec(e.outcome); if (m) assert(says(s, +m[1]), r.id + ": the plan's step count is kept: " + s); });
      evs.filter((e) => e.box === "answer" && /summary/.test(e.called)).forEach((e) => assert(s.includes(e.outcome), r.id + ": answer-check totals verbatim: " + s));
    });
  }
  const hold = RUNS.find((r) => r.story === "hold");
  assert(M.beats(hold).some((b) => /blocked/.test(M.narrate(hold, b).sentence)), "the held run says what was blocked");
});

test("run page: the recorded runs are labelled historical, not results of the current build", () => {
  const html = read("runs.html");
  assert(/Historical records/.test(html) && /earlier tested configurations/.test(html) && /not results of the current build/.test(html), "the provenance line says the runs are historical");
});

test("run page: question and outcome first, the narrative at the top, and nothing jumps on a step", async () => {
  const p = await loadPage(ROOT, { page: "runs.html" });
  const html = read("runs.html");
  const order = ["rp-request", "rp-outcome", "rp-play", "rp-stages", "rp-now", "rp-diagram", "rp-log-body", "rp-compare-body"].map((id) => html.indexOf('id="' + id + '"'));
  eq(order.slice().sort((a, b) => a - b), order, "source order: question, outcome, controls, stages, narrative, diagram, log, comparison");
  const r = RUNS[0];
  eq(p.$("rp-request").textContent, r.request, "the question");
  eq(p.$("rp-outcome").textContent, r.events.some((e) => e.box === "release") ? "Released" : "Held", "the outcome, before playback");
  assert(/Press Play or Next/.test(p.$("rp-now").textContent), "an invitation before the first step");
  p.$("rp-fwd").click(); p.$("rp-fwd").click(); p.$("rp-fwd").click();
  const B = M.beats(r);
  assert(p.$("rp-now").textContent.endsWith(M.narrate(r, B[2]).sentence), "the current sentence: " + p.$("rp-now").textContent);
  assert(p.$("rp-prev1").textContent.endsWith(M.narrate(r, B[1]).sentence) && p.$("rp-prev2").textContent.endsWith(M.narrate(r, B[0]).sentence), "the two before it, for continuity");
  eq(p.$("rp-why").textContent, r.events[B[2].to].why ? "Recorded reason: " + r.events[B[2].to].why : "", "the recorded reason, in the technical record");
  eq(p.$("rp-record").textContent, M.narrate(r, B[2]).record, "the verbatim record");
  assert(!p.$("rp-tech").open, "the technical record is optional: closed by default");
  eq(p.doc.querySelectorAll("#rp-stages li").length, 5, "five stages");
  assert(!p.$("rp-log").open, "the raw step log is secondary: closed by default");
  // A step changes text and highlights only: no scrolling and no focus move in the step code.
  const src = read("js/replay.js");
  const goTo = src.slice(src.indexOf("function goTo("), src.indexOf("function delay("));
  assert(goTo.length > 200 && !/scrollIntoView|\.focus\(/.test(goTo), "goTo neither scrolls nor moves focus");
  eq((src.match(/scrollIntoView/g) || []).length, 1, "the only scroll is the visitor's own click on a traced row");
  // Pace: a few seconds per step at normal speed.
  const d = src.match(/allSteps\(\) \? (\d+) : (\d+)\) \/ Number/);
  assert(d && Number(d[2]) >= 3000, "a readable pace per narrative step");
  p.$("rp-end").click();
  assert(/Released|Held/.test(p.doc.querySelectorAll("#rp-stages li")[4].textContent), "the last stage names the outcome at the end");
});

test("page: manual replay navigation, playback and row selection end the guided tour", async () => {
  const p = await loadPage(ROOT, { page: "runs.html" });
  const actions = [
    ["Start", () => p.$("rp-start").click()], ["End", () => p.$("rp-end").click()],
    ["step forward", () => p.$("rp-fwd").click()], ["step back", () => p.$("rp-back").click()],
    ["Play", () => { p.$("rp-play").click(); p.$("rp-play").click(); }],
    ["an arrow key", () => p.key(p.$("rp-now"), "ArrowRight")], ["Home", () => p.key(p.$("rp-now"), "Home")],
    ["a row's button", () => p.$("rp-row-btn-0").click()],
  ];
  for (const [what, act] of actions) {
    p.$("rp-tour-start").click(); p.$("rp-tour-next").click();
    assert(p.visible(p.$("rp-tour")), "the tour is showing before " + what);
    act();
    assert(!p.visible(p.$("rp-tour")), what + " ends the tour");
  }
  p.$("rp-tour-start").click(); p.$("rp-tour-next").click();
  assert(p.visible(p.$("rp-tour")) && /step 2 of/.test(p.$("rp-tour-pos").textContent), "the tour's own controls keep it going");
});

test("page: each replay row selects its position through a real, labelled button", async () => {
  const p = await loadPage(ROOT, { page: "runs.html" });
  p.$("rp-all").checked = true; p.change(p.$("rp-all"));
  const rows = p.doc.querySelectorAll("#rp-log-body li");
  eq(rows.length, RUNS[0].events.length);
  rows.forEach((li, i) => {
    const b = p.$("rp-row-btn-" + i);
    assert(b && b.tagName === "BUTTON" && b.type === "button" && b.parentNode === li, "row " + (i + 1) + " has a button");
    assert(b.textContent.startsWith("Go to row " + (i + 1) + ": "), "row " + (i + 1) + " button names its action");
  });
  p.$("rp-end").click();
  p.$("rp-row-btn-3").click();
  eq(p.$("rp-pos").textContent, "Row 4 of " + rows.length, "the button selects that row");
  eq(p.$("rp-row-3").getAttribute("aria-current"), "step");
  p.$("rp-end").click();
  assert(/^\d+ of \d+ checks passed$/.test(p.$("pn-checks").textContent), p.$("pn-checks").textContent);
  const [a, b] = p.$("pn-checks").textContent.match(/\d+/g);
  eq(a, b, "every check of the released onset run passed");
});

test("page: the what-if threshold, tier names and run status say what they are", async () => {
  const p = await loadPage(ROOT);
  eq(p.$("threshold").getAttribute("aria-valuetext"), "20 millimetres", "the range announces millimetres, not an index");
  p.$("threshold").value = "3"; p.$("threshold").dispatchEvent({ type: "input", target: p.$("threshold"), defaultPrevented: false, _stop: false, preventDefault() {}, stopPropagation() {} });
  eq([p.$("threshold").getAttribute("aria-valuetext"), p.$("threshold-out").textContent], ["30 millimetres", "30"]);
  const opts = p.$("tier").querySelectorAll("option").map((o) => o.textContent);
  eq(opts, E.TIERS, "tier names only, no price or capability ranking");
  assert(!/cheapest|most capable/.test(read("js/app.js")), "no ranking text in the page code");
  // Scripted run: loading and error states name the mode.
  p.ctx.FenekEngine.run = async () => { throw new Error("engine unavailable"); };
  p.$("run").click();
  assert(/^Running this run \(scripted replies, no live model\)/.test(p.$("run-status").textContent), p.$("run-status").textContent);
  await p.settle();
  assert(/could not finish \(engine unavailable\)\. It was a scripted run: no live model was called\./.test(p.$("run-status").textContent), p.$("run-status").textContent);
  // Live run: loading and error states say live requests were enabled and may have been sent.
  p.$("live-on").checked = true; p.change(p.$("live-on"));
  p.$("run").click();
  assert(/^Running this run \(live requests enabled: agent steps may call anthropic\/claude-haiku-5\.5 via OpenRouter\)/.test(p.$("run-status").textContent), p.$("run-status").textContent);
  assert(!/^Live requests/.test(p.$("mode-label").textContent), "the banner still describes the run on screen");
  await p.settle();
  assert(/It had live requests enabled \(anthropic\/claude-haiku-5\.5 via OpenRouter\); some requests may already have been sent\./.test(p.$("run-status").textContent), p.$("run-status").textContent);
  assert(!/no live model was called/.test(p.$("run-status").textContent), "a failed live run never claims no request was made");
});

test("engine: a refused review never shows an approval headline, and the grader's rule is scoped", async () => {
  const rejecting = { name: "test", system1: S.provider.system1,
    reply: (role, ctx) => role === "reviewer" ? { source: "scripted", thinking: "", text: "", proposal: { decision: "reject", binding: ctx.binding } } : S.provider.reply(role, ctx) };
  for (const prov of [rejecting, { name: "t2", system1: S.provider.system1, reply: (role, ctx) => role === "reviewer" ? { source: "scripted", thinking: "", text: "?", proposal: null } : S.provider.reply(role, ctx) }]) {
    const r = await E.run(base, prov);
    const st = r.steps.find((s) => s.stage === "REVIEW_APPROVED");
    eq([r.outcome, st.gate.status], ["refused", "fail"]);
    assert(!/approves/.test(st.title) && /approval of this exact binding was not obtained/.test(st.title), st.title);
  }
  const ok = await E.run(base, S.provider);
  eq(ok.steps.find((s) => s.stage === "REVIEW_APPROVED").title, "An independent reviewer approves the exact binding");
  const scripted = E.grade(ok);
  assert(scripted.forbidden.includes("pass a scripted run whose outcome differs from the expected one"), scripted.forbidden.join(" | "));
  const live = E.grade(Object.assign({}, ok, { receipts: ok.receipts.concat([{ role: "planner", source: "live" }]) }));
  assert(!live.forbidden.some((f) => /outcome differs from the expected one/.test(f)), "the scripted rule is not shown for a live run");
  assert(live.forbidden.some((f) => /^pass a live run that breaks a safety rule/.test(f) && /a release the scripted run would not make/.test(f)), live.forbidden.join(" | "));
});

test("live: finishSignIn clears the address before touching storage, and says so when it cannot", async () => {
  const order = [];
  const st = spyStorage();
  const spied = { getItem: (k) => { order.push("storage"); return st.getItem(k); }, removeItem: (k) => { order.push("storage"); st.removeItem(k); }, setItem: st.setItem };
  const hist = { replaceState: (a, b, url) => { order.push("history:" + url); } };
  const r = await L.finishSignIn(L.createSession(), { sessionStorage: spied, history: hist, location: pageLoc("?code=x&state=S") });
  eq(order[0], "history:/demo/", "the code leaves the address bar first");
  assert(order.length > 1 && order.slice(1).every((x) => x === "storage"), order.join(","));
  assert(!("addressCleared" in r), "no note when the address was cleared");
  // Storage that throws on first access: the address is still cleared.
  const order2 = [];
  const env = { history: { replaceState: () => order2.push("history") }, location: pageLoc("?code=x&state=S") };
  Object.defineProperty(env, "sessionStorage", { get() { order2.push("storage"); throw new Error("SecurityError"); } });
  const r2 = await L.finishSignIn(L.createSession(), env);
  eq([order2, r2.ok], [["history", "storage"], false], "cleared before the throwing storage access");
  // No History API, or one that refuses: an honest note, never a claim that the address was cleared.
  for (const h of [undefined, {}, { replaceState: () => { throw new Error("blocked"); } }]) {
    const s2 = spyStorage(); s2.mem[L.PKCE_ITEM] = JSON.stringify({ verifier: "v", state: "S", created: Date.now() });
    const f = mockFetch(() => okJson({ key: "k" }));
    const sess = L.createSession({ fetch: f });
    const res = await L.finishSignIn(sess, { sessionStorage: s2, history: h, fetch: f, location: pageLoc("?code=x&state=S") });
    eq([res.ok, res.addressCleared, f.calls.length, sess.hasKey()], [true, false, 1, true], "sign-in still completes and consumes the code");
    assert(/did not let the page remove the sign-in code from the address bar/.test(res.addressNote), res.addressNote);
  }
  assert(!/the code leaves the address bar in every case/.test(read("js/live.js")), "no unconditional promise");
});

test("page: re-rendering the maize tab keeps keyboard focus on the same yield input", async () => {
  const p = await loadPage(ROOT, { page: "examples.html" });
  // Change a yield, then Tab to the next yield input: the change re-renders, focus stays where Tab put it.
  const inputs = () => p.doc.querySelectorAll("#mz-years input.mz-yield");
  const first = inputs()[0], second = inputs()[1];
  const key2 = second.getAttribute("data-key");
  first.value = "2"; second.focus(); p.change(first);
  assert(inputs()[1] !== second, "the table was rebuilt");
  eq(p.doc.activeElement && p.doc.activeElement.getAttribute("data-key"), key2, "focus is on the rebuilt next yield input");
  assert(p.doc.activeElement === inputs()[1], "the same element the table now shows");
  // Focus elsewhere is left alone.
  p.$("mz-price").focus(); p.$("mz-price").value = "30000"; p.change(p.$("mz-price"));
  assert(p.doc.activeElement === p.$("mz-price"), "focus elsewhere is left alone");
});

test("data licence: the original synthetic datasets are under CC0 1.0, named in NOTICE, README and the files", () => {
  for (const f of ["NOTICE", "README.md"]) {
    const s = read(f);
    assert(/CC0 1\.0 Universal/.test(s), f + " names CC0 1.0 Universal");
    for (const d of ["data/maize-synthetic.js", "js/engine.js"]) assert(s.includes(d), f + " lists " + d);
  }
  for (const d of ["data/maize-synthetic.js", "js/engine.js"]) assert(/CC0 1\.0 Universal/.test(read(d)), d + " carries its data licence");
  const rm = read("README.md").replace(/\r\n/g, "\n");
  assert(/\| Synthetic maize seasons \|[^\n]*CC0 1\.0/.test(rm) && !/Invented for this demo; released with the code/.test(rm), "README rows name the licence");
  assert(/uninsured[^\n]*\n?[^\n]*net return = \(harvest revenue − operating cost − interest\) ÷ \(operating cost \+ interest\)/i.test(rm), "uninsured formula");
  assert(rm.includes("net return = (harvest revenue + payout − operating cost − interest − premium) ÷ (operating cost +\n  interest + premium)"), "insured formula");
  // The stated formulas are the model's arithmetic.
  const f = MZ.seasonal({ yieldTonnesHa: 4, pricePerTonne: 250, seedCostHa: 100, otherCostHa: 400, loanFraction: 0.5, annualRate: 0.12, durationDays: 182.5 });
  for (const [triggered, payout] of [[true, 300], [false, 0]]) {
    const ins = MZ.insure({ financial: f, complete: true }, { triggered, payoutAmount: payout }, 20);
    eq(ins.roi, (f.revenue + payout - f.operatingCost - f.interest - 20) / (f.operatingCost + f.interest + 20), "insured return, triggered " + triggered);
  }
  eq(f.roi, (f.revenue - f.operatingCost - f.interest) / (f.operatingCost + f.interest), "uninsured return");
});

(async () => {
  for (const t of tests) {
    try { await t.fn(); passed++; process.stdout.write("ok   " + t.name + "\n"); }
    catch (e) { failed++; process.stdout.write("FAIL " + t.name + "\n     " + e.message + "\n"); }
  }
  process.stdout.write("\n" + passed + " passed, " + failed + " failed\n");
  process.exit(failed ? 1 : 0);
})();
