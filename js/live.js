/* Fenek Kit: optional Live mode through OpenRouter.
 *
 * Off by default. When on, the agent steps (compilers, planner, reviewer, verifier) ask a real
 * model through OpenRouter's chat completions endpoint, straight from the browser. System 1 is
 * never called live: it stays scripted.
 *
 * Hard limits, enforced here and pinned by tests/run.js:
 *   - at most 10 calls per page load (attempts count, failures included), one counter shared by every
 *     session this page load creates
 *   - max_tokens 300 per call
 *   - a 20 second timeout per call
 *   - the key lives only in this closure: never in localStorage or sessionStorage, never logged,
 *     never sent anywhere but openrouter.ai
 * A failed call, a missing key, a spent cap or a browser without request cancellation falls back to
 * the scripted reply and says so. A live reply goes through the same deterministic gates as a scripted one.
 * Model tiers are simulated roles in Live mode: every rung calls the one model the visitor picked.
 */
(function (root) {
  "use strict";

  const LIMITS = Object.freeze({ maxCalls: 10, maxTokens: 300, timeoutMs: 20000 });
  const CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";
  const KEYS_URL = "https://openrouter.ai/api/v1/auth/keys";
  const AUTH_URL = "https://openrouter.ai/auth";
  const MODELS = Object.freeze([
    { id: "anthropic/claude-haiku-5.5", label: "Claude Haiku 5.5 (default, paid per token)" },
    { id: "nvidia/nemotron-3.5-lightning:free", label: "Nemotron 3.5 Lightning (free tier)" },
    { id: "meta/muse-ember-1.1:free", label: "Muse Ember 1.1 (free tier)" },
  ]);

  function prompts(role, ctx) {
    const g = ctx.goal;
    const json = "Reply with ONE JSON object and nothing else.";
    if (role === "compiler") {
      // The compiler gets the person's message and the profile's fixed values only, never the trusted goal.
      const p = ctx.profile;
      return {
        system: "You are a goal compiler in a toy rainfall demo. Turn the person's message into a typed goal with exactly " +
          "these fields: task, area, dataset, definition, trigger_total_mm_at_least, search_days, output. Read task, area and " +
          "trigger_total_mm_at_least (a number) from the message: task is \"rainfall_onset\" if the person asks when or " +
          "whether rains started, otherwise a short snake_case name for what they actually ask. Take dataset, definition, " +
          "search_days and output from the profile values. Do not add, drop or reword anything. " + json,
        user: "Message: " + ctx.message.text + "\nProfile values: " +
          JSON.stringify({ dataset: p.dataset, definition: p.definition, search_days: p.search_days, output: p.output }),
      };
    }
    if (role === "planner") {
      return {
        system: "You are a planner in a toy rainfall demo. The only registered tool is onset_calc with args " +
          "{area, threshold_mm, definition}. Propose a plan as {\"steps\":[{\"tool\":...,\"args\":{...}}]}. " + json,
        user: "Goal: " + JSON.stringify(g),
      };
    }
    if (role === "reviewer") {
      return {
        system: "You are an independent reviewer in a toy rainfall demo. Approve only if the plan uses registered tools " +
          "with arguments equal to the goal. Reply {\"decision\":\"approve\"|\"reject\",\"binding\":\"<the binding hash you were shown>\"}. " + json,
        user: "Goal: " + JSON.stringify(g) + "\nPlan: " + JSON.stringify(ctx.plan) + "\nBinding hash: " + ctx.binding,
      };
    }
    if (role === "verifier") {
      return {
        system: "You are a verifier in a toy rainfall demo. Say whether the statement matches the replayed evidence. " +
          "Reply {\"verdict\":\"consistent\"|\"inconsistent\"|\"abstain\"}. " + json,
        user: "Statement: " + ctx.statement + "\nReplayed evidence: " + JSON.stringify(ctx.result),
      };
    }
    throw new Error("no live prompt for role " + role);
  }

  function firstJsonObject(text) {
    if (typeof text !== "string") return null;
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try { const v = JSON.parse(text.slice(start, end + 1)); return v && typeof v === "object" ? v : null; } catch (e) { return null; }
  }

  // The call budget belongs to the page load, not to a session: every session created in this page load
  // draws on this one counter, so creating another session never resets the allowance. Only loading the
  // page again (a fresh copy of this script) starts a new budget.
  let pageCalls = 0;

  // The key is a local variable of this closure only.
  function createSession(options) {
    const opts = options || {};
    const fetchImpl = opts.fetch || (typeof fetch !== "undefined" ? fetch.bind(root) : null);
    const AbortImpl = "AbortController" in opts ? opts.AbortController
      : (typeof AbortController !== "undefined" ? AbortController : null);
    let key = null;
    let model = MODELS[0].id;
    const listeners = [];
    const notify = () => listeners.forEach((fn) => fn({ used: pageCalls, max: LIMITS.maxCalls, hasKey: !!key, model: model }));

    const session = {
      LIMITS: LIMITS,
      setKey: function (value) { key = typeof value === "string" && value.trim() ? value.trim() : null; notify(); },
      forgetKey: function () { key = null; notify(); },
      hasKey: function () { return !!key; },
      setModel: function (id) { if (MODELS.some((m) => m.id === id)) { model = id; notify(); } },
      model: function () { return model; },
      used: function () { return pageCalls; },
      onChange: function (fn) { listeners.push(fn); },

      // A reply provider for the engine. fallback is the scripted provider.
      provider: function (fallback) {
        return {
          name: "live",
          system1: fallback.system1, // never live
          reply: async function (role, ctx) {
            const scripted = () => fallback.reply(role, ctx);
            const fallBack = (why) => Object.assign({}, scripted(), { source: "scripted-fallback", note: why + " Scripted reply used." });
            if (!key) return fallBack("Live mode has no key.");
            if (pageCalls >= LIMITS.maxCalls) return fallBack("Live call cap reached (" + LIMITS.maxCalls + " per page load).");
            if (!fetchImpl) return fallBack("This browser has no fetch.");
            if (!AbortImpl) return fallBack("This browser cannot cancel a request, so the 20 s timeout cannot be enforced; Live mode is off.");
            pageCalls += 1;
            const n = pageCalls;
            // Snapshot the model and key before dispatch: a later change cannot relabel this call.
            const callModel = model;
            const callKey = key;
            notify();
            const p = prompts(role, ctx);
            const controller = new AbortImpl();
            const timer = setTimeout(() => controller.abort(), LIMITS.timeoutMs);
            try {
              const res = await fetchImpl(CHAT_URL, {
                method: "POST",
                headers: { "Authorization": "Bearer " + callKey, "Content-Type": "application/json", "X-Title": "Fenek Kit demo" },
                body: JSON.stringify({ model: callModel, max_tokens: LIMITS.maxTokens,
                  messages: [{ role: "system", content: p.system }, { role: "user", content: p.user }] }),
                signal: controller.signal,
              });
              if (!res || !res.ok) return fallBack("Live call " + n + " failed (HTTP " + (res ? res.status : "none") + ").");
              const body = await res.json();
              const content = body && body.choices && body.choices[0] && body.choices[0].message ? body.choices[0].message.content : null;
              if (typeof content !== "string") return fallBack("Live call " + n + " returned no text.");
              return { source: "live", role: role, model: callModel,
                thinking: "Live call " + n + "/" + LIMITS.maxCalls + " to " + callModel + "…",
                text: content.slice(0, 2000), proposal: firstJsonObject(content) };
            } catch (e) {
              const why = e && e.name === "AbortError" ? "timed out after " + LIMITS.timeoutMs / 1000 + " s" : "could not reach the service";
              return fallBack("Live call " + n + " " + why + ".");
            } finally {
              clearTimeout(timer);
            }
          },
        };
      },
    };
    return session;
  }

  // ---- OpenRouter OAuth PKCE sign-in (needs an https page or localhost; not file://)
  function base64url(bytes) {
    let s = "";
    bytes.forEach((b) => { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function pkceAvailable(loc) {
    const l = loc || root.location;
    return !!l && (l.protocol === "https:" || l.hostname === "localhost" || l.hostname === "127.0.0.1");
  }
  // The one sessionStorage entry this page ever writes: the pending sign-in (verifier, state, creation
  // time). Never a key. It is removed when a matching callback consumes it.
  const PKCE_ITEM = "fenek-pkce";
  const PKCE_MAX_AGE_MS = 10 * 60 * 1000; // OpenRouter's codes also expire after 10 minutes
  const now = (e) => (e.now ? e.now() : Date.now());

  // Step 1: make a verifier and a random state, keep them with the creation time across the redirect.
  async function beginSignIn(env) {
    const e = env || {};
    const cryptoImpl = e.crypto || root.crypto;
    const storage = e.sessionStorage || root.sessionStorage;
    const loc = e.location || root.location;
    const rand = (n) => { const b = new Uint8Array(n); cryptoImpl.getRandomValues(b); return base64url(b); };
    const verifier = rand(32);
    const state = rand(16);
    const digest = new Uint8Array(await cryptoImpl.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
    storage.setItem(PKCE_ITEM, JSON.stringify({ verifier: verifier, state: state, created: now(e) }));
    const callback = loc.origin + loc.pathname;
    return AUTH_URL + "?callback_url=" + encodeURIComponent(callback) + "&code_challenge=" + base64url(digest) +
      "&code_challenge_method=S256&state=" + encodeURIComponent(state) + "&key_label=fenek-kit-demo&expiration=1-day&limit=1";
  }

  // Step 2: on return, first try to take the code out of the address bar, before any storage access; then
  // check state and age BEFORE consuming the pending sign-in or exchanging the code; then exchange with a
  // timeout and hand the key to the session (memory only). Never throws: storage, history or URL access that
  // fails in this browser comes back as a reason, like a failed exchange.
  // Limitation: removing the code needs the History API. A browser without it, or one that refuses
  // replaceState, leaves the code in the address bar; the result then carries addressCleared: false and a
  // note saying so. The code is single-use and expires, and a matching callback still consumes it.
  const ADDRESS_NOTE = "this browser did not let the page remove the sign-in code from the address bar; " +
    "it is single-use and expires, but you may want to clear the address yourself";
  async function finishSignIn(session, env) {
    const cleanup = { cleared: null };
    let r;
    try { r = await finishSignInSteps(session, env, cleanup); }
    catch (err) { r = { ok: false, reason: "this browser blocked part of the sign-in (storage, history or address access)" }; }
    if (cleanup.cleared === false) r = Object.assign({}, r, { addressCleared: false, addressNote: ADDRESS_NOTE });
    return r;
  }
  function clearAddress(hist, loc) {
    if (!hist || typeof hist.replaceState !== "function") return false;
    try { hist.replaceState(null, "", loc.pathname); return true; } catch (err) { return false; }
  }
  async function finishSignInSteps(session, env, cleanup) {
    const e = env || {};
    const loc = e.location || root.location;
    const params = new URLSearchParams(loc.search);
    const code = params.get("code");
    const state = params.get("state");
    if (!code) return { ok: false, reason: "no code" };
    // Before anything else, and before storage is touched: storage access can throw in some browsers.
    let hist = null;
    try { hist = e.history || root.history; } catch (err) { hist = null; }
    cleanup.cleared = clearAddress(hist, loc);
    const storage = e.sessionStorage || root.sessionStorage;
    let pending = null;
    try { pending = JSON.parse(storage.getItem(PKCE_ITEM) || "null"); } catch (err) { pending = null; }
    if (!pending || typeof pending.verifier !== "string" || typeof pending.state !== "string") {
      return { ok: false, reason: "sign-in was not started from this tab (or was already used)" };
    }
    if (!state || state !== pending.state) return { ok: false, reason: "the sign-in reply does not match this tab's sign-in" };
    if (!(now(e) - pending.created <= PKCE_MAX_AGE_MS)) {
      storage.removeItem(PKCE_ITEM);
      return { ok: false, reason: "the sign-in expired (10 minutes); start again" };
    }
    storage.removeItem(PKCE_ITEM); // consumed: a replayed callback finds nothing
    const fetchImpl = e.fetch || (typeof fetch !== "undefined" ? fetch.bind(root) : null);
    const AbortImpl = "AbortController" in e ? e.AbortController : (typeof AbortController !== "undefined" ? AbortController : null);
    if (!fetchImpl || !AbortImpl) return { ok: false, reason: "this browser cannot make a cancellable request" };
    const controller = new AbortImpl();
    const timer = setTimeout(() => controller.abort(), LIMITS.timeoutMs);
    try {
      const res = await fetchImpl(KEYS_URL, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code, code_verifier: pending.verifier, code_challenge_method: "S256" }), signal: controller.signal });
      if (!res || !res.ok) return { ok: false, reason: "key exchange failed (HTTP " + (res ? res.status : "none") + ")" };
      let body;
      try { body = await res.json(); } catch (err) { return { ok: false, reason: "the key exchange reply was not JSON" }; }
      if (!body || typeof body.key !== "string" || !body.key) return { ok: false, reason: "no key in the response" };
      session.setKey(body.key);
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err && err.name === "AbortError" ? "the key exchange timed out" : "could not reach the sign-in service" };
    } finally {
      clearTimeout(timer);
    }
  }

  const api = { LIMITS, MODELS, CHAT_URL, KEYS_URL, AUTH_URL, PKCE_ITEM, PKCE_MAX_AGE_MS, createSession, prompts, firstJsonObject,
    pkceAvailable, beginSignIn, finishSignIn };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FenekLive = api;
})(typeof window !== "undefined" ? window : globalThis);
