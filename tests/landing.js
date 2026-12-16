"use strict";
const fs=require("fs"),path=require("path"),assert=require("assert"),crypto=require("crypto");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
assert.strictEqual((html.match(/<h1[ >]/g)||[]).length,1);
assert(html.includes('id="main"') && html.includes('href="#main"'));
for(const route of ["architecture.html","gallery/kenya-short-rains.html","gallery/nakuru-cattle-heat.html","gallery/kenya-forecast-verification.html"]) assert(html.includes(route),route);
for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
 const value=match[1]; if(/^(https?:|#)/.test(value))continue;
 const target=value.split(/[?#]/)[0];assert(fs.existsSync(path.join(root,target)),target);
}
const manifest=JSON.parse(fs.readFileSync(path.join(root,"gallery/previews/provenance.json")));
for(const [name,entry] of Object.entries(manifest)) {
 const source=fs.readFileSync(path.join(root,entry.source),"utf8");
 const images=[...source.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)].map(x=>Buffer.from(x[1],"base64"));
 const preview=fs.readFileSync(path.join(root,`gallery/previews/${name}.png`));
 assert(images.some(x=>preview.equals(x)),name+" preserves a saved image");
 if(name==="kenya-short-rains") assert.strictEqual(entry.sha256,JSON.parse(fs.readFileSync(path.join(root,"gallery/kenya-short-rains.json"))).display_map_sha256);
 assert.strictEqual(crypto.createHash("sha256").update(preview).digest("hex"),entry.sha256);
}
assert(html.includes("not the percentage of cattle harmed"));
assert(html.includes("grid-cell days"));
assert(html.includes("Synthetic demonstrations are labelled separately"));
console.log("PASS landing routes, result qualifiers and exact saved-image provenance");
