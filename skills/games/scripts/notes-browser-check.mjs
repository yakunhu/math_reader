import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";

const packagePath = process.env.CIRCUIT_PLAYWRIGHT_PACKAGE;
const browserPath = process.env.CIRCUIT_BROWSER_EXE;
const drawingPad = process.argv[2] === "pad";
const calculator = process.argv[2] === "calculator";
if (!packagePath || !browserPath) {
  console.error("Set CIRCUIT_PLAYWRIGHT_PACKAGE and CIRCUIT_BROWSER_EXE to run the Notes browser check.");
  process.exit(2);
}
const {chromium} = createRequire(import.meta.url)(packagePath);
const browser = await chromium.launch({executablePath:browserPath, headless:true});
try {
  const page = await browser.newPage();
  const recipes = await readFile(new URL("../references/recipes.md", import.meta.url), "utf8");
  const section = recipes.split(/^## /m).find(part => part.startsWith(drawingPad ? "Notes drawing pad" : "Notes notepad"));
  const html = (drawingPad ? "<!doctype html>" : "") + section.match(/^~~~html\r?\n([\s\S]*?)^~~~/m)[1];
  const wiring = section.match(/^~~~js\r?\n([\s\S]*?)^~~~/m)[1];
  const assets = new Set(["game-notes.js", "game-notes.css", "table-keyboard.js", "arcade-panel-state.js",
    "note-preview.mjs", "vendor/marked.mjs", "vendor/katex.mjs"]);
  let reviewRequest;
  const reloadScript = calculator ? '<script src="./arcade-panel-state.js"></script>' : "";
  const reloadWiring = calculator
    ? 'rememberArcadePanels("notes-check-panels", notes.panelState, notes.restorePanel);' : "";
  await page.route("http://notes.test/**", route => {
    const name = new URL(route.request().url()).pathname.slice(1);
    if (!name) return route.fulfill({contentType:"text/html; charset=utf-8", body:html + reloadScript + "<script>" + wiring + reloadWiring + "</script>"});
    if (name === "api/grade") {
      reviewRequest = route.request().postDataJSON();
      if (reviewRequest.phase === "calculator-error") {
        return route.fulfill({json:{reply:"Check the two decimal points in 0.0.002."}});
      }
      return route.fulfill({contentType:"application/json", body:JSON.stringify({reply:"The table dimensions are correct. Next, fill the remaining blank cells."})});
    }
    if (!assets.has(name)) return route.abort();
    return route.fulfill({path:fileURLToPath(new URL("../assets/" + name, import.meta.url)),
      contentType:name.endsWith(".css") ? "text/css" : "text/javascript"});
  });
  await page.goto("http://notes.test/");
  if (drawingPad) await checkPads(page);
  else if (calculator) await checkCalculator(page, () => reviewRequest);
  else await checkWrittenNotes(page, () => reviewRequest);
} finally {
  await browser.close();
}

async function checkCalculator(page, lastRequest) {
  const picker = page.locator(".notes-mode-picker");
  async function choose(name) {
    await picker.locator("summary").press("Enter");
    await picker.getByRole("button", {name, exact:true}).press("Enter");
  }
  await choose("Notes");
  const notes = page.getByRole("textbox", {name:"Freeform notes", exact:true});
  const expression = "24 / 4\t/ 3\n2^3";
  await notes.fill(expression);
  await notes.press("ControlOrMeta+a");
  await notes.press("ControlOrMeta+c");
  await choose("Calculator");
  const region = page.getByRole("region", {name:"Calculator"});
  const numbers = region.getByRole("textbox", {name:"Numbers"});
  const scratch = region.getByRole("textbox", {name:"Intermediate values", exact:true});
  assert.equal(await numbers.inputValue(), "");
  assert.equal(await numbers.getAttribute("placeholder"), null);
  assert.equal(await scratch.getAttribute("rows"), "2");
  await scratch.press("Enter");
  await scratch.press("Enter");
  assert.equal(await scratch.getAttribute("rows"), "3");
  await choose("Notes");
  await choose("Calculator");
  assert.equal(await scratch.inputValue(), "");
  assert.equal(await scratch.getAttribute("rows"), "2");
  const heading = region.locator(".notes-calculator-heading");
  assert.equal(await heading.locator("strong").innerText(), "Calculator");
  assert.equal(await heading.getByRole("button", {name:"Compute", exact:true}).isVisible(), true);
  assert.equal(await region.getByRole("combobox").count(), 0);
  const result = region.locator("output");
  assert.ok(await numbers.evaluate(field => document.activeElement === field));
  const historyButton = heading.getByRole("button", {name:"History", exact:true});
  const history = region.getByRole("region", {name:"Calculation history"});
  assert.equal(await history.isVisible(), false);
  await historyButton.click();
  assert.equal(await history.getByText("No calculations yet.").isVisible(), true);
  await numbers.press("ControlOrMeta+v");
  assert.equal(await numbers.inputValue(), expression);
  await numbers.press("End");
  await numbers.press("Shift+Enter");
  assert.equal(await numbers.inputValue(), expression + "\n");
  assert.equal(await result.textContent(), "");
  await numbers.pressSequentially("5");
  await numbers.press("Enter");
  assert.equal(await result.textContent(), "Line 1: 2\nLine 2: 8\nLine 3: 5");
  assert.deepEqual(await history.getByRole("listitem").allTextContents(), [
    "5 = 5", "2^3 = 8", "24 / 4\t/ 3 = 2"
  ]);
  assert.equal(await region.getByText("Copied to clipboard.", {exact:true}).isVisible(), false);
  await numbers.press("ControlOrMeta+a");
  await numbers.press("ControlOrMeta+v");
  assert.equal(await numbers.inputValue(), expression);
  for (const [entry, expected] of [["24 + 4 + 3",31], ["24 - 4 - 3",17], ["24 * 4 * 3",288], ["24 / 4 / 3",2]]) {
    await numbers.fill(entry);
    await numbers.press("Enter");
    assert.equal(await result.textContent(), "Result = " + expected);
  }
  await region.getByText("Copied to clipboard.", {exact:true}).waitFor();
  await numbers.fill("");
  await numbers.press("ControlOrMeta+v");
  assert.equal(await numbers.inputValue(), "2");
  await numbers.fill("");
  await numbers.pressSequentially("0.1,0.2");
  await region.getByRole("button", {name:"Compute"}).click();
  assert.equal(await result.textContent(), "Result = 0.3");
  assert.deepEqual(await history.getByRole("listitem").allTextContents(), [
    "0.1,0.2 = 0.3", "24 / 4 / 3 = 2", "24 * 4 * 3 = 288", "24 - 4 - 3 = 17", "24 + 4 + 3 = 31"
  ]);
  await historyButton.click();
  assert.equal(await history.isVisible(), false);
  await region.getByText("Copied to clipboard.", {exact:true}).waitFor();
  await choose("Notes");
  await page.locator(".note-preview").click();
  assert.equal(await notes.inputValue(), expression);
  await notes.press("ControlOrMeta+a");
  await notes.press("ControlOrMeta+v");
  assert.equal(await notes.inputValue(), "0.3");
  await choose("Calculator");
  assert.equal(await result.textContent(), "Result = 0.3");
  for (const [entry, expected] of [["", /Enter a calculation/], ["2 nope", /Check this line/],
    ["12 / 0", /divide by zero/], ["−5e-2 / 2", /Result = -0\.025$/]]) {
    await numbers.fill(entry);
    await numbers.press("Enter");
    assert.match(await result.textContent(), expected);
    if (entry === "12 / 0") {
      await numbers.fill("");
      await numbers.press("ControlOrMeta+v");
      assert.equal(await numbers.inputValue(), "0.3");
    }
  }
  for (const [entry, expected] of [["35 + 45", "80"], ["35+45×2", "125"], ["(35+45) ÷ 2", "40"],
    ["8/4/2", "1"], ["−2 * (1e-2 - .5)", "0.98"], ["12 / -3", "-4"],
    ["log2(8)", "3"], ["log10(1000)", "3"], ["ln(2)", "0.693147180559945"],
    ["2^3^2", "512"], ["-2^2", "-4"], ["2^-3", "0.125"],
    ["2(3 + 4)", "14"], ["(2 + 3)(4 - 1)", "15"], ["(2 + 3)4", "20"],
    ["2log2(8)", "6"], ["log2(8)log10(100)", "6"],
    ["2(log2(8) + 2^3)", "22"], ["6/2(1 + 2)", "9"]]) {
    await numbers.fill(entry);
    await numbers.press("Enter");
    assert.equal(await result.textContent(), "Result = " + expected);
  }
  for (const [entry, expected] of [["35 +", /Check this line/], ["(2+3", /Check this line/],
    ["2 + 5 junk", /Check this line/], ["5 / (3 - 3)", /divide by zero/],
    ["ln(0)", /greater than zero|positive/i], ["log2(-1)", /greater than zero|positive/i]]) {
    await numbers.fill(entry);
    await numbers.press("Enter");
    assert.match(await result.textContent(), expected);
  }
  await numbers.fill("0.125 * 0.0.002 + 0.125 * 0.0735");
  await region.getByRole("button", {name:"Compute"}).click();
  await region.getByText("Check the two decimal points in 0.0.002.", {exact:true}).waitFor();
  assert.equal(lastRequest().entry, await numbers.inputValue());
  assert.equal(lastRequest().phase, "calculator-error");
  const inputSize = await numbers.boundingBox();
  const scratchSize = await scratch.boundingBox();
  assert.equal(scratchSize.width, inputSize.width);
  assert.equal(scratchSize.height, inputSize.height);
  assert.ok(scratchSize.y > (await result.boundingBox()).y);
  const previousResult = await result.textContent();
  const previousRequest = lastRequest();
  await scratch.fill("First product = 0.5");
  await scratch.press("End");
  await scratch.press("Enter");
  await scratch.pressSequentially("Second product = 0.25");
  assert.equal((await scratch.boundingBox()).height, scratchSize.height);
  let scratchHeight = scratchSize.height;
  for (let line = 3; line <= 11; line++) {
    await scratch.press("Enter");
    const height = (await scratch.boundingBox()).height;
    if (line <= 10) assert.ok(height > scratchHeight);
    else assert.equal(height, scratchHeight);
    scratchHeight = height;
    await scratch.pressSequentially(String(line));
  }
  assert.equal(await scratch.getAttribute("rows"), "10");
  assert.equal(await scratch.evaluate(input => input.scrollHeight > input.clientHeight), true);
  const scratchWork = "First product = 0.5\nSecond product = 0.25\n3\n4\n5\n6\n7\n8\n9\n10\n11";
  assert.equal(await scratch.inputValue(), scratchWork);
  assert.equal(await result.textContent(), previousResult);
  assert.equal(lastRequest(), previousRequest);
  await page.evaluate(() => openScenario("inclusion", "surjections", "target", "action"));
  await choose("Calculator");
  assert.equal(await scratch.inputValue(), "");
  await historyButton.click();
  const recent = await history.getByRole("listitem").allTextContents();
  await page.reload();
  assert.equal(await history.isVisible(), true);
  assert.deepEqual(await history.getByRole("listitem").allTextContents(), recent);
  assert.equal(await scratch.inputValue(), scratchWork);
  assert.equal((await scratch.boundingBox()).height, scratchHeight);
  await page.evaluate(() => startRound("inclusion", "formula", "start", "action"));
  await choose("Calculator");
  assert.equal(await scratch.inputValue(), scratchWork);
}

async function checkEmojiPicker(page, capture=async()=>{}) {
  const panel=page.locator('[data-notes="panel"]');
  const toggle=panel.getByRole("button",{name:"Copy emoji",exact:true});
  const menu=panel.locator(".notes-emoji-menu");
  const feedback=panel.locator(".notes-emoji-feedback");
  const text=panel.locator(".notes-text-block textarea").first();
  const insert=panel.locator("[data-insert]"),remove=panel.locator("[data-delete-all]");
  const actions=panel.locator("[data-check-notes]");
  const checkWidths=async()=>{
    const [icon,add,del,review,body]=await Promise.all([toggle,insert,remove,actions,panel.locator(".notes-body")].map(node=>node.boundingBox()));
    assert.ok(icon.x+icon.width<=add.x+1 && Math.abs(icon.y-add.y)<2,"Emoji icon before Insert table");
    assert.ok(add.x+add.width<=del.x+1,"Delete all must stay beside Insert table");
    assert.ok(await panel.evaluate(node=>node.scrollWidth<=node.clientWidth+1),"Notes must fit the pane");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-expanded"),"true");
    assert.deepEqual(await menu.getByRole("menuitem").allTextContents(),["✅","🟡"]);
    const box=await menu.boundingBox();
    assert.ok(Math.abs(box.x-add.x)<2 && Math.abs(box.y-add.y)<2 && Math.abs(box.x+box.width-del.x-del.width)<2);
    assert.ok(await insert.isHidden() && await remove.isHidden() && await actions.isVisible());
    assert.deepEqual(await panel.locator(".notes-body").boundingBox(),body);
    assert.deepEqual(await actions.boundingBox(),review);
  };
  await text.fill("Keep these notes.");
  await text.press("Home");
  await capture("closed");
  for (const [label,emoji] of [["Green check mark","✅"],["Yellow circle","🟡"]]) {
    const reduced=emoji==="✅";
    await page.emulateMedia({reducedMotion:reduced?"reduce":"no-preference"});
    await checkWidths();
    const choice=menu.getByRole("menuitem",{name:label});
    const before=await choice.boundingBox();
    if (emoji==="✅") await capture("menu");
    await choice.click();
    await feedback.filter({hasText:/^Copied$/}).waitFor({timeout:2500});
    assert.equal(await toggle.getAttribute("aria-expanded"),"false");
    assert.ok(await menu.isHidden() && await insert.isVisible() && await remove.isVisible());
    const flash=await feedback.boundingBox();
    const style=await feedback.evaluate(el=>{
      const css=getComputedStyle(el);
      return [css.backgroundColor,css.backgroundImage,css.boxShadow,css.borderStyle,css.textShadow];
    });
    assert.deepEqual(style,["rgba(0, 0, 0, 0)","none","none","none","none"],"Copied must be plain text");
    assert.ok(Math.abs(flash.x+flash.width/2-before.x-before.width/2)<2 && flash.y<before.y,"Message above copied emoji");
    assert.equal(await text.inputValue(),"Keep these notes.");
    assert.ok(await text.evaluate(el=>el===document.activeElement && el.selectionStart===0));
    assert.ok(await panel.locator(".notes-size").isHidden());
    if (emoji==="🟡") await capture("feedback");
    await page.keyboard.press("ControlOrMeta+v");
    assert.equal(await text.inputValue(),emoji+"Keep these notes.");
    await text.fill("Keep these notes.");
    await text.press("Home");
    const fade=await feedback.evaluate(async el=>{
      const start=performance.now();
      let midway;
      while (el.textContent && performance.now()-start<1900) {
        const opacity=Number(getComputedStyle(el).opacity);
        if (opacity>.1 && opacity<.8) midway=el.getBoundingClientRect().y;
        await new Promise(requestAnimationFrame);
      }
      return {midway,remaining:el.textContent};
    });
    const mode=reduced?"reduced":"normal";
    assert.equal(fade.remaining,"","Copied must disappear with "+mode+" motion");
    assert.ok(fade.midway!==undefined,"Copied must visibly fade with "+mode+" motion");
    if (reduced) assert.equal(fade.midway,flash.y);
    else assert.ok(fade.midway<flash.y);
  }
  await page.emulateMedia({reducedMotion:null});
  // Even if animation playback is suspended, the confirmation must expire.
  await toggle.click();
  await menu.getByRole("menuitem",{name:"Green check mark"}).click();
  await feedback.filter({hasText:/^Copied$/}).waitFor({timeout:2500});
  await feedback.evaluate(el=>el.getAnimations().forEach(animation=>animation.pause()));
  await feedback.filter({hasText:/^Copied$/}).waitFor({state:"hidden",timeout:2100});
  await toggle.click();
  await page.keyboard.press("Escape");
  assert.ok(await menu.isHidden() && await text.evaluate(el=>el===document.activeElement));
  await toggle.press("Enter");
  await page.keyboard.press("ArrowRight");
  assert.ok(await menu.getByRole("menuitem",{name:"Yellow circle"}).evaluate(el=>el===document.activeElement));
  await page.keyboard.press("Escape");
  assert.ok(await menu.isHidden());
  await toggle.click();
  await panel.locator(".notes-heading strong").first().click();
  assert.ok(await menu.isHidden());
  if (await text.isHidden()) await panel.locator(".note-preview").first().click();
  await text.fill("");
}

async function checkWrittenNotes(page, reviewRequest) {
  const toggle = page.getByRole("button", {name:"Notes", exact:true});
  const panel = page.locator("[data-notes=panel]");
  const text = panel.locator('textarea[aria-label="Freeform notes"]');
  const preview = panel.locator(".note-preview").first();
  const cells = panel.getByRole("table").getByRole("textbox");
  async function openPad() {
    assert.equal(await panel.isVisible(), false);
    await toggle.click();
  }
  async function addDraft(prose, value) {
    await text.fill(prose);
    await panel.getByRole("button", {name:"Insert table", exact:true}).click();
    await panel.getByRole("button", {name:"Insert", exact:true}).click();
    await page.keyboard.type(value);
  }
  async function assertEmpty() {
    await openPad();
    assert.equal(await text.inputValue(), "");
    assert.equal(await cells.count(), 0);
  }
  const review = panel.getByRole("status", {name:"Notes review", exact:true});
  async function checkNotes(expectedScenario, expectedStep) {
    await panel.getByRole("button", {name:"Check notes", exact:true}).click();
    await review.getByText("The table dimensions are correct. Next, fill the remaining blank cells.", {exact:true}).waitFor();
    assert.equal(reviewRequest().kind, "notes-review");
    assert.equal(reviewRequest().scenarioId, expectedScenario);
    assert.equal(reviewRequest().stepId, expectedStep);
    assert.equal(reviewRequest().phase, "action");
  }
  await page.evaluate(() => openScenario("inclusion", "formula", "start", "action"));
  await openPad();
  await checkEmojiPicker(page);
  const source = String.raw`Hu: \operatorname{arg\,max}_\pi\mathbb{E}_{p_0(s_0)}[V_\pi(s_0)]
Chat: The **best** policy.

Hu: Why *discount* by $\gamma^k$?
Chat: Multiply \(r_{t+k}\) by the weight.

\[G_t=\sum_k \gamma^k r_{t+k}\]`;
  await text.fill(source);
  await text.press("Escape");
  await preview.waitFor({timeout:3000});
  assert.equal(await text.isVisible(), false);
  assert.match(await preview.locator('[data-speaker="Hu"] math').first().textContent(), /𝔼/);
  assert.equal(await preview.locator('[data-speaker="Hu"] em').innerText(), "discount");
  assert.equal(await preview.locator('[data-speaker="Chat"] strong').innerText(), "best");
  assert.equal(await preview.locator("math").count(), 4);
  await preview.locator("math").first().click();
  assert.equal(await text.inputValue(), source);
  const edited = source + "\n\n- Keep $12 and $14.\n- <img src=x onerror=alert(1)>";
  await text.fill(edited);
  await page.locator("#questionButton").click();
  await preview.waitFor();
  assert.equal(await preview.locator("li").count(), 2);
  assert.equal(await preview.locator("img").count(), 0);
  assert.equal(await preview.locator("math").count(), 4);
  await checkNotes("formula", "start");
  assert.equal(reviewRequest().notes[0], edited);
  await page.reload();
  await openPad();
  await preview.waitFor();
  assert.equal(await preview.locator("math").count(), 4);
  await preview.press("Enter");
  assert.equal(await text.inputValue(), edited);
  await text.fill("**Freeform** $x^2$");
  await text.press("Escape");
  assert.equal(await preview.locator("strong").innerText(), "Freeform");
  assert.ok(await preview.locator("math msup").isVisible());
  await preview.click();
  await addDraft("Working on A", "A11");
  const longA = ["Working on A", ...Array(120).fill("wrapped note text")].join(" ");
  await preview.click();
  const shortHeight = await text.evaluate(input => input.getBoundingClientRect().height);
  await text.fill(longA);
  const longMetrics = await text.evaluate(input => ({
    height:input.getBoundingClientRect().height,
    clientHeight:input.clientHeight,
    scrollHeight:input.scrollHeight,
    clientWidth:input.clientWidth,
    scrollWidth:input.scrollWidth,
    overflowY:getComputedStyle(input).overflowY
  }));
  assert.ok(longMetrics.height > shortHeight + 20);
  assert.ok(longMetrics.clientHeight >= longMetrics.scrollHeight - 1);
  assert.ok(longMetrics.scrollWidth <= longMetrics.clientWidth + 1);
  assert.equal(longMetrics.overflowY, "hidden");
  await checkNotes("formula", "start");
  assert.deepEqual(reviewRequest().notes[1], [["A11", ""], ["", ""]]);
  await page.evaluate(() => openScenario("inclusion", "surjections", "target", "action"));
  await assertEmpty();
  await addDraft("Working on B", "B11");
  await checkNotes("surjections", "target");
  const blockB = panel.locator(".notes-table-block").first();
  const tableB = blockB.getByRole("table", {name:"Notes table 1"});
  const tableCellsB = tableB.getByRole("textbox");
  await blockB.locator("summary").click();
  await blockB.getByRole("button", {name:"Clear table", exact:true}).click();
  assert.equal(await tableB.locator("tr").count(), 2);
  assert.equal(await tableB.locator("tr").first().locator("td").count(), 2);
  assert.deepEqual(await tableCellsB.evaluateAll(inputs => inputs.map(input => input.value)), ["", "", "", ""]);
  await tableCellsB.first().fill("B11");
  await panel.getByRole("button", {name:"Delete all", exact:true}).click();
  assert.equal(await panel.isVisible(), true);
  assert.equal(await text.inputValue(), "");
  assert.equal(await panel.getByRole("table").count(), 0);
  await addDraft("Working on B", "B11");
  await page.evaluate(() => openScenario("inclusion", "formula", "start", "action"));
  await openPad();
  assert.equal(await text.inputValue(), longA);
  await preview.waitFor();
  const reopenedMetrics = await preview.evaluate(input => ({
    height:input.getBoundingClientRect().height,
    clientHeight:input.clientHeight,
    scrollHeight:input.scrollHeight,
    clientWidth:input.clientWidth,
    scrollWidth:input.scrollWidth
  }));
  assert.ok(reopenedMetrics.height > shortHeight + 20);
  assert.ok(reopenedMetrics.clientHeight >= reopenedMetrics.scrollHeight - 1);
  assert.ok(reopenedMetrics.scrollWidth <= reopenedMetrics.clientWidth + 1);
  assert.equal(await cells.first().inputValue(), "A11");
  await page.evaluate(() => startRound("inclusion", "surjections", "target", "action"));
  await openPad();
  assert.equal(await text.inputValue(), "Working on B");
  assert.equal(await cells.first().inputValue(), "B11");
  await preview.click();
  await text.fill("Before a replay");
  await cells.first().fill("42");
  await page.evaluate(() => startRound("inclusion", "surjections", "target", "action"));
  await openPad();
  assert.equal(await text.inputValue(), "Before a replay");
  assert.equal(await cells.first().inputValue(), "42");
  await page.evaluate(() => openScenario("inclusion", "formula", "start", "action"));
  await page.reload();
  await openPad();
  assert.equal(await text.inputValue(), longA);
  assert.equal(await cells.first().inputValue(), "A11");
  await panel.getByRole("button", {name:"Delete all", exact:true}).click();
  await page.reload();
  await assertEmpty();
}

async function checkPads(page) {
  const picker = page.locator(".notes-mode-picker");
  const panel = page.getByRole("region", {name:"Pad", exact:true});
  const insert = panel.getByRole("button", {name:"Insert pad", exact:true});
  const sketch = panel.locator(".notes-pad").first();
  const board = sketch.getByRole("group", {name:"Drawing pad 1"});
  async function choose(mode) {
    await picker.locator("summary").click();
    await picker.getByRole("button", {name:mode, exact:true}).click();
  }
  await page.getByRole("button", {name:"Notes", exact:true}).click();
  await page.getByRole("textbox", {name:"Freeform notes"}).fill("Keep my notes");
  await choose("Pad");
  await insert.click();
  const bounds = await board.boundingBox();
  assert.ok(Math.abs(bounds.width - bounds.height) <= 1);
  const caption = sketch.getByRole("textbox", {name:"Caption for pad 1"});
  await caption.fill("W".repeat(100));
  const after = await board.boundingBox();
  assert.ok(Math.abs(bounds.width - after.width) <= 1,
    `Typing a caption changed the pad width from ${bounds.width} to ${after.width}`);
  await caption.fill("");
  await board.press("Enter");
  await board.press("Enter");
  await sketch.getByRole("button", {name:"Draw edge"}).click();
  await board.getByRole("button", {name:"Vertex 1", exact:true}).press("Enter");
  await board.getByRole("button", {name:"Vertex 2", exact:true}).press("Enter");
  assert.equal(await board.locator(".notes-pad-edge").count(), 1);
  await sketch.getByRole("button", {name:"Add vertex"}).click();
  await board.getByRole("button", {name:"Vertex 1", exact:true}).press("Enter");
  const label = sketch.getByRole("textbox", {name:"Vertex label"});
  assert.equal(await label.inputValue(), "1");
  await label.fill("draft");
  await label.press("Enter");
  await sketch.getByRole("button", {name:"Label vertex"}).click();
  await board.getByRole("button", {name:"Vertex draft", exact:true}).press("Enter");
  assert.equal(await label.inputValue(), "draft");
  await label.fill("12");
  await label.press("Enter");
  await panel.getByRole("textbox", {name:"Caption for pad 1"}).fill("After contraction");
  await insert.click();
  await panel.getByRole("textbox", {name:"Caption for pad 2"}).fill("Deletion");
  await page.reload();
  await choose("Pad");
  assert.equal(await board.getByRole("button", {name:"Vertex 12", exact:true}).count(), 1);
  assert.equal(await board.locator(".notes-pad-edge").count(), 1);
  assert.equal(await panel.getByRole("textbox", {name:"Caption for pad 1"}).inputValue(), "After contraction");
  assert.equal(await panel.getByRole("textbox", {name:"Caption for pad 2"}).inputValue(), "Deletion");
  const deleteTool = sketch.getByRole("button", {name:"Delete", exact:true});
  const undo = sketch.getByRole("button", {name:"Undo", exact:true});
  const vertex = board.getByRole("button", {name:"Vertex 12", exact:true});
  await deleteTool.click();
  await board.getByRole("button", {name:"Edge 12 to 2", exact:true}).press("Enter");
  assert.equal(await board.locator(".notes-pad-edge").count(), 0);
  assert.equal(await vertex.count(), 1);
  await page.reload();
  await choose("Pad");
  assert.equal(await board.locator(".notes-pad-edge").count(), 0);
  await undo.click();
  assert.equal(await board.locator(".notes-pad-edge").count(), 1);
  await deleteTool.click();
  await vertex.press("Enter");
  assert.equal(await vertex.count(), 0);
  assert.equal(await board.locator(".notes-pad-edge").count(), 0);
  await undo.click();
  assert.equal(await vertex.count(), 1);
  assert.equal(await board.locator(".notes-pad-edge").count(), 1);
  await sketch.getByRole("button", {name:"Collapse pad 1, After contraction"}).click();
  assert.equal(await board.isVisible(), false);
  assert.equal(await caption.isVisible(), true);
  assert.equal(await caption.inputValue(), "After contraction");
  await caption.fill("Contracted sketch");
  await sketch.getByRole("button", {name:"Clone pad", exact:true}).click();
  const copy = panel.locator(".notes-pad").nth(1);
  const copyBoard = copy.getByRole("group", {name:"Drawing pad 2"});
  assert.equal(await copyBoard.locator(".notes-pad-edge").count(), 1);
  assert.equal(await copy.getByRole("textbox", {name:"Caption for pad 2"}).inputValue(), "Contracted sketch");
  await copy.getByRole("textbox", {name:"Caption for pad 2"}).fill("Trial");
  await copy.getByRole("button", {name:"Delete", exact:true}).click();
  await copyBoard.getByRole("button", {name:"Vertex 12", exact:true}).press("Enter");
  await page.reload();
  await choose("Pad");
  assert.deepEqual(await panel.locator("[data-pad-title]").allTextContents(), ["Contracted sketch","Trial","Deletion"]);
  assert.equal(await copyBoard.locator(".notes-pad-edge").count(), 0);
  await sketch.getByRole("button", {name:"Expand pad 1, Contracted sketch"}).click();
  assert.equal(await board.locator(".notes-pad-edge").count(), 1);
  await choose("Notes");
  await page.locator(".note-preview").click();
  assert.equal(await page.getByRole("textbox", {name:"Freeform notes"}).inputValue(), "Keep my notes");
  await page.evaluate(() => scratch.select("tutte", "square", "edge-12"));
  await choose("Pad");
  assert.equal(await panel.locator(".notes-pad").count(), 0);
  await page.evaluate(() => scratch.select("tutte", "triangle", "edge-12"));
  await choose("Pad");
  assert.equal(await panel.locator(".notes-pad").count(), 3);
  await page.evaluate(() => scratch.startRound());
  await page.getByRole("button", {name:"Pad", exact:true}).click();
  assert.deepEqual(await panel.locator("[data-pad-title]").allTextContents(), ["Contracted sketch","Trial","Deletion"]);
}
