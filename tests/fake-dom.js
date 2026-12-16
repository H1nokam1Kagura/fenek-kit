/* A tiny fake DOM for the page tests: enough of the DOM to load index.html and its scripts in Node, with no
 * dependencies. It parses the real index.html, runs the real scripts in a vm context, and supports the few
 * selectors, events and properties the page uses. It is a test double, not a browser: layout, CSS and focus
 * rules are not modelled.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const VOID = new Set(["meta", "link", "input", "br", "img", "hr", "source", "path", "rect", "line"]);
const ENT = { "&laquo;": "«", "&raquo;": "»", "&larr;": "←", "&rarr;": "→", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&nbsp;": " " };
const decode = (s) => s.replace(/&[a-z]+;/g, (m) => (m in ENT ? ENT[m] : m));

class FNode {
  constructor(doc) { this.ownerDocument = doc; this.parentNode = null; this.childNodes = []; }
  get firstChild() { return this.childNodes[0] || null; }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.push(n); return n; }
  prepend(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.childNodes.unshift(n); return n; }
  removeChild(n) { const i = this.childNodes.indexOf(n); if (i < 0) throw new Error("not a child"); this.childNodes.splice(i, 1); n.parentNode = null; return n; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(""); }
  set textContent(v) {
    this.childNodes.forEach((c) => { c.parentNode = null; });
    this.childNodes = [];
    if (v != null && v !== "") this.appendChild(new FText(this.ownerDocument, String(v)));
  }
  descendants() { const out = []; const walk = (n) => n.children.forEach((c) => { out.push(c); walk(c); }); walk(this); return out; }
  querySelectorAll(sel) { return this.descendants().filter((e) => matches(e, sel, this)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}
class FText extends FNode {
  constructor(doc, data) { super(doc); this.nodeType = 3; this.data = data; }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
}
class FElement extends FNode {
  constructor(doc, tag, attrs) {
    super(doc);
    this.nodeType = 1; this.tagName = tag.toUpperCase(); this.attrs = Object.assign({}, attrs || {});
    this.listeners = {}; this.style = {}; this.dataset = {};
    this.hidden = "hidden" in this.attrs; this.disabled = "disabled" in this.attrs; this.checked = "checked" in this.attrs;
    this.open = "open" in this.attrs; this._v = null; this.tabIndex = "tabindex" in this.attrs ? Number(this.attrs.tabindex) : 0;
    this.type = this.attrs.type || ""; this.name = this.attrs.name || ""; this.htmlFor = this.attrs.for || ""; this.href = this.attrs.href || "";
    const el = this;
    this.classList = {
      list: () => (el.className || "").split(/\s+/).filter(Boolean),
      add: (...c) => { const s = new Set(el.classList.list()); c.forEach((x) => s.add(x)); el.className = [...s].join(" "); },
      remove: (...c) => { el.className = el.classList.list().filter((x) => !c.includes(x)).join(" "); },
      toggle: (c, on) => { const has = el.classList.contains(c); const want = on === undefined ? !has : !!on; if (want) el.classList.add(c); else el.classList.remove(c); return want; },
      contains: (c) => el.classList.list().includes(c),
    };
  }
  get id() { return this.attrs.id || ""; }
  set id(v) { this.attrs.id = String(v); }
  get className() { return this.attrs.class || ""; }
  set className(v) { this.attrs.class = String(v); }
  get value() {
    if (this._v != null) return this._v;
    if (this.tagName === "SELECT") {
      const opts = this.querySelectorAll("option");
      const sel = opts.find((o) => "selected" in o.attrs) || opts[0];
      return sel ? sel.value : "";
    }
    if (this.tagName === "OPTION") return "value" in this.attrs ? this.attrs.value : this.textContent;
    return this.attrs.value || "";
  }
  set value(v) { this._v = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "hidden") this.hidden = true; if (k === "disabled") this.disabled = true; }
  removeAttribute(k) { delete this.attrs[k]; if (k === "hidden") this.hidden = false; if (k === "disabled") this.disabled = false; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
  // Bubbles once through the ancestor chain, as a browser does: a connected element's chain ends at the
  // document (documentElement.parentNode), so document listeners run exactly once. A detached element's
  // event never reaches the document.
  dispatchEvent(evt) {
    evt.target = evt.target || this;
    for (let n = this; n && !evt._stop; n = n.parentNode) (n.listeners && n.listeners[evt.type] || []).slice().forEach((fn) => fn(evt));
    return !evt.defaultPrevented;
  }
  click() { if (!this.disabled) this.dispatchEvent(makeEvent("click")); }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() {}
  getBoundingClientRect() { return { x: 0, y: 0, width: 0, height: 0 }; }
}
function makeEvent(type, extra) {
  return Object.assign({ type: type, defaultPrevented: false, _stop: false,
    preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this._stop = true; } }, extra || {});
}

// Selectors: descendant chains of compounds such as tag#id.class[attr=value]:checked.
function parseCompound(s) {
  const c = { tag: null, id: null, classes: [], attrs: [], checked: false };
  const re = /^([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:=["']?([^\]"']*)["']?)?\]|(:checked)/g;
  let m, used = 0;
  while ((m = re.exec(s)) && m[0]) {
    used += m[0].length;
    if (m[1]) c.tag = m[1].toUpperCase(); else if (m[2]) c.id = m[2]; else if (m[3]) c.classes.push(m[3]);
    else if (m[4]) c.attrs.push([m[4], m[5]]); else if (m[6]) c.checked = true;
    re.lastIndex = used;
    if (used >= s.length) break;
  }
  if (used !== s.length) throw new Error("fake DOM: unsupported selector " + s);
  return c;
}
function attrOf(e, k) { if (k === "name") return e.name; if (k === "type") return e.type; return e.getAttribute(k); }
function matchCompound(e, c) {
  if (c.tag && e.tagName !== c.tag) return false;
  if (c.id && e.id !== c.id) return false;
  if (c.classes.some((x) => !e.classList.contains(x))) return false;
  if (c.attrs.some(([k, v]) => { const a = attrOf(e, k); return v === undefined ? a == null : a !== v; })) return false;
  if (c.checked && !e.checked) return false;
  return true;
}
function matches(e, sel, scope) {
  const parts = sel.trim().split(/\s+/).map(parseCompound);
  if (!matchCompound(e, parts[parts.length - 1])) return false;
  let n = e.parentNode, k = parts.length - 2;
  while (k >= 0 && n && n !== scope.parentNode) {
    if (n.nodeType === 1 && matchCompound(n, parts[k])) k--;
    n = n.parentNode;
  }
  return k < 0;
}

function parseHtml(doc, html) {
  const root = doc.documentElement;
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<!DOCTYPE[^>]*>|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s=\/>]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    const top = stack[stack.length - 1];
    if (m[1]) {
      const tag = m[1].toUpperCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tagName === tag) { stack.length = i; break; }
    } else if (m[2]) {
      const attrs = {};
      const ar = /([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
      let a;
      while ((a = ar.exec(m[3] || ""))) attrs[a[1]] = decode(a[2] != null ? a[2] : a[3] != null ? a[3] : a[4] != null ? a[4] : "");
      const el = new FElement(doc, m[2], attrs);
      top.appendChild(el);
      if (!m[4] && !VOID.has(m[2].toLowerCase())) stack.push(el);
    } else if (m[5]) {
      top.appendChild(new FText(doc, decode(m[5])));
    }
  }
}

class FDocument extends FNode {
  constructor() { super(null); this.ownerDocument = this; this.listeners = {}; this.activeElement = null; this.documentElement = new FElement(this, "html"); this.childNodes = [this.documentElement]; this.documentElement.parentNode = this; }
  get children() { return [this.documentElement]; }
  createElement(tag) { return new FElement(this, tag); }
  createElementNS(ns, tag) { return new FElement(this, tag); }
  createTextNode(t) { return new FText(this, t); }
  getElementById(id) { return this.descendants().find((e) => e.id === id) || null; }
  addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); }
}

const settle = async (n) => { for (let i = 0; i < (n || 8); i++) await new Promise((r) => setImmediate(r)); };

// Loads a page (options.page, default index.html) and every script it names, in order. options.runs replaces data/runs.js's runs;
// options.before(ctx, src) may patch the context before each script runs.
async function loadPage(root, options) {
  const opts = options || {};
  const page = opts.page || "architecture.html";
  const html = fs.readFileSync(path.join(root, page), "utf8");
  const doc = new FDocument();
  parseHtml(doc, html);
  const ctx = {
    document: doc, console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, URLSearchParams: URLSearchParams,
    TextEncoder: TextEncoder, matchMedia: () => ({ matches: true }),
    location: { protocol: "file:", hostname: "", origin: "null", pathname: "/" + page, search: "", assign: () => {} },
    history: { replaceState: () => {} },
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
  for (const src of scripts) {
    if (opts.before) opts.before(ctx, src);
    vm.runInContext(fs.readFileSync(path.join(root, src), "utf8"), ctx, { filename: src });
    if (src === "data/runs.js" && opts.runs) ctx.FENEK_RUNS = opts.runs;
  }
  await settle();
  const $ = (id) => doc.getElementById(id);
  const visible = (e) => { for (let n = e; n && n.nodeType === 1; n = n.parentNode) if (n.hidden) return false; return true; };
  const key = (e, k) => e.dispatchEvent(makeEvent("keydown", { key: k, target: e }));
  const change = (e) => e.dispatchEvent(makeEvent("change", { target: e }));
  return { ctx, doc, $, visible, key, change, settle, scripts };
}

module.exports = { loadPage, parseHtml, FDocument };
