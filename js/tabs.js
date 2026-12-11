/* Fenek Kit: the tab strip on the pre-read (index.html) and the worked examples (examples.html).
 * Arrow keys move between tabs; Home and End jump to the first and last. Keys on a tab never reach the
 * views' own step controls. Text-free: it only shows and hides panels.
 */
(function () {
  "use strict";
  const tabs = Array.from(document.querySelectorAll("[role=tab]"));
  const show = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { show(tabs[(i + 1) % tabs.length], true); e.preventDefault(); }
      if (e.key === "ArrowLeft") { show(tabs[(i - 1 + tabs.length) % tabs.length], true); e.preventDefault(); }
      if (e.key === "Home") { show(tabs[0], true); e.preventDefault(); }
      if (e.key === "End") { show(tabs[tabs.length - 1], true); e.preventDefault(); }
    });
  });
})();
