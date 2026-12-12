"use strict";
const assert=require("assert"),fs=require("fs"),path=require("path");
const link=require("../js/replay-link.js"),runs=require("../data/runs.js");
for(const id of ["dry-spells","livestock-heat","privacy-hold","rain-onset-map"])assert.strictEqual(runs[link.index("?run="+id,runs)].id,id);
for(const q of ["","?run=missing","?run=../../secret","?run=%3Cscript%3E","?run=dry-spells&run=livestock-heat"])assert.strictEqual(link.index(q,runs),0);
assert.strictEqual(runs[link.index("?other=x&run=dry-spells",runs)].id,"dry-spells");
const root=path.resolve(__dirname,"..");
for(const page of ["index.html","runs.html","README.md","docs/README.md","gallery/kenya-short-rains.html"])assert.ok(fs.readFileSync(path.join(root,page),"utf8").includes(page.startsWith("gallery/")?"Back to the recipe gallery":"gallery"));
const html=fs.readFileSync(path.join(root,"gallery/index.html"),"utf8");assert.strictEqual((html.match(/class="card"/g)||[]).length,9);
for(const href of ["kenya-short-rains.html","eastern-kenya-dry-spells.html","nakuru-cattle-heat.html","maize-duration-insurance.html","eastern-kenya-soil-moisture.html","kenya-forecast-verification.html","maize-maturity-window.html","machakos-heavy-rain.html","eastern-kenya-false-start.html","../runs.html?run=livestock-heat"])assert.ok(html.includes('href="'+href+'"'));
for(const page of ["gallery/nakuru-cattle-heat.html","gallery/maize-duration-insurance.html","gallery/eastern-kenya-soil-moisture.html","gallery/kenya-forecast-verification.html","gallery/maize-maturity-window.html","gallery/machakos-heavy-rain.html","gallery/eastern-kenya-false-start.html"]){const s=fs.readFileSync(path.join(root,page),"utf8");assert.ok(s.includes("Back to the question gallery"));assert.ok(!/[\u00e2\u00c2][\u0080-\u20ff]/.test(s));}
console.log("PASS canonical cards, allowlist, fallback and navigation");

const dry=JSON.parse(fs.readFileSync(path.join(root,"gallery/eastern-kenya-dry-spells.json"),"utf8"));
assert.strictEqual(dry.exported_at,"2026-12-11T21:16:09.472Z");
assert.ok(dry.limits.some(x=>x.includes("21:23:41")));
assert.ok(dry.limits.some(x=>x.includes("including runs shorter than seven")));
assert.ok(dry.events.some(x=>x.detail.includes("not automatic recovery")));
assert.ok(dry.facts.some(x=>x.value==="1,012"));
assert.ok(fs.readFileSync(path.join(root,"gallery/eastern-kenya-dry-spells.html"),"utf8").includes("Back to the question gallery"));
