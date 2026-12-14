import {readFileSync} from "node:fs";

const recipesPath = new URL("../references/recipes.md", import.meta.url);

function fail(message) {
  console.error(message);
  process.exitCode = 2;
}

function anchorForHeading(heading) {
  return heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function main() {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    fail("Usage: node scripts/show-snippet.mjs <link-anchor>");
    return;
  }

  const suppliedAnchor = args[0];
  const anchor = suppliedAnchor.startsWith("#") ? suppliedAnchor.slice(1) : suppliedAnchor;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(anchor)) {
    fail("Invalid Markdown anchor: " + suppliedAnchor);
    return;
  }

  const markdown = readFileSync(recipesPath, "utf8").replace(/\r\n/g, "\n");
  const sections = markdown.split(/^## /m).slice(1);
  const matches = sections.filter(section => {
    const heading = section.split("\n", 1)[0].trim();
    return anchorForHeading(heading) === anchor;
  });

  if (matches.length === 0) {
    fail("No recipe section found for Markdown anchor: #" + anchor);
    return;
  }
  if (matches.length > 1) {
    fail("Markdown anchor is ambiguous: #" + anchor);
    return;
  }

  process.stdout.write("## " + matches[0]);
}

main();
