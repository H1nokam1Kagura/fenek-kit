/* Fenek Kit: the design principles, as shown in the side panel.
 * docs/principles.md carries the same ids and titles at more length; tests/run.js fails if they drift.
 */
(function (root) {
  "use strict";
  const PRINCIPLES = {
    P1: { title: "Models propose, code disposes",
      line: "A model may suggest a goal, a plan or a verdict. Only code runs tools, builds command lines, writes files or advances the run." },
    P2: { title: "Fixed stages, in a fixed order",
      line: "Required stages run in a fixed order. None is skipped or reordered, and no file a model writes can move the run on; an optional advisory step that is off is recorded as skipped." },
    P3: { title: "A person authorizes the exact goal",
      line: "Authorization is human-reserved and bound to the goal's fingerprint. If any field changes afterwards, the fingerprint changes and the run stops. In this demo the approval is simulated: you choose it in the controls." },
    P4: { title: "Redundant, isolated compilation",
      line: "Three separate compiler calls each read the person's message and write the whole goal (here scripted replies by default, three model requests only in Live mode). Code compares each with the goal it built from the request ledger; one that drops or changes a value is caught by comparison, not by trust." },
    P5: { title: "Review is bound to a hash",
      line: "An independent reviewer approves one binding of goal, plan, definition, tool version label and input. Code recomputes the binding before computing and before release; any difference stops the run." },
    P6: { title: "Replay before release",
      line: "In this demo the released onset is recomputed from its inputs and compared with the stored one; a mismatch stops the release. The recorded runs report the same rule; their playback here does not recompute." },
    P7: { title: "No receipt, no release",
      line: "Release is decided by code from receipts: every required role, the authorization, the replay and the final verification." },
    P8: { title: "Fail closed",
      line: "Missing evidence is never a pass. An unregistered source, an unknown status or an absent check stops the run." },
    P9: { title: "System 1 observes; code decides",
      line: "A fast pinned model gives typed observations only at declared points, from a closed option set. The declared point's policy, applied by code, decides whether to act, escalate, ask or hold. Here code acts only on a 'sure' observation; otherwise it defers the step. Deferral does not cancel the goal, but does not guarantee it continues." },
    P10: { title: "No answer shopping",
      line: "A final verdict such as 'inconsistent' ends the cascade. It is never re-asked of a bigger model in the hope of a pass." },
    P11: { title: "Climb a tier only on refusal",
      line: "A role starts on its configured tier (here, the one you choose). In this demo it moves one rung up only when a gate refuses its output; the authors report that the full system may also escalate on an unreadable reply or a transport failure. Every hop is recorded. In Live mode the tiers are simulated." },
    P12: { title: "An event, not advice",
      line: "The weather skill states that an event happened under a named definition. What to do about it is outside its scope." },
    P13: { title: "Independent grading",
      line: "The simulator injects faults and the grader checks the outcome with a second implementation of the toy definition: graderReference, written separately from the engine's onsetCalc. Both live in js/engine.js and read the same definition constants and toy rainfall, so a shared input error would not be caught." },
  };
  const api = { PRINCIPLES: PRINCIPLES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FenekPrinciples = api;
})(typeof window !== "undefined" ? window : globalThis);
