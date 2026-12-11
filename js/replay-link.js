/* Stable recorded-run selection; no network or live workflow. */
(function (root) {
  "use strict";
  function index(search, runs) {
    const params = new URLSearchParams(search || "");
    const ids = params.getAll("run");
    if (ids.length !== 1) return 0;
    const found = runs.findIndex((run) => run.id === ids[0]);
    return found < 0 ? 0 : found;
  }
  const api = { index: index };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FenekReplayLink = api;
})(typeof window !== "undefined" ? window : globalThis);
