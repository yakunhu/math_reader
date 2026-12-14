// Run next to SKILL.md, or anywhere via node /path/to/games/scripts/check-snippets.mjs.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync, writeFileSync} from "node:fs";

const root = new URL("../", import.meta.url);
const read = name => readFileSync(new URL(name, root), "utf8").replace(/\r\n/g, "\n");
const digest = text => createHash("sha256").update(text.trim()).digest("hex").slice(0,20);
const skill = read("SKILL.md").replace(/^---\n[\s\S]*?\n---\n/, "").split(/^## Disregard[ \t]*$/m, 1)[0];
const recipes = read("references/recipes.md");
const indexFile = new URL("references/snippet-index.json", root);
const record = process.argv.includes("--record");
let old = {};
try { old = JSON.parse(readFileSync(indexFile, "utf8")); }
catch (e) { if (e.code !== "ENOENT" || !record) throw e; }
const index = {};
const sections = recipes.split(/^## /m).slice(1);
const snippetLink = /\n\[Snippet\]\(references\/recipes\.md#([\w-]+)\)$/;
for (const block of skill.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean)) {
  if (/^#{1,6} [^\n]+$/.test(block)) continue;
  const match = block.match(snippetLink);
  assert.ok(match, "Add a snippet link for: " + block.split("\n")[0]);
  const id = match[1];
  assert.ok(!index[id], "Give each skill component its own mapped example: " + id);
  const found = sections.filter(s => s.split("\n")[0].trim().toLowerCase().replace(/\s+/g,"-") === id);
  assert.equal(found.length, 1, "Expected one recipe heading for " + id);
  const fences = [...found[0].matchAll(/^~~~[\w-]+\n([\s\S]*?)^~~~[ \t]*$/gm)].map(m=>m[1].trim()).filter(Boolean);
  const linkedAssets = [...found[0].matchAll(/^\[[^\]]+\]\(\.\.\/assets\/([A-Za-z0-9._-]+)\)$/gm)]
    .map(match => read("assets/" + match[1]).trim()).filter(Boolean);
  assert.ok(fences.length || linkedAssets.length, "Add a nonempty code example or linked asset for " + id);
  const code = fences.length ? fences.join("\n\n") : linkedAssets.join("\n\n");
  index[id] = {rule:digest(block.slice(0,match.index)), code:digest(code)};
  if (old[id]?.rule && old[id].rule !== index[id].rule && old[id].code === index[id].code) {
    throw Error("The rule changed. Update the matching code snippet: " + id);
  }
}
assert.equal(Object.keys(index).length, sections.length, "Check for orphaned recipes or missing components.");
if (record) writeFileSync(indexFile, JSON.stringify(index, null, 2)+"\n");
else assert.deepEqual(index, old, "Run the behavior checks, then --record the edited rule and snippet.");
console.log("Verified " + sections.length + " linked skill components and code examples.");
