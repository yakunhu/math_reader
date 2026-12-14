import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {readFileSync, mkdtempSync, copyFileSync, mkdirSync, writeFileSync, unlinkSync, rmdirSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import test from "node:test";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
import {createSession} from "../assets/game-session.mjs";
import {gradeSymmetricMatrix} from "../assets/symmetric-matrix.mjs";
import {accuracy, auditCoverage, judgeOnServer, makeGrader, parseAiFeedbackItems, renderAiFeedback, renderAiFeedbackItems, setFeedback} from "../assets/game-tools.mjs";
import {makeQueueScenario} from "../assets/queue-example.mjs";

const require = createRequire(import.meta.url);

const scenario = makeQueueScenario();
const requirements = [
  {id: "initial-queue", source: "Topological order, initial queue"},
  {id: "dequeue", source: "Topological order, FIFO loop"}
];
const accept = async () => ({correct: true, feedback: ""});
const feedback = "- The submitted queue start is wrong.";
const reject = async () => ({correct: false, feedback});
const unavailable = async () => null;
const doc = readFileSync(new URL("../references/recipes.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const testedRules = new Set();

function checkRule(id, description, run) {
  assert.ok(!testedRules.has(id), "Duplicate rule test: " + id);
  testedRules.add(id);
  test(id + ": " + description, run);
}

function assertGradeControls(title) {
  const section = doc.split(/^## /m).find(part => part.startsWith(title + "\n"));
  assert.match(section, /<button[^>]*>Grade<\/button>/);
  assert.match(section, /<button[^>]*>Show answer<\/button>/);
}

function recipe(title) {
  const section = doc.split(/^## /m).find(part => part.startsWith(title + "\n"));
  assert.ok(section, title);
  const fence = section.match(/^~~~js\n([\s\S]*?)^~~~$/m);
  assert.ok(fence, title);
  return fence[1].replace(/^import .*;\n/gm, "");
}

function runRecipe(title, bindings, after = "") {
  return Function(...Object.keys(bindings), recipe(title) + "\n" + after)(...Object.values(bindings));
}

checkRule("compact-dashboard", "each control updates all dependent metrics and highlights changes since the latest edit", () => {
  const mount = runRecipe("Compact dashboard", {}, "return mountBudget;");
  const servings = {value:"2", valueAsNumber:2}, price = {value:"3", valueAsNumber:3};
  const outputs = ["servings", "price", "total"].map(metric => ({dataset:{metric}, textContent:""}));
  let edit;
  mount({
    querySelector: selector => selector.includes("servings") ? servings : price,
    querySelectorAll: () => outputs,
    addEventListener: (event, handler) => { assert.equal(event,"input"); edit = handler; }
  });
  const changed = () => outputs.filter(o => o.dataset.changed === "true").map(o => o.dataset.metric);
  assert.deepEqual(changed(), []);
  Object.assign(price, {value:"4", valueAsNumber:4}); edit();
  assert.equal(outputs[2].textContent, "8.00"); assert.deepEqual(changed(), ["price","total"]);
  Object.assign(servings, {value:"3", valueAsNumber:3}); edit();
  assert.equal(outputs[2].textContent, "12.00"); assert.deepEqual(changed(), ["servings","total"]);
});

checkRule("table-setup-recall", "recall exact rows, columns and cell meaning before the first table", () => {
  const present = runRecipe("Table setup recall", {}, "return presentTableOrSetup;");
  const layout = {rows:"one row per selection", columns:"A, B, C", cells:"edge weight and parent", givens:"Start at A."};
  const render = (status, interactive = true, current = layout, difficulty = "hard", requireDescription = false) => present({
    interactive, layout:current, status, difficulty, requireDescription,
    showPrompt:(prompt, givens) => ({prompt, givens}), showTable:() => "table"
  });
  for (const status of [undefined, "partial", "incorrect", "unavailable"]) {
    assert.match(render(status).prompt, /rows.*columns.*cell represents/);
    assert.equal(render(status).givens, layout.givens);
  }
  for (const status of ["correct", "revealed", "settled", "verified"]) assert.equal(render(status), "table");
  assert.equal(render(undefined, true, layout, "easy"), "table");
  assert.match(render(undefined, true, layout, "easy", true).prompt, /rows.*columns/);
  assert.equal(render(undefined, false), "table");
  assert.equal(render(undefined, true, null), "table");
});

function openQueue() {
  let state;
  const open = () => createSession({scenarioId: "queue", steps: scenario.steps, state, save: saved => { state = saved; }});
  return {game: open(), open};
}

checkRule("game-mode-persistence", "restore each game's combined choices on switch and reload", () => {
  const create = runRecipe("Game mode persistence", {}, "return createGameModePreferences;");
  const entries = new Map();
  const storage = () => ({
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value)
  });
  const modes = create(storage, "modes-v1|");
  const defaults = {hard: false, interactive: true};
  assert.deepEqual(modes.read("viterbi", defaults), defaults);
  modes.save("viterbi", {hard: true, interactive: true});
  modes.save("forward", {hard: false, interactive: false});
  for (const instance of [modes, create(storage, "modes-v1|")]) {
    assert.deepEqual(instance.read("viterbi", defaults), {hard: true, interactive: true});
    assert.deepEqual(instance.read("forward", defaults), {hard: false, interactive: false});
    assert.deepEqual(instance.read("clustalw", {interactive: true}), {interactive: true});
  }
  const session = create(() => { throw Error("Storage unavailable"); }, "modes-v1|");
  session.save("forward", {hard: true, interactive: false});
  assert.deepEqual(session.read("forward", defaults), {hard: true, interactive: false});
});

checkRule("editable-source-links", "update the in-game control to open the active source file", async () => {
  const render = runRecipe("Editable source links", {}, "return renderEditorLink;");
  const calls = [];
  const link = {hidden: true, disabled: false};
  const status = {hidden: true, textContent: ""};
  render(link, status, "nj", async method => {
    calls.push(method);
    return {opened: true};
  });
  assert.equal(link.hidden, false);
  assert.match(link.title, /Visual Studio Code/);
  await link.onclick();
  assert.deepEqual(calls, ["nj"]);
  assert.equal(status.hidden, true);
  const unavailable = {hidden: false, disabled: false};
  const unavailableStatus = {hidden: true, textContent: ""};
  render(unavailable, unavailableStatus, "nj", async () => { throw Error("missing helper"); });
  await unavailable.onclick();
  assert.equal(unavailableStatus.hidden, false);
  assert.match(unavailableStatus.textContent, /could not be opened/i);
  const absent = {hidden: false, disabled: false};
  const absentStatus = {hidden: true, textContent: ""};
  render(absent, absentStatus, "nj", null);
  assert.equal(absent.hidden, true);
});

checkRule("source-locations", "use the unique course and week match", async () => {
  const results = [{id: "week-11-3", name: "CS 5343 Week of 11/3"}];
  const documentsRead = [];
  const values = [];
  const tools = {
    async mcp__codex_apps__google_drive_search({special_filter_query_str: filter}) {
      assert.match(filter, /CS 5343/);
      assert.match(filter, /Week of 11\/3/);
      return {structuredContent: {results}};
    },
    async mcp__codex_apps__google_drive_get_document_text({document_id}) {
      documentsRead.push(document_id);
      return {structuredContent: {paragraphs: [{text: "Remove the first vertex."}]}};
    }
  };
  const lookup = Function("tools", "text", "return (async () => {" + recipe("Source locations") + "})();");
  await lookup(tools, value => values.push(value));
  assert.deepEqual(documentsRead, ["week-11-3"]);
  assert.deepEqual(values, ["Remove the first vertex."]);
  results.push({id: "another-version"});
  await lookup(tools, value => values.push(value));
  assert.equal(documentsRead.length, 1);
  const {createDocumentationLinks} = require("../assets/documentation-links.js");
  const {createSlideReferenceHandler} = require("../assets/slide-reference-server.cjs");
  assert.equal(typeof createSlideReferenceHandler, "function");
  const links = createDocumentationLinks([
    {id:"lecture-16", filename:"Lecture 16 - Gene prediction.pptx", labels:["Lecture 16"], slides:[18, 21]},
    {id:"lecture-15", filename:"Lecture 15 - Conservation.pptx", labels:["Lecture 15"], slides:[7]}
  ], {referencePrefix:"/references/"});
  const found = links.findSlideReferences("Lecture 16, slide 18 and Lecture 15, slide 7");
  assert.deepEqual(found.map(({title, localHref}) => ({title, localHref})), [
    {title:"Lecture 16", localHref:"/references/lecture-16#slide-18"},
    {title:"Lecture 15", localHref:"/references/lecture-15#slide-7"}
  ]);
  function fragment() { return {children:[], append(...nodes) { this.children.push(...nodes); }}; }
  const document = {
    baseURI:"http://127.0.0.1:53876/",
    createDocumentFragment:fragment,
    createElement(tag) { return {tagName:tag.toUpperCase(), textContent:"", children:[], append(...nodes) { this.children.push(...nodes); }}; }
  };
  const element = {ownerDocument:document, replaceChildren(...nodes) { this.children = nodes; }};
  links.renderSourceCitation(element, "Lecture 16, slide 18", {local:true});
  const link = element.children[0].children.find(node => node?.tagName === "A");
  assert.equal(link.target, "_blank");
  assert.match(link.href, /\/references\/lecture-16#slide-18$/);
});

checkRule("documented-steps", "require a learner decision and exclude unsupported rules", async () => {
  const {chooseMaterials, keepCourseScenarios, validateNotation, approved} = runRecipe("Documented steps", {},
    "return {chooseMaterials, keepCourseScenarios, validateNotation, approved};");
  const candidates = ["Slides", "Board notes"];
  let asked = 0;
  const ask = async (_question, choices) => { asked++; return choices[1]; };
  assert.equal(await chooseMaterials(candidates, true, ask), candidates);
  assert.equal(await chooseMaterials(candidates, false, ask), "Board notes");
  assert.equal(asked, 1);
  const missingAnswer = {...scenario, steps: [{...scenario.steps[0], answer: undefined}, scenario.steps[1]]};
  assert.throws(() => auditCoverage(requirements, [missingAnswer]), /Missing learner decision.*initialize/);
  const standard = {name:"New graph", procedures:[{basis:"standard"}]};
  const invented = {name:"Changed second DFS start", procedures:[{basis:"lecture"}, {basis:"To Do-only variation"}]};
  assert.deepEqual(keepCourseScenarios([standard, invented]), [standard]);
  assert.deepEqual(approved.map(({name}) => name), ["Boolean closure"]);
  const eigenScenarios = [
    {name:"Path eigenvectors", notation:[{role:"eigenvector matrix", name:"M"}]},
    {name:"Cycle eigenvectors", notation:[{role:"eigenvector matrix", name:"M"}]},
    {name:"Three-vertex path", notation:[{role:"graph", name:"P₃"}]}
  ];
  assert.deepEqual(validateNotation(eigenScenarios), eigenScenarios);
  assert.equal(eigenScenarios[2].notation[0].name, "P₃");
  assert.throws(() => validateNotation([
    ...eigenScenarios.slice(0, 2),
    {name:"Renamed eigenvectors", notation:[{role:"eigenvector matrix", name:"N"}]}
  ]), /Use M for eigenvector matrix, not N/);
});

checkRule("documented-prompt-display", "place current instructions above the answer input or Grade", () => {
  const draw = runRecipe("Documented prompt display", {}, "return drawSourceInstruction;");
  const element = {hidden:true, textContent:"stale instruction"};
  const placements = [];
  const answerFields = {hidden:false, before(node) { placements.push(["answer",node]); }};
  const gradeButton = {before(node) { placements.push(["grade",node]); }};
  const view = {sourceInstruction:"Count proper colorings of the triangle.", hint:"Multiply the choices for each vertex."};

  draw(view, element, {answerFields, gradeButton});
  assert.equal(element.hidden,false);
  assert.equal(element.textContent,view.sourceInstruction);
  assert.doesNotMatch(element.textContent,/Multiply the choices/);

  answerFields.hidden = true;
  draw(view, element, {answerFields, gradeButton});
  draw({hint:view.hint}, element, {gradeButton});
  assert.deepEqual(placements,[["answer",element],["grade",element],["grade",element]]);
  assert.equal(element.hidden,true);
  assert.equal(element.textContent,"");
});

checkRule("case-coverage-and-difficulty", "report an omitted case with its source", () => {
  auditCoverage(requirements, [scenario]);
  assert.throws(() => auditCoverage(requirements, [{...scenario, steps: scenario.steps.slice(1)}]), /Topological order, initial queue.*initial-queue/);
  assert.throws(() => auditCoverage(requirements, [scenario], {difficultyRequested: true}), /difficulty levels/);
  auditCoverage(requirements, [{...scenario, level: "Easy"}, {...scenario, level: "Hard"}], {difficultyRequested: true});
});

checkRule("difficulty-levels", "default to one trace, open Easy at the concrete question, combine steps only when requested, and keep help available", () => {
  const createEasySteps = runRecipe("Difficulty levels",
    {scenario, levelsRequested:false, createSession, hardControl:{hidden:true}, hardToggle:{}},
    "return createEasySteps;");
  const shortAnswer = {id:"orientation", shortAnswer:true, prompt:"Which strand?", answer:"minus",
    easyChoices:["plus", "minus", "unknown"]};
  const converted = createEasySteps([shortAnswer])[0];
  assert.equal(converted.kind, "choice");
  assert.deepEqual(converted.choices, shortAnswer.easyChoices);
  assert.equal(converted.answer, "minus");
  const structured = {id:"table", shortAnswer:true, table:true, answer:"matrix", easyChoices:["matrix", "graph"]};
  assert.equal(createEasySteps([structured])[0].kind, undefined);
  assert.throws(() => createEasySteps([{id:"missing", shortAnswer:true, answer:"x"}]), /Easy choices are required/);
  const authored = {...scenario, hard:{steps:[{...scenario.steps[0], practices:["initial-queue","dequeue"]}]}};
  const open = (levelsRequested, testScenario = authored, savedDifficulty) => {
    const hardToggle = {checked:false}, hardControl = {hidden:true};
    const hintButton = {hidden:true}, answerStructure = {hidden:false};
    const revealResult = {hidden:true}, questionButton = {hidden:true}, questionResponse = {textContent:""};
    const asked = [];
    const askAgent = async (...args) => { asked.push(args); return "Use the notation only."; };
    const scenarioSelect = {value:"queue", options:["queue","stack"]};
    let screen;
    const tableRegion = {}, actionRegion = {}, placements = [];
    const recipe = runRecipe("Difficulty levels", {hardToggle, hardControl, scenarioSelect, tableRegion, actionRegion,
      scenario:testScenario, levelsRequested, createSession, hintButton, answerStructure, revealResult,
      questionButton, questionResponse, askAgent, asked, savedDifficulty,
      draw:(view, table, actions) => {screen = view; placements.push({table, actions});}},
      "return {renderDifficulty, hardClarificationRule, askDifficultyQuestion, difficultyChangeTargets, getDifficulty: () => difficulty, getGame: () => game, controls:{hintButton, answerStructure, revealResult, questionButton}, asked};");
    recipe.renderDifficulty();
    return {hardToggle, hardControl, scenarioSelect, tableRegion, actionRegion, placements, ...recipe, screen: () => screen};
  };
  const targets = open(true).difficultyChangeTargets;
  assert.deepEqual(targets("easy", {appliesToOther:true}), ["easy", "hard"]);
  assert.deepEqual(targets("hard", {appliesToOther:true}), ["easy", "hard"]);
  assert.deepEqual(targets("easy", {only:"easy", appliesToOther:true}), ["easy"]);
  assert.deepEqual(targets("hard", {only:"hard"}), ["hard"]);
  assert.deepEqual(targets("hard", {appliesToOther:false}), ["hard"]);
  assert.equal(targets("easy"), null);
  const gated = {...authored, steps:[{...authored.steps[0], requireAction:true}, ...authored.steps.slice(1)]};
  assert.equal(open(true, gated).screen().phase, "action");
  const standard = open(false);
  assert.equal(standard.screen().phase, "result");
  assert.equal(standard.screen().resultPrompt, authored.steps[0].prompt);
  assert.equal(standard.getGame().skipStep().phase, "result");
  assert.equal(standard.getGame().previousStep().phase, "result");
  assert.equal(standard.getGame().restart().phase, "result");
  const oldState = createSession({scenarioId:authored.id, steps:authored.steps}).getState();
  const directSteps = authored.steps.map(step => ({...step, resultOnly:true}));
  assert.equal(createSession({scenarioId:authored.id, steps:directSteps, state:oldState}).render().phase, "result");
  assert.equal(standard.hardControl.hidden, true);
  assert.equal(standard.controls.revealResult.hidden, false);
  assert.equal(standard.controls.questionButton.hidden, false);
  standard.hardToggle.checked = true;
  standard.renderDifficulty();
  assert.equal(standard.getDifficulty(), undefined);
  assert.equal(standard.getGame().jump("take").stepId, "take");

  const savedHard = open(true, authored, "hard");
  assert.equal(savedHard.getDifficulty(), "hard");
  const noSavedDifficulty = open(true, authored);
  assert.equal(noSavedDifficulty.getDifficulty(), undefined);

  const levels = open(true);
  const easy = levels.getGame();
  assert.equal(levels.hardControl.hidden, false);
  levels.hardToggle.checked = true;
  levels.hardToggle.onchange();
  assert.equal(levels.placements.length, 2);
  for (const placement of levels.placements) {
    assert.equal(placement.table, levels.tableRegion);
    assert.equal(placement.actions, levels.actionRegion);
  }
  assert.equal(levels.getDifficulty(), "hard");
  assert.equal(levels.controls.hintButton.hidden, false);
  assert.equal(levels.controls.answerStructure.hidden, true);
  assert.equal(levels.controls.revealResult.hidden, false);
  assert.equal(levels.controls.questionButton.hidden, false);
  assert.deepEqual([standard.controls.questionButton.hidden, levels.controls.questionButton.hidden], [false, false]);
  assert.match(levels.hardClarificationRule(), /wording or notation only/);
  return levels.askDifficultyQuestion("What does this symbol mean?").then(() => {
    assert.equal(levels.asked.length, 1);
    assert.match(levels.asked[0][2], /Do not provide the solution method/);
    levels.getGame().render = () => ({phase:"settled"});
    levels.renderDifficulty();
    assert.equal(levels.controls.hintButton.hidden, false);
    assert.equal(levels.controls.answerStructure.hidden, false);
    assert.equal(levels.hardClarificationRule(), "");
    return levels.askDifficultyQuestion("Now explain the result.");
  }).then(() => {
    assert.equal(levels.asked[1][2], "");
    assert.equal(levels.controls.revealResult.hidden, false);
    assert.equal(levels.controls.questionButton.hidden, false);
  }).then(() => {
    assert.deepEqual(levels.scenarioSelect, {value:"queue", options:["queue","stack"]});
    assert.equal(levels.screen().phase, "settled");
    assert.throws(() => levels.getGame().jump("take"), /unknown step/);
    levels.hardToggle.checked = false;
    levels.hardToggle.onchange();
    assert.equal(levels.getGame(), easy);
  });
});

async function checkAnalyzerSelections(prob, value) {
  const {CIRCUIT_PLAYWRIGHT_PACKAGE:pkg,CIRCUIT_BROWSER_EXE:exe}=process.env;
  if (!pkg || !exe) return;
  const browser=await require(pkg).chromium.launch({executablePath:exe,headless:true});
  try {
    const page=await browser.newPage({hasTouch:true});
    page.setDefaultTimeout(4000);
    await page.setContent(`<main id="board"><div></div><div></div><div></div><div></div></main>
      <aside><input type="range" min="0" max="1" step="0.1" value="1" data-role-key="initial">
      <button data-role-key="initial">1</button><button data-role-key="value">1</button></aside><output></output>
      <button id="dictionary"><span>Define</span></button><div id="reply"></div><section id="notes"></section><div id="term"></div>`);
    const src=readFileSync(new URL("../assets/math-analyzer.mjs",import.meta.url),"base64");
    await page.evaluate(async ({src,prob,value})=>{
      const {concreteFormula,renderEquation,linkMathTerms,bindAnalyzer,bindDefinitionPicker,renderMathType,mathType,mathKind}=await import("data:text/javascript;base64,"+src);
      const board=document.querySelector("main"),inputs=document.querySelector("aside");
      const belief={kind:"Variable",type:["State","Belief state","Distribution","State"],definition:"Belief over possible states"};
      const slider=inputs.querySelector("input"), roles=[prob,value,prob];
      function draw() {
        inputs.querySelector("button").textContent=slider.value;
        roles.forEach((role,i)=>{
          const host=board.children[i];
          const line=concreteFormula([[role===prob?slider.value:"1",role]]);
          renderEquation(host,{...line,id:String(i),name:"Step "+i,explanation:role.definition});
          if (!i) linkMathTerms(host.querySelector("p"),{"Starting probability":"initial"},{concrete:true});
        });
        renderEquation(board.lastElementChild,{id:"belief",name:"Belief",latex:"b=p(s_t\\mid h_t),h_{t+1}=(h_t,a_t,o_{t+1})",
          explanation:"Bayes’ rule turns that history into a distribution.",links:[["h_t","history"]],terms:{history:"h_t","a distribution":"b"}});
      }
      draw();
      slider.oninput=draw;
      const description=document.querySelector("output");
      description.setAttribute("data-keep-selection","");
      const analyzer=bindAnalyzer(board,{inputs,explain(){},onClear(){
        description.textContent="";
        renderMathType(description,"","");
      },inspect:({chunks,keys,phrase,latex})=>{
        if (phrase) board.dataset.picked=JSON.stringify([phrase,latex]);
        const role=chunks[0].id==="belief"?belief:roles[chunks[0].id];
        description.textContent=role.definition;
        renderMathType(description,mathType(keys[0],role.type),mathKind(keys[0],role.kind));
      }});
      window.readSelection=()=>analyzer.current();
      const term=document.getElementById("term");
      bindDefinitionPicker({
        button:document.getElementById("dictionary"),
        areas:[{root:board,selector:"p"},document.getElementById("reply"),{root:document.getElementById("notes"),selector:"p"}],
        lookup:item=>{term.textContent=JSON.stringify(item);},
        reset:()=>{term.textContent="";}
      });
    },{src,prob,value});
    const terms=page.locator("main [data-role-key]");
    const linked=page.locator('math[data-formula="belief"]');
    assert.equal(await linked.locator('[data-equation-anchor="history"]').first().textContent(),"h");
    assert.equal(await linked.locator('[data-link], [aria-pressed=true]').count(),0);
    assert.ok(await linked.locator('[data-symbol]').evaluateAll(items=>items.every(item=>
      getComputedStyle(item).backgroundColor==="rgba(0, 0, 0, 0)" &&
      getComputedStyle(item).color===getComputedStyle(item.closest("math")).color)));
    assert.deepEqual(await page.locator("main > div:not(:last-child)").evaluateAll(rows=>rows.map(row=>{
      const heading=row.querySelector("h3"), text=row.querySelector("p"), math=row.querySelector("math");
      const below=heading.getBoundingClientRect().bottom<=text.getBoundingClientRect().top;
      const above=text.getBoundingClientRect().bottom<=math.getBoundingClientRect().top;
      return [heading.textContent,text.textContent,math.dataset.formula,below && above];
    })),[prob,value,prob].map((role,i)=>["Step "+i,role.definition,String(i),true]));
    async function expectTerm(role) {
      const initial=role===prob;
      assert.deepEqual(await terms.evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-pressed")==="true")),[initial,!initial,initial]);
      assert.deepEqual(await page.locator("aside > *").evaluateAll(nodes=>nodes.map(n=>n.hasAttribute("data-highlighted"))),[initial,initial,!initial]);
      assert.equal(await page.locator("output").textContent(),role.definition);
      const expected=initial ? ["Type","Function","Number","probability"] : ["Type","Function","Number"];
      assert.deepEqual(await page.locator("output + .element-type span").allTextContents(),expected);
    }
    // A touch drag can finish just above a symbol while crossing the row.
    const gesture=await page.context().newCDPSession(page);
    const equation=page.locator('math[data-formula="belief"] [data-symbol]');
    const [startBox,endBox]=await Promise.all([equation.first().boundingBox(),equation.nth(3).boundingBox()]);
    for (const [type,touchPoints] of [
      ["touchStart",[{x:startBox.x+startBox.width/2,y:startBox.y+startBox.height/2}]],
      ["touchMove",[{x:endBox.x+endBox.width/2,y:endBox.y-6}]],["touchEnd",[]]
    ]) await gesture.send("Input.dispatchTouchEvent",{type,touchPoints});
    assert.equal(await page.evaluate(()=>window.readSelection()?.latex),"b=p(");
    await page.locator('main [data-symbol="b"]').click();
    assert.deepEqual(await page.locator("output + .element-type span").allTextContents(),
      ["Type","Variable","State","Belief state","Distribution"]);
    const links=page.locator('main > div:last-child p [role="button"]');
    assert.deepEqual(await links.allTextContents(),["history","a distribution"]);
    await links.first().click();
    assert.deepEqual(JSON.parse(await page.getAttribute("main","data-picked")),["history","h_t"]);
    assert.deepEqual(await page.locator('math [aria-pressed=true]').allTextContents(),["h","t","h","t"]);
    await page.click("output");
    assert.equal(await links.first().getAttribute("aria-pressed"),"true");
    await links.last().press("Enter");
    assert.deepEqual(await page.locator('math [aria-pressed=true]').allTextContents(),["b"]);
    // A text drag must not count as clicking away even without native selection.
    const heading=page.locator("main h3").last();
    await heading.evaluate(el=>{el.style.userSelect="none";});
    const box=await heading.boundingBox();
    await page.mouse.move(box.x+2,box.y+5);
    await page.mouse.down();
    await page.mouse.move(box.x+40,box.y+5,{steps:5});
    await page.mouse.up();
    assert.equal(await links.last().getAttribute("aria-pressed"),"true");
    await page.locator("main h3").last().click();
    assert.equal(await page.evaluate(()=>window.readSelection()),null);
    assert.equal(await page.locator("main .origin,main [aria-pressed=true]").count(),0);
    assert.equal(await page.textContent("output"),"");
    await page.locator("main .math-term").first().tap();
    await expectTerm(prob);
    await page.locator("main h3").first().tap();
    assert.equal(await page.locator("main [aria-pressed=true],aside [data-highlighted]").count(),0);
    await terms.nth(2).click();
    await expectTerm(prob);
    await terms.first().click();
    await expectTerm(prob);
    await terms.nth(1).click();
    await expectTerm(value);
    await page.locator('aside button[data-role-key="initial"]').press("Enter");
    await expectTerm(prob);
    await page.locator('aside button[data-role-key="value"]').click();
    await expectTerm(value);
    await page.locator("input").press("ArrowLeft");
    await expectTerm(prob);
    assert.deepEqual(await terms.allTextContents(),["0.9","1","0.9"]);
    await page.click("#dictionary");
    await links.first().click();
    assert.equal(JSON.parse(await page.textContent("#term")).phrase,"history");
    await expectTerm(prob);
    await page.evaluate(()=>{
      document.getElementById("board").insertAdjacentHTML("beforeend","<p>First step.</p><p>Compare <strong>future</strong> <em>rewards</em>.</p>");
      document.getElementById("reply").innerHTML="Your <b>return</b> changes.";
      document.getElementById("notes").innerHTML="<p>Saved <b>explanation</b>.</p>";
    });
    const term=page.locator("#term");
    const a=await page.locator("p strong").boundingBox(), b=await page.locator("p em").boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
    await page.mouse.down();
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2,{steps:4});
    await page.mouse.up();
    const found=JSON.parse(await term.textContent());
    assert.equal(found.phrase,"future rewards");
    assert.equal(found.explanation,"Compare future rewards.");
    assert.equal(found.area,"board");
    await page.click("#reply b");
    assert.equal(JSON.parse(await term.textContent()).phrase,"return");
    await page.click("#notes b");
    assert.equal(JSON.parse(await term.textContent()).phrase,"explanation");
    await expectTerm(prob);
    await page.locator("#dictionary span").tap();
    assert.equal(await page.getAttribute("#dictionary","aria-pressed"),"false");
    await page.locator("#dictionary span").tap();
    assert.equal(await page.getAttribute("#dictionary","aria-pressed"),"true");
    await page.keyboard.press("Escape");
    await page.click("p strong");
    assert.equal(await term.textContent(),"");
  } finally {await browser.close();}
}

checkRule("math-analyzer", "link only mapped prose, clear on click away, show all types and preserve dictionary, input and tutor context", async () => {
  const {parseLatex,tutorContext,wordSpan,concreteFormula,abstractSpan,mathType,mathKind,showMathMode}=await import("../assets/math-analyzer.mjs");
  const symbolic={}, worked={}, inputs={};
  for (const mode of [false,true,false]) {
    showMathMode(mode,symbolic,worked,inputs);
    assert.equal(symbolic.hidden,mode);
    assert.equal(worked.hidden,!mode);
    assert.equal(inputs.hidden,!mode);
  }
  for (const symbol of ["|","∣","and","=","≈"]) assert.equal(mathType(symbol),"Logic");
  for (const symbol of ["+","×","−","∑"]) assert.equal(mathType(symbol,"probability"),"Operator");
  assert.equal(mathType("p","probability"),"probability");
  assert.equal(mathType("1","probability"),"probability");
  assert.equal(mathType("1","{1, 0}"),"{1, 0}");
  assert.equal(mathType("1","Integer"),"Integer");
  assert.equal(mathKind("s","Variable"),"Variable");
  assert.equal(mathKind("p","Function"),"Function");
  assert.equal(mathKind("1","Variable"),"Variable");
  assert.equal(mathKind("1","Function"),"Function");
  assert.equal(mathKind("1"),"Constant");
  assert.equal(mathKind("+","Variable"),"Addition");
  assert.equal(mathKind("=","Function"),"Equality");
  const eq={id:"1.5",latex:"p_0(s_0)V_\\pi(s_0)"};
  const element=(key,latex,definition)=>({key,latex,definition,targets:[abstractSpan(eq,latex)]});
  const prob={...element("initial","p_0(s_0)","Starting probability"),kind:"Function",type:["Number","probability"]};
  const weight=element("product",eq.latex,"Weighted starting value");
  const value={...element("value","V_\\pi(s_0)","Policy value"),kind:"Function",type:"Number"};
  const line=x=>concreteFormula([[x,prob],["\\times",weight],["1",value]]);
  assert.deepEqual(line("1").roles,[prob,weight,value]);
  assert.deepEqual(line("0.7").roles,line("1").roles);
  assert.equal(line("0.7").roles[0],line("1").roles[0]);
  await checkAnalyzerSelections(prob,value);
  assert.deepEqual(value.targets,[{id:"1.5",from:6,to:11}]);
  assert.throws(()=>concreteFormula([["1",prob],["+"],["1",value]]),/Missing abstract/);
  assert.throws(()=>abstractSpan(eq,"R"),/Unknown abstract/);
  const text="The expected reward depends on the starting state.";
  assert.equal(wordSpan(text,6).phrase,"expected");
  assert.deepEqual(wordSpan(text,17,5),{phrase:"expected reward",from:4,to:19,explanation:text});
  assert.equal(wordSpan("A one-step update",4).phrase,"one-step");
  const formula=String.raw`V_\pi(s_0)=\sum_{t=0}^T R(s_t,a_t)`;
  const parsed=parseLatex(formula);
  assert.equal(parsed.slice(5,0),String.raw`V_\pi(s_0)`);
  assert.equal(parsed.slice(1,1),String.raw`\pi`);
  assert.equal(parsed.slice(4,4),"0");
  assert.equal(parsed.slice(7,11),String.raw`\sum_{t=0}^T`);
  assert.equal(parsed.tokens.filter(t=>t.symbol==="s").length,2);
  assert.deepEqual(parseLatex(parsed.slice()).tokens,parsed.tokens);
  const selection={latex:parsed.slice(0,5)};
  const source={url:"book.pdf#page=13",section:"1.1.1",text:"Policy value"};
  assert.throws(()=>tutorContext({},selection,null),/reference/);
  assert.deepEqual(tutorContext(source,selection,null),{source,selection,mode:"abstract",values:null});
  const concrete=tutorContext(source,selection,{reward:42},{question:"Why?",source:null});
  assert.equal(concrete.mode,"concrete");
  assert.equal(concrete.values.reward,42);
  assert.equal(concrete.source,source);
  assert.equal(concrete.selection,selection);
});

checkRule("sandbox-mode", "show every numbered block and propagate a changed control with matching paper and toy sizes", () => {
  const createSandbox = runRecipe("Sandbox mode", {}, "return createSandbox;");
  const baseline = createSandbox();
  assert.deepEqual(baseline.blocks.map(block => [block.number, block.id, block.visible]), [
    [1, "A", true], [2, "B", true], [3, "C", true], [4, "D", true]
  ]);
  assert.deepEqual(baseline.blocks.map(block => block.value), [2, 3, 6, 5]);
  assert.deepEqual(baseline.blocks.map(block => block.reference), [2, 3, 6, 5]);
  assert.deepEqual(baseline.sizes.rows, [
    {unit:"positions", paper:"unreported", toy:3},
    {unit:"scores", paper:"unreported", toy:3},
    {unit:"scores per position", paper:"unreported", toy:1}
  ]);
  assert.match(baseline.interpretation, /No paper interpretation is claimed/);

  const changed = createSandbox({controlStep:"A", value:5, from:"A", to:"D"});
  assert.deepEqual(changed.blocks.map(block => block.value), [5, 6, 12, 11]);
  assert.deepEqual(changed.blocks.map(block => block.reference), [2, 3, 6, 5]);
  assert.deepEqual(changed.blocks.filter(block => block.changed).map(block => block.id), ["A", "B", "C", "D"]);
  assert.deepEqual(changed.blocks.map(block => block.effect), [3, 3, 6, 6]);
  assert.equal(changed.finalPrediction, 11);
  assert.match(changed.prompt, /step A.*from A to D/);

  const partial = createSandbox({controlStep:"B", value:5, from:"B", to:"C",
    paperSize:{positions:6, scores:120, scoresPerPosition:20}});
  assert.deepEqual(partial.blocks.map(block => block.value), [2, 5, 10, 9]);
  assert.deepEqual(partial.blocks.filter(block => block.inRequestedRange).map(block => block.id), ["B", "C"]);
  assert.equal(partial.blocks.find(block => block.id === "B").controlInPlay, true);
  assert.deepEqual(partial.sizes.rows, [
    {unit:"positions", paper:6, toy:3},
    {unit:"scores", paper:120, toy:3},
    {unit:"scores per position", paper:20, toy:1}
  ]);
});

checkRule("action-and-result", "only Hint shows guidance and Show answer renders an inline neutral reveal below Hint", async () => {
  assertGradeControls("Action and result");
  const actionSection = doc.split(/^## /m).find(part => part.startsWith("Action and result\n"));
  assert.match(actionSection, /\.grade-summary\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*nowrap;/);
  assert.doesNotMatch(actionSection, /\.grade-summary\s*\{[^}]*flex-wrap:\s*wrap;/);
  assert.match(actionSection, /\.grade-summary #feedback\s*\{[^}]*margin:\s*0;/);
  assert.match(actionSection, /#gradeExplanation\s*\{[^}]*margin-top:/);
  assert.match(actionSection, /@media \(max-width:\s*36rem\)[\s\S]*\.grade-summary\s*\{[^}]*gap:\s*\.25rem;[^}]*padding-inline:\s*\.25rem;/);
  const step = {
    ...scenario.steps[0], requireAction:true, actionPrompt:"What would you draw?",
    given:"Insert 9.", hint:"Use the key modulo the table size.",
    view:"Graph", actionView:"Blank matrix", resultView:"Filled matrix"
  };
  const game = createSession({scenarioId:"setup", steps:[step, scenario.steps[1]]});
  const nodes = new Map();
  const document = {getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, {dataset:{}, setAttribute() {}, replaceChildren() {}});
    return nodes.get(id);
  }};
  const sizeAnswerBox = runRecipe("Answer-box keyboard", {document:{querySelectorAll:() => []}}, "return sizeAnswerBox;");
  const renderRevealControl = runRecipe("Show answer feedback", {}, "return renderRevealControl;");
  const draw = runRecipe("Action and result", {document, game, renderAiFeedback, renderRevealControl, setFeedback, sizeAnswerBox,
    renderBoard:() => {}, refreshProgress:() => {}, hasNextScenario: () => false}, "return draw;");
  draw(game.render());
  assert.equal(nodes.get("given").textContent, "Insert 9.");
  assert.equal(nodes.get("guess").rows, 2);
  assert.equal(nodes.get("hint").hidden, true);
  assert.equal(nodes.get("hint").textContent, "");
  assert.equal(nodes.get("answer").hidden, true);
  nodes.get("guess").value = "My drafted action";
  nodes.get("hintButton").onclick();
  assert.equal(nodes.get("hint").hidden, false);
  assert.match(nodes.get("hint").textContent, /modulo/);
  assert.equal(nodes.get("guess").value, "My drafted action");
  assert.equal(game.render().phase, "action");
  assert.equal(game.getStats().actionFirst, 0);

  nodes.get("hintButton").onclick();
  await game.submitAction("Draw a queue.", reject);
  assert.equal(game.render().actionFeedback, "Incorrect.");
  assert.equal(game.render().hint, undefined);
  assert.equal(game.render().board, "Graph");
  assert.equal(game.render().resultPrompt, undefined);
  draw(game.toggleHint());
  assert.equal(nodes.get("hint").textContent, step.hint);
  assert.equal(nodes.get("gradeExplanation").hidden, true);
  assert.equal(nodes.get("showFeedback").hidden, false);
  nodes.get("showFeedback").onclick();
  assert.equal(nodes.get("gradeExplanation").hidden, false);
  assert.equal(nodes.get("gradeExplanation").textContent, "AI feedback: " + feedback);
  draw(game.render(), {preserveFeedback:true});
  assert.equal(nodes.get("gradeExplanation").hidden, false);
  await game.submitAction("Draw an adjacency matrix.", accept);
  draw(game.render());
  assert.equal(nodes.get("intended").hidden, false);
  assert.equal(nodes.get("answer").hidden, true);
  assert.equal(game.render().board, "Blank matrix");
  await game.submitResult("Z", reject);
  assert.equal(game.render().phase, "result");
  assert.equal(game.render().resultAnswer, undefined);
  await game.submitResult(step.answer, accept);
  draw(game.render());
  assert.equal(game.render().board, "Filled matrix");
  assert.equal(game.render().resultAnswer, step.answer);
  assert.equal(nodes.get("answer").hidden, true);
  assert.equal(game.next().hint, undefined);
  assert.equal(game.render().hintOpen, false);

  const actionRevealGame = createSession({scenarioId:"action-reveal", steps:[step]});
  draw(actionRevealGame.render());
  const actionRevealView = actionRevealGame.revealAction();
  draw(actionRevealView);
  assert.equal(actionRevealView.actionRevealed, true);
  assert.equal(actionRevealView.resultRevealed, false);
  assert.equal(nodes.get("answer").hidden, false);
  assert.equal(nodes.get("answer").textContent, "Expected action: " + step.action);
  assert.equal(nodes.get("intended").hidden, true);

  const resultRevealGame = createSession({scenarioId:"result-reveal", steps:[step]});
  await resultRevealGame.submitAction("Draw an adjacency matrix.", accept);
  draw(resultRevealGame.render());
  const resultRevealView = resultRevealGame.revealResult();
  draw(resultRevealView);
  assert.equal(resultRevealView.actionRevealed, false);
  assert.equal(resultRevealView.resultRevealed, true);
  assert.equal(nodes.get("answer").hidden, false);
  assert.equal(nodes.get("answer").textContent, "Expected result: " + step.answer);
  assert.equal(nodes.get("intended").hidden, false);

  draw(game.restart());
  const control = nodes.get("reveal");
  control.onclick();
  assert.equal(control.textContent, "Continue");
  assert.equal(nodes.get("question").textContent, step.actionPrompt);
  assert.equal(nodes.get("answer").textContent, "Expected action: " + step.action);
  control.onclick();
  assert.equal(control.textContent, "Show answer");
  assert.equal(nodes.get("question").textContent, step.prompt);
  control.onclick();
  assert.equal(control.textContent, "Continue");
  assert.equal(game.render().stepId, step.id);
  assert.match(nodes.get("answer").textContent, /Expected result:/);
  control.onclick();
  assert.equal(control.textContent, "Show answer");
  assert.equal(game.render().stepId, scenario.steps[1].id);

  const actionResultRecipe = doc.split(/^## Action and result\n/m)[1].split(/^## /m)[0];
  assert.match(actionResultRecipe, /<p id="hint" hidden><\/p>\s*<p id="answer" class="answer-reveal" hidden><\/p>/);
  assert.match(actionResultRecipe, /\.answer-reveal\s*\{[\s\S]*background:\s*#eef0f2/);
  assert.doesNotMatch(actionResultRecipe, /answer-reveal[\s\S]*background:\s*(?:green|#(?:[0-9a-f]{3})?0f0)/i);
});

test("the quadratic probing example leaves the method behind Hint in both phases", async () => {
  const section = doc.split("### Example distinguishing an instruction from a hint\n")[1];
  const source = section.match(/^~~~js\n([\s\S]*?)^~~~$/m)[1];
  const nextProbe = Function(source + "\nreturn nextProbe;")();
  const game = createSession({scenarioId:"probe", steps:[nextProbe]});
  const action = game.render();
  assert.doesNotMatch(action.given + " " + action.actionPrompt, nextProbe.methodClue);
  assert.equal(action.hint, undefined);
  await game.submitAction("Find the next probe index.", accept);
  const result = game.render();
  assert.equal(result.resultPrompt, "Which index would you check next?");
  assert.doesNotMatch(result.actionAnswer + " " + result.resultPrompt, nextProbe.methodClue);
  assert.equal(result.hint, undefined);
  assert.match(game.toggleHint().hint, nextProbe.methodClue);
  assert.equal(game.render().resultAnswer, undefined);
  assert.equal(game.render().phase, "result");
});

checkRule("symmetric-matrix-grading", "grade label-paired distances from either half and keep entered values", () => {
  const answer = {
    labels:["A","B","CD"],
    cells:[[null,5,11],[5,null,12],[11,12,null]]
  };
  const matrix = {
    rowLabels:["B","CD","A"],
    columnLabels:["CD","A","B"],
    cells:[["12","5",""],["0","",""],["22 / 2","",""]]
  };
  const draft = structuredClone(matrix);
  const submit = changes => gradeSymmetricMatrix({...matrix,...changes},answer);

  const right = submit();
  assert.equal(right.complete, true);
  assert.deepEqual(right.cellMarks, Array.from({length:3}, () => Array(3).fill("Correct")));
  assert.deepEqual(matrix, draft);
  assert.equal(submit({cells:[["","5",""],["0","","12"],["22 / 2","",""]]}).complete,true);

  const missing = submit({cells:[["12","",""],["0","",""],["22 / 2","",""]]});
  assert.equal(missing.complete,false);
  assert.equal(missing.cellMarks[0][1],"Recheck this entry");
  assert.equal(missing.cellMarks[2][2],"Recheck this entry");
  const conflict = submit({cells:[["12","5",""],["0","",""],["22 / 2","","6"]]});
  assert.equal(conflict.complete,false);
  assert.equal(conflict.cellMarks[0][1],"Correct");
  assert.equal(conflict.cellMarks[2][2],"Recheck this entry");
  assert.equal(submit({cells:[["12","5",""],["0.001","",""],["22 / 2","",""]]}).complete,false);

  const duplicate = submit({columnLabels:["CD","A","A"]});
  assert.equal(duplicate.complete,false);
  assert.deepEqual(duplicate.columnMarks,["Correct","Recheck this entry","Recheck this entry"]);
  assert.equal(submit({rowLabels:["B","","A"]}).complete,false);
  assert.equal(submit({rowLabels:["B","CD","A","E"]}).complete,false);
  assert.equal(submit({cells:[["12","5","","4"],...matrix.cells.slice(1)]}).complete,false);
  assert.equal(gradeSymmetricMatrix({rowLabels:["X"],columnLabels:["A"],cells:[[""]]},
    {labels:["A"],cells:[[null]]}).complete,false);

  const rounded = structuredClone(matrix);
  rounded.cells[0][1] = "5.001";
  assert.equal(gradeSymmetricMatrix(rounded,answer,{tolerance:0.002}).complete,true);
  rounded.cells[1][0] = "0.001";
  assert.equal(gradeSymmetricMatrix(rounded,answer,{tolerance:0.002}).complete,false);

  const diagonalRequired = structuredClone(answer);
  diagonalRequired.cells[0][0] = 0;
  assert.equal(gradeSymmetricMatrix(matrix,diagonalRequired).complete,true);
  diagonalRequired.cells[0][0] = 3;
  assert.equal(gradeSymmetricMatrix(matrix,diagonalRequired).complete,false);
  const explicit = structuredClone(matrix);
  explicit.cells[2][1] = "3";
  assert.equal(gradeSymmetricMatrix(explicit,diagonalRequired).complete,true);
});

checkRule("multi-entry-feedback", "mark required blanks and accept optional blanks without changing entries", () => {
  const grade = runRecipe("Multi-entry feedback", {}, "return gradeTableEntries;");
  const submitted = [[[0, "", 4, ""]]];
  assert.deepEqual(grade(submitted, [[[null, 6, 4, null]]], Object.is, value => value === 0), {
    marks: [[["Correct", "Recheck this entry", "Correct", "Correct"]]], complete: false
  });
  assert.deepEqual(submitted, [[[0, "", 4, ""]]]);
  const section = doc.split(/^## /m).find(part => part.startsWith("Multi-entry feedback\n"));
  assert.match(section, /<input aria-label="Column 1" placeholder="Column 1">/);
  assert.match(section, /<input aria-label="Row 1" placeholder="Row 1">/);
  assert.match(section, /<input aria-label="Value at row 1, column 2">/);
});

checkRule("show-answer-feedback", "show local marks immediately then explain missed work", async () => {
  const showSection = doc.split(/^## /m).find(part => part.startsWith("Show answer feedback\n"));
  assert.match(showSection, /one dash-prefixed line per mistake/);
  assert.match(showSection, /renderAiFeedbackItems/);
  const {show, wire} = runRecipe("Show answer feedback", {renderAiFeedbackItems}, "return {show:showAnswerFeedback, wire:wireRevealControl};");
  const button = {};
  let index = 0, reviewing = false, shown;
  wire(button, {
    isReviewing: () => reviewing,
    showCurrentAnswer() { shown = ["Place 10", "Color 10 black"][index]; reviewing = true; },
    continueOneStep() { index++; reviewing = false; }
  });
  button.onclick();
  assert.equal(shown, "Place 10");
  assert.equal(index, 0);
  assert.equal(button.textContent, "Continue");
  button.onclick();
  assert.equal(index, 1);
  assert.equal(button.textContent, "Show answer");
  button.onclick();
  assert.equal(shown, "Color 10 black");
  const compare = runRecipe("Multi-entry feedback", {}, "return gradeTableEntries;");
  const draft = [[[2, 4, "", ""]]];
  const expected = [[[2, 6, 9, null]]];
  const expectedValues = expected[0][0];
  const progress = {entries: compare(draft, expected).marks.flat(2).map((mark, i) => ({
    value: draft[0][0][i],
    status: mark === "Correct" ? "correct" : draft[0][0][i] === "" ? "unfinished" : "incorrect"
  }))};
  const seen = [];
  const details = [];
  let active = true;
  const delayed = Promise.withResolvers();
  const controls = {
    draft, expected: expectedValues, prompt: {type: "quantitative"}, compare: submitted => {
      assert.equal(submitted, draft);
      return progress;
    },
    answerDetail: options => { details.push(options); return "Expected detail"; },
    showAnswer: ({draft: revealedDraft, progress: marks, values}) => {
      assert.deepEqual(revealedDraft, draft);
      assert.deepEqual(values, [
        {value: 2, mark: "Correct"},
        {value: 6, mark: "Answer revealed"},
        {value: 9, mark: "Answer revealed"},
        {value: "", mark: "Correct"}
      ]);
      seen.push(marks);
    },
    isCurrent: () => active,
    present: message => seen.push(message),
    explain: (snapshot, {maxSentences}) => {
      assert.deepEqual(snapshot.entries.map(entry => entry.status), ["correct", "incorrect", "unfinished", "correct"]);
      assert.equal(maxSentences, 4);
      return delayed.promise;
    }
  };
  const request = show({...controls, expected: expectedValues});
  assert.deepEqual(seen, [progress, "Generating AI feedback..."]);
  assert.equal(details[0].includeSpecificValues, true);
  assert.equal(details[0].includePlainEnglishExplanation, true);
  assert.equal(details[0].includeCalculation, undefined);
  assert.deepEqual(draft, [[[2, 4, "", ""]]]);
  delayed.resolve("- The missing branch is absent from each affected path.");
  await request;
  assert.equal(seen.at(-1), "- The missing branch is absent from each affected path.");

  active = false;
  await show(controls);
  assert.equal(seen.at(-1), "Generating AI feedback...");
  active = true;
  await show({...controls, explain: () => Promise.reject(Error("offline"))});
  assert.equal(seen.at(-1), "AI feedback is unavailable.");
  await show({...controls, explain: () => Promise.resolve("The answer contains an error.")});
  assert.equal(seen.at(-1), "AI feedback is unavailable.");
});

test("Grade and Show answer share wording checks and retry unavailable verdicts", async () => {
  const createWordingCheck = runRecipe("Grading and AI feedback", {makeGrader}, "return createWordingCheck;");
  for (const first of ["grade", "showAnswer"]) {
    const asked = [];
    let response = true;
    const check = createWordingCheck(
      (_id, text) => text === "pS" ? true : null,
      async (id, text) => { asked.push([id, text]); return response; }
    );
    const actions = {grade: check, showAnswer: check};
    const second = first === "grade" ? "showAnswer" : "grade";
    const wording = "fraction of synonymous changes";
    assert.equal(await actions[first]("description", "pS"), true);
    assert.equal(await actions[second]("description", "pS"), true);
    assert.deepEqual(asked, []);
    assert.deepEqual(await Promise.all([
      actions[first]("description", wording), actions[second]("description", wording)
    ]), [true, true]);
    assert.equal(await actions[second]("description", wording), true);
    assert.deepEqual(asked, [["description", wording]]);
    response = false;
    assert.equal(await actions[second]("another field", wording), false);
    assert.equal(await actions[first]("another field", wording), false);
    response = null;
    assert.equal(await actions[first]("description", "new wording"), null);
    response = true;
    assert.equal(await actions[second]("description", "new wording"), true);
    assert.equal(await actions[first]("description", "new wording"), true);
    assert.deepEqual(asked.slice(1), [["another field", wording], ["description", "new wording"], ["description", "new wording"]]);
  }
});

checkRule("grading-and-ai-feedback", "grade interpretable numeric answers locally, send other misses to AI, display three labeled outcomes, and regrade one captured submission", async () => {
  const gradingSection = doc.split(/^## /m).find(part => part.startsWith("Grading and AI feedback\n"));
  assert.match(gradingSection, /<div class="grade-summary">[\s\S]*<p id="feedback"[\s\S]*<button[^>]*id="showFeedback"[\s\S]*<button[^>]*id="regrade"[\s\S]*<\/div>\s*<div id="gradeExplanation"/);
  assert.match(gradingSection, /\.grade-summary\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*nowrap;/);
  assert.doesNotMatch(gradingSection, /\.grade-summary\s*\{[^}]*flex-wrap:\s*wrap;/);
  assert.match(gradingSection, /\.grade-summary #feedback\s*\{[^}]*margin:\s*0;/);
  assert.match(gradingSection, /#gradeExplanation\s*\{[^}]*margin-top:/);
  assert.match(gradingSection, /\.ai-feedback-items\s*\{[^}]*padding-inline-start:/);
  assert.match(gradingSection, /one dash-prefixed line per submitted mistake/);
  assert.deepEqual(parseAiFeedbackItems("The whole answer is wrong."), []);
  assert.deepEqual(parseAiFeedbackItems("- First mistake\n• Second mistake"), ["First mistake", "Second mistake"]);
  const makeNode = tag => ({tag, children:[], textContent:"", append(...nodes) { this.children.push(...nodes); }});
  const feedbackDocument = {createTextNode:textContent => ({tag:"#text", textContent}), createElement:makeNode};
  const feedbackPanel = makeNode("div");
  feedbackPanel.ownerDocument = feedbackDocument;
  assert.deepEqual(renderAiFeedbackItems(feedbackPanel, "- First mistake\n- Second mistake"), ["First mistake", "Second mistake"]);
  assert.equal(feedbackPanel.children[0].textContent, "AI feedback:");
  assert.equal(feedbackPanel.children[1].tag, "ul");
  assert.equal(feedbackPanel.children[1].className, "ai-feedback-items");
  assert.deepEqual(feedbackPanel.children[1].children.map(item => item.textContent), ["First mistake", "Second mistake"]);
  assert.match(gradingSection, /@media \(max-width:\s*36rem\)[\s\S]*\.grade-summary\s*\{[^}]*gap:\s*\.25rem;[^}]*padding-inline:\s*\.25rem;/);
  const rationaleSection = doc.split(/^## /m).find(part => part.startsWith("Correct answer rationale\n"));
  assert.match(rationaleSection, /<div class="grade-summary">[\s\S]*<p id="feedback"[\s\S]*<button id="whyButton"[\s\S]*<button id="explainButton"[\s\S]*AI Explain[\s\S]*<\/div>\s*<p id="whyPanel"/);
  assert.match(rationaleSection, /\.grade-summary\s*\{[^}]*display:\s*flex;[^}]*flex-wrap:\s*nowrap;/);
  assert.doesNotMatch(rationaleSection, /\.grade-summary\s*\{[^}]*flex-wrap:\s*wrap;/);
  assert.match(rationaleSection, /#whyPanel\s*\{[^}]*margin-top:/);
  assert.match(rationaleSection, /@media \(max-width:\s*36rem\)[\s\S]*\.grade-summary\s*\{[^}]*gap:\s*\.25rem;[^}]*padding-inline:\s*\.25rem;/);
  let reply = {correct: true};
  const requests = [];
  const grader = makeGrader(async request => { requests.push(request); return reply; });
  const step = scenario.steps[0];
  const grade = (guess, phase = "result", rubricStep = step) => grader({scenarioId: "queue", stepId: rubricStep.id, phase, guess, step: rubricStep});
  for (const [guess, kind, details] of [
    ["B1, C1", "labels", step.resultRule],
    ["12", "numbers", {expected: [12]}],
    ["10.50", "numbers", {expected: [10.5]}],
    ["21/2", "numbers", {expected: [10.5]}],
    ["21 / 2", "numbers", {expected: [10.5]}],
    ["2 9.9", "numbers", {expected: [10, 2], ordered:false, tolerance:0.11}],
    ["move", "choice", {options: ["keep", "move"], expected: "move"}]
  ]) {
    assert.equal((await grade(guess, "result", {...step, resultRule: {...details, kind}})).correct, true);
  }
  assert.equal(requests.length, 0);
  const wrongNumber = await grade("99", "result", {...step,
    resultRule:{kind:"numbers", expected:[10.5]}});
  assert.deepEqual(wrongNumber, {correct:false, feedback:"Check the numeric value."});
  assert.equal(requests.length, 0);
  const undefinedFraction = await grade("1/0", "result", {...step, resultRule:{kind:"numbers", expected:10.5}});
  assert.equal(undefinedFraction.correct, false);
  assert.equal(requests.length, 0);
  const wrongChoice = await grade("keep", "result", {...step,
    resultRule:{kind:"choice", options:["keep", "move"], expected:"move"}});
  assert.deepEqual(wrongChoice, {correct:false, feedback:""});
  assert.equal(requests.length, 0);
  assert.equal((await grade("Name the starts", "action")).correct, true);
  assert.equal((await grade("Z")).correct, true);
  assert.deepEqual(requests.map(({phase, guess}) => [phase, guess]), [["action", "Name the starts"], ["result", "Z"]]);
  reply = {correct: false, feedback};
  assert.equal((await grade("A1")).feedback, feedback);
  reply = {correct: false, feedback: " "};
  assert.equal(await grade("A1"), null);
  reply = {correct: true};
  const rounded = {id: "third", resultRule: {kind: "numbers", expected: 1 / 3, tolerance: 0.01}};
  const requestsBeforeRounded = requests.length;
  assert.equal((await grade("0.33", "result", rounded)).correct, true);
  assert.equal(requests.length, requestsBeforeRounded);
  const verdict = await judgeOnServer({scenarioId: "queue", stepId: "take", instance: 1, phase: "result", guess: "Z"},
    (_, instance) => makeQueueScenario(instance).steps, async request => {
      assert.equal(request.input.expected, "A2");
      return {correct: false, feedback};
    });
  assert.deepEqual(verdict, {correct: false, feedback});
  const renderVerdict = runRecipe("Grading and AI feedback", {makeGrader, renderAiFeedback, setFeedback}, "return renderVerdict;");
  const element = {dataset:{}};
  const button = {setAttribute(name, value) { this[name] = value; }};
  const panel = {};
  renderVerdict(element, {correct:true}, button, panel);
  assert.deepEqual(element, {dataset:{tone:"correct"}, textContent:"Correct."});
  assert.equal(button.hidden, true);
  assert.equal(renderVerdict(element, verdict, button, panel), feedback);
  assert.deepEqual(element, {dataset:{tone:"incorrect"}, textContent:"Incorrect."});
  assert.equal(button.textContent, "Show feedback");
  assert.equal(panel.hidden, true);
  button.onclick();
  assert.equal(button["aria-expanded"], "true");
  assert.equal(panel.textContent, "AI feedback: " + feedback);
  renderVerdict(element, verdict, button, panel, {preserveOpen:true});
  assert.equal(panel.hidden, false);
  assert.equal(panel.textContent, "AI feedback: " + feedback);
  reply = {correct:false, partiallyCorrect:true, feedback:"- The queue start is wrong."};
  const partial = await grade("B1");
  assert.deepEqual(partial, reply);
  assert.equal(renderVerdict(element, partial, button, panel), reply.feedback);
  assert.deepEqual(element, {dataset:{tone:"partial"}, textContent:"Partially correct."});
  assert.equal(panel.hidden, true);
  button.onclick();
  assert.equal(panel.textContent, "AI feedback: " + reply.feedback);
  button.onclick();
  assert.equal(panel.hidden, true);
  const gradingHelpers = runRecipe("Grading and AI feedback", {makeGrader, renderAiFeedback, setFeedback}, "return {createRegradeController, gradeStoredChoice};");
  const {createRegradeController, gradeStoredChoice} = gradingHelpers;
  assert.deepEqual(gradeStoredChoice("move", "move"), {correct:true, feedback:""});
  assert.deepEqual(gradeStoredChoice("keep", "move"), {correct:false, feedback:""});
  const regradeButton = {hidden:true, setAttribute(name, value) { this[name] = value; }, removeAttribute(name) { delete this[name]; }};
  const original = {
    id:"submission-1", answer:"B1 then C1", board:{cells:["B1","C1"]},
    verdict:"partial", feedback:"- The second start is wrong."
  };
  const regradeRequests = [], applied = [];
  const regradeStatus = {hidden:true, textContent:""};
  let release;
  const regrade = createRegradeController({button:regradeButton, status:regradeStatus, getSubmission:() => original,
    askReview: request => { regradeRequests.push(request); return new Promise(resolve => { release = resolve; }); },
    applyReview: (review, submission) => applied.push({review, submission})});
  const regradeElement = {dataset:{}};
  renderVerdict(regradeElement, {correct:false, partiallyCorrect:true, feedback:original.feedback}, button, panel, {regrade});
  assert.equal(regradeButton.hidden, false);
  const firstReview = regrade.regrade();
  assert.equal(regradeButton.textContent, "Regrade");
  assert.equal(regradeButton.disabled, true);
  assert.equal(regradeStatus.hidden, false);
  assert.equal(regradeStatus.textContent, "Re-grading answer with a strong model...");
  const duplicateReview = regrade.regrade();
  assert.equal(regradeRequests.length, 1);
  assert.deepEqual(regradeRequests[0].submission, original);
  assert.deepEqual(Object.keys(regradeRequests[0]), ["submission"]);
  original.answer = "draft changed after Grade";
  original.board.cells[0] = "draft board changed";
  release({verdict:"correct", feedback:"Accepted equivalent reasoning.", rationale:"The meaning is sound.", validAlternatives:["C1, B1"]});
  await Promise.all([firstReview, duplicateReview]);
  assert.equal(regradeRequests.length, 1);
  assert.equal(applied.length, 1);
  assert.deepEqual(applied[0].submission.answer, "B1 then C1");
  assert.deepEqual(applied[0].submission.board, {cells:["B1","C1"]});
  assert.equal(regradeStatus.hidden, true);
  assert.equal(regradeButton.hidden, true);

  const failureButton = {hidden:true, setAttribute(name, value) { this[name] = value; }, removeAttribute(name) { delete this[name]; }};
  const failureStatus = {hidden:true, textContent:""};
  const failureElement = {dataset:{}};
  const failure = {...original, id:"submission-2", answer:"wrong draft", board:{cells:["Z"]}, verdict:"incorrect", feedback:"- The queue start is wrong."};
  let failedRequests = 0, failedApply = 0;
  const failedRegrade = createRegradeController({button:failureButton, status:failureStatus, getSubmission:() => failure,
    askReview: () => { failedRequests++; return Promise.reject(new Error("offline")); },
    applyReview: () => { failedApply++; }});
  renderVerdict(failureElement, {correct:false, feedback:failure.feedback}, button, panel, {regrade:failedRegrade});
  await failedRegrade.regrade();
  await failedRegrade.regrade();
  assert.equal(failedRequests, 2);
  assert.equal(failedApply, 0);
  assert.equal(failureButton.hidden, false);
  assert.equal(failureButton.disabled, false);
  assert.equal(failureStatus.hidden, true);
  assert.equal(failureElement.textContent, "Incorrect.");
  assert.equal(failure.answer, "wrong draft");
  assert.deepEqual(failure.board, {cells:["Z"]});
  const choiceButton = {hidden:true, setAttribute() {}, removeAttribute() {}};
  let choiceRequests = 0;
  const choiceRegrade = createRegradeController({button:choiceButton, getSubmission:() => ({
    id:"submission-choice", kind:"choice", verdict:"incorrect", answer:"keep", feedback:""}),
    askReview: () => { choiceRequests++; }, applyReview: () => { throw Error("choice Regrade must not run"); }});
  choiceRegrade.sync();
  assert.equal(choiceButton.hidden, true);
  await choiceRegrade.regrade();
  assert.equal(choiceRequests, 0);
  let staleCurrent = {id:"submission-3", answer:"stale", board:{cells:["A"]}, verdict:"partial", feedback:"- The old answer is wrong."};
  let releaseStale;
  const staleButton = {hidden:true, setAttribute() {}, removeAttribute() {}};
  const staleApplied = [];
  const staleRegrade = createRegradeController({button:staleButton, getSubmission:() => staleCurrent,
    askReview: () => new Promise(resolve => { releaseStale = resolve; }),
    applyReview: review => staleApplied.push(review)});
  staleRegrade.sync();
  const staleAttempt = staleRegrade.regrade();
  staleCurrent = null;
  releaseStale({verdict:"correct", feedback:"new", rationale:"new", validAlternatives:[]});
  await staleAttempt;
  assert.deepEqual(staleApplied, []);
  assert.equal(staleButton.hidden, true);
  staleRegrade.sync();
  assert.equal(staleButton.hidden, true);
  const {game} = openQueue();
  assert.equal((await game.submitAction("My draft", unavailable)).status, "unavailable");
  assert.equal(game.render().actionGuess, "My draft");
  assert.equal(game.render().phase, "action");
  assert.equal(game.getStats().actionFirst, 0);
  let finish;
  const delayed = game.submitAction("My action", () => new Promise(resolve => { finish = resolve; }));
  await Promise.resolve();
  game.jump("take");
  finish({correct: true});
  assert.equal((await delayed).status, "stale");
  assert.equal(game.getStats().actionFirst, 0);
});

test("a locally graded choice supplies its question and submitted label for explanation", async () => {
  const step = {id:"strand", prompt:"Which strand does the arrow indicate?", resultOnly:true,
    resultRule:{kind:"choice", options:["p","m"], expected:"p"},
    choices:[{value:"p",label:"Plus strand"},{value:"m",label:"Minus strand"}]};
  const session = createSession({scenarioId:"locus", steps:[step]});
  const noAiGrade = () => { throw new Error("MCQ grading must stay local"); };
  const failed = await session.submitResult("m", noAiGrade);
  assert.equal(failed.status, "graded");
  assert.equal(failed.correct, false);
  assert.deepEqual(session.render().feedbackRequest, {question:step.prompt, selectedText:"Minus strand"});
  const correct = await session.submitResult("p", noAiGrade);
  assert.equal(correct.correct, true);
  assert.equal(session.render().feedbackRequest, undefined);
});

test("choice-feedback-explanation: explain the original multiple-choice selection without regrading", async () => {
  const render = runRecipe("Grading and AI feedback", {makeGrader, renderAiFeedback, setFeedback}, "return renderAiFeedback;");
  const button = {hidden:true, disabled:false, setAttribute(name, value) { this[name] = value; }};
  const panel = {hidden:true, textContent:""};
  const requests = [];
  let release;
  const original = {question:"Which strand is transcribed?", selectedText:"right to left on the minus strand"};
  const askFeedback = snapshot => {
    requests.push(snapshot);
    return new Promise((resolve, reject) => { release = {resolve, reject}; });
  };
  render(button, panel, "", {feedbackContext:original, askFeedback});
  assert.equal(button.hidden, false);
  original.selectedText = "left to right on the plus strand";
  button.onclick();
  assert.equal(panel.textContent, "Generating AI feedback...");
  await Promise.resolve();
  assert.deepEqual(requests[0], {question:"Which strand is transcribed?", selectedText:"right to left on the minus strand"});
  release.resolve("- The selected strand conflicts with the displayed gene direction.");
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(panel.textContent, /AI feedback:.*selected strand/);
  assert.equal(button.hidden, false);

  let staleRelease;
  const next = {question:"Which state follows the promoter?", selectedText:"F+"};
  render(button, panel, "", {feedbackContext:next, askFeedback: snapshot => {
    requests.push(snapshot);
    return new Promise(resolve => { staleRelease = resolve; });
  }});
  button.onclick();
  assert.equal(panel.textContent, "Generating AI feedback...");
  await Promise.resolve();
  render(button, panel, "", {feedbackContext:{question:"New step", selectedText:"P+"}, askFeedback});
  staleRelease("stale explanation");
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.doesNotMatch(panel.textContent, /stale explanation/);

  let failures = 0;
  const retry = {question:"New step", selectedText:"P+"};
  render(button, panel, "", {feedbackContext:retry, askFeedback: () => {
    failures++;
    if (failures === 1) return Promise.reject(new Error("offline"));
    return Promise.resolve({feedback:"- The selected state is the promoter."});
  }});
  button.onclick();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(panel.textContent, /unavailable.*Try again/i);
  button.onclick();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(panel.textContent, /AI feedback:.*selected state/);
});

test("a single hashing answer credits the verified phases and resumes at the first unanswered prompt", async () => {
  const steps = [
    {id:"home", action:"Calculate the home index.", prompt:"Which index is tried first?", answer:"2"},
    {id:"place", action:"Insert 9 in an empty slot.", prompt:"Where is 9 stored?", answer:"2"},
    {id:"next", action:"Calculate the next key's home index.", prompt:"Which index is tried first for 26?", answer:"5", view:"9 in slot 2"}
  ];
  const guess = "9 mod 7 = 2, insert 9 at index 2";
  const grade = makeGrader(request => judgeOnServer(request, () => steps, async ({input, instructions}) => {
    assert.match(instructions, /independently|own merits/);
    assert.match(instructions, /dash-prefixed line per submitted mistake/);
    assert.match(instructions, /Omit correct parts, praise, and omissions/);
    assert.deepEqual(input.following.map(({stepId, phase}) => [stepId, phase]), [
      ["home", "result"], ["place", "action"], ["place", "result"], ["next", "action"], ["next", "result"]
    ]);
    return {correct:true, partiallyCorrect:false, feedback:"", additionalPhases:3};
  }));
  const game = createSession({scenarioId:"hash", steps});
  const accepted = await game.submitAction(guess, grade);
  assert.equal(accepted.correct, true);
  assert.equal(accepted.view.stepId, "next");
  assert.equal(accepted.view.phase, "action");
  assert.equal(accepted.view.board, "9 in slot 2");
  assert.match(accepted.view.progressFeedback.message, /^Correct\./);
  assert.equal(accepted.view.progressFeedback.items.length, 4);
  assert.match(accepted.view.progressFeedback.items[3], /Step 2 \(result\).*Where is 9 stored/);
  assert.equal(game.getStats().actionCorrect, 2);
  assert.equal(game.getStats().resultCorrect, 2);
  assert.equal(game.getStats().resultReveals, 0);
  assert.equal(createSession({scenarioId:"hash", steps, state:game.getState()}).render().stepId, "next");

  const shorter = createSession({scenarioId:"hash", steps});
  await shorter.submitAction("9 mod 7 = 2", async () => ({correct:true, additionalPhases:1}));
  assert.equal(shorter.render().stepId, "place");
  assert.equal(shorter.render().phase, "action");
  assert.equal(shorter.getStats().resultCorrect, 1);

  const mixed = createSession({scenarioId:"hash", steps});
  const mistake = {offset:3, feedback:"Recheck the slot you chose for insertion."};
  const mixedAnswer = await mixed.submitAction("9 mod 7 = 2, insert 9 at index 3", async () =>
    ({correct:true, additionalPhases:2, followingMistake:mistake}));
  assert.equal(mixedAnswer.correct, true);
  assert.equal(mixedAnswer.view.stepId, "place");
  assert.equal(mixedAnswer.view.phase, "result");
  assert.match(mixedAnswer.view.progressFeedback.message, /^Partially correct/);
  assert.deepEqual(mixedAnswer.view.progressFeedback.items.map(item => item.split(" — ")[0]),
    ["Step 1 (action)", "Step 1 (result)", "Step 2 (action)", "Step 2 (result)"]);
  assert.match(mixedAnswer.view.progressFeedback.items.at(-1), /Needs another try/);
  assert.equal(mixed.getStats().resultFirst, 2);
  assert.equal(mixed.getStats().resultCorrect, 1);
  assert.equal(mixedAnswer.view.hint, undefined);
  assert.match(mixed.render().aiFeedback, /Recheck the slot/);

  const missing = createSession({scenarioId:"hash", steps});
  assert.equal((await missing.submitAction(guess, async () => ({correct:true, additionalPhases:6}))).status, "unavailable");
  assert.equal(missing.getStats().actionFirst, 0);
  const end = await missing.submitAction(guess, async () => ({correct:true, additionalPhases:5}));
  assert.equal(end.view.completed, true);
  assert.equal(end.view.phase, "settled");
});

checkRule("optional-new-problem", "wire it only on request and save matching new givens and rubric", () => {
  const newProblemButton = {};
  const storage = new Map();
  const localStorage = {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)};
  let view;
  const bindings = {createSession, makeQueueScenario, localStorage, newProblemButton, draw: value => { view = value; }, refreshProgress() {}};
  const readInstance = "return () => scenario;";
  runRecipe("Optional new problem", {...bindings, newProblemRequested: false}, readInstance);
  assert.equal(newProblemButton.onclick, undefined);
  const active = runRecipe("Optional new problem", {...bindings, newProblemRequested: true}, readInstance);
  assert.match(active().steps[0].given, /B1 → A1/);
  newProblemButton.onclick();
  assert.match(view.given, /A2 → B2/);
  assert.deepEqual(active().steps[0].resultRule.expected, ["A2", "C2"]);
  const reopened = runRecipe("Optional new problem", {...bindings, newProblemRequested: true}, readInstance);
  assert.equal(reopened().instance, 1);
  assert.equal(reopened().steps[0].answer, "A2, C2");
});

checkRule("subskill-dropdown", "switch routes while preserving the main game's current step", () => {
  const main = openQueue().game;
  main.jump("take");
  const subskill = createSession({scenarioId: "multiply", steps: scenario.steps});
  let view;
  let changeRoute;
  const location = {hash: "#main"};
  runRecipe("Subskill dropdown", {
    adjacencyRound: main, multiplicationRound: subskill, vectorRound: {}, determinantRound: {}, location,
    draw: value => { view = value; }, refreshProgress() {},
    addEventListener: (event, handler) => { assert.equal(event, "hashchange"); changeRoute = handler; }
  });
  location.hash = "#multiply"; changeRoute();
  assert.equal(view.scenarioId, "multiply");
  location.hash = "#main"; changeRoute();
  assert.equal(view.stepId, "take");
});

function checkNotesBrowser(...args) {
  const script = fileURLToPath(new URL("./notes-browser-check.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [script, ...args], {encoding:"utf8", env:process.env});
  if (process.env.CIRCUIT_PLAYWRIGHT_PACKAGE && process.env.CIRCUIT_BROWSER_EXE) {
    assert.equal(result.status, 0, result.stderr || result.stdout);
  } else {
    assert.equal(result.status, 2);
    assert.match(result.stderr, /CIRCUIT_PLAYWRIGHT_PACKAGE/);
  }
}

checkRule("notes-notepad", "copy emojis, render Markdown and LaTeX, and retain editable source and tables across scenarios, replays and reloads", () => checkNotesBrowser());
checkRule("notes-drawing-pad", "edit, delete, and clone sketches while retaining independent scenario drafts",
  () => checkNotesBrowser("pad"));
checkRule("scratch-calculator", "evaluate typed expressions and save intermediate values",
  () => checkNotesBrowser("calculator"));

checkRule("clarification-chat", "open the ? chat, use the requested tutor tier, and answer without changing the game state", async () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Clarification chat\n"));
  const html = section?.match(/^~~~html\n([\s\S]*?)^~~~$/m)?.[1] ?? "";
  assert.ok(html.indexOf('id="reveal"') < html.indexOf('id="questionButton"'),
    "Place the ? button directly after Show answer.");
  assert.match(html, /id="askSolButton"[^>]*>Ask Sol<\/button>/);
  assert.match(html, /id="askAstraButton"[^>]*>Ask Astra<\/button>/);
  const questionButton = {};
  const questionPanel = {hidden:true};
  const questionInput = {value:"  Why is this the next step?  ", focus() { this.focused = true; }};
  const answerBox = {value:"Draft before first question"};
  const tableCells = [
    {value:"filled"}, {value:""}, {value:"other"}, {value:""}
  ];
  const cells = tableCells.map(control => ({
    tagName:"TD",
    querySelector(selector) { assert.equal(selector, "input, textarea, select"); return control; }
  }));
  const headerRow = {
    cells:[{tagName:"TH", textContent:"column 1"}, {tagName:"TH", textContent:"column 2"}]
  };
  const rowHeader = {tagName:"TH", textContent:"row label"};
  const dataRows = [
    {cells:[rowHeader, ...cells.slice(0, 2)]}, {cells:cells.slice(2)}
  ];
  const answerTable = {
    rows:[headerRow, ...dataRows]
  };
  const choices = [{value:"edge 12"}];
  const moves = ["Place 12"];
  const answerArea = {querySelectorAll(selector) {
    if (selector === "table") return [answerTable];
    if (selector === "input[type=radio]:checked, input[type=checkbox]:checked, select") return choices;
    throw new Error("Unexpected learner-state selector: " + selector);
  }, querySelector(selector) {
    assert.equal(selector, "[data-answer-box]");
    return answerBox;
  }};
  const currentAnswerArea = () => answerArea;
  const currentMoves = () => [...moves];
  const genscanFigure = {
    currentSrc:"data:image/png;base64,AA==", src:"data:image/png;base64,AA==",
    alt:"GenScan state graph", getAttribute(name) {
      return name === "data-figure-name" ? "GenScan" : null;
    }, closest(selector) {
      if (selector === '[hidden], [aria-hidden="true"]') return null;
      assert.equal(selector, "figure");
      return {querySelector(inner) {
        assert.equal(inner, "figcaption");
        return {textContent:"strand label"};
      }};
    }
  };
  const blatFigure = {
    currentSrc:"data:image/jpeg;base64,Ag==", src:"data:image/jpeg;base64,Ag==",
    alt:"BLAT alignment details", getAttribute(name) {
      return name === "data-figure-name" ? "BLAT" : null;
    }, closest(selector) {
      if (selector === '[hidden], [aria-hidden="true"]') return null;
      assert.equal(selector, "figure");
      return {querySelector(inner) {
        assert.equal(inner, "figcaption");
        return {textContent:"strand label"};
      }};
    }
  };
  const hiddenFigure = {
    currentSrc:"data:image/png;base64,Aw==", src:"data:image/png;base64,Aw==",
    alt:"Hidden distractor", hidden:true,
    closest() { return null; }
  };
  const currentViewRoot = {querySelectorAll(selector) {
    assert.equal(selector, "figure img, img[data-course-figure], img[data-figure-name]");
    return [genscanFigure, blatFigure, hiddenFigure];
  }};
  const questionResponse = {textContent:""};
  const questionForm = {};
  const askSolButton = {};
  const askAstraButton = {};
  const bindCompression=Function(readFileSync(new URL("../assets/compress-explanation.js",import.meta.url),"utf8")+"\nreturn bindCompression;")();
  const compressReply={}, compressStatus={}, compressUI={bindCompression,compressReply,compressStatus};
  assert.match(html, /id="compressReply"[^>]*hidden>Compress<\/button>/);
  const sourceRoot = {replaceChildren(...nodes) { this.nodes = nodes; }};
  const document = {
    querySelector(selector) {
      assert.equal(selector, "[data-selected-sources]");
      return sourceRoot;
    },
    createElement(tag) {
      return {tagName:tag.toUpperCase(), className:"", textContent:"", append() {},
        setAttribute() {}, addEventListener() {}};
    }
  };
  const currentView = {scenarioId:"queue", stepId:"take", phase:"action"};
  const progress = {stepId:"take", attempts:0};
  const asked = [];
  const game = {render() { return currentView; }, getStats() { return progress; }};
  function receive(tier, message, config) {
    assert.equal(message.role, "user");
    const [context, ...images] = message.content;
    assert.equal(context.type, "text");
    const lines = context.text.split("\n");
    const data = lines.find(line => line.includes('"learnerQuestion"'));
    const labels = lines.filter(line => /^(Primary|Supporting) figure /.test(line));
    const {learnerQuestion:question, currentView:view} = JSON.parse(data);
    if (images.length) {
      view.figureContext = labels.join("\n");
      view.figureAttachments = images;
    }
    asked.push({tier, question, view, config, message});
    if (view.explanation) return view.explanation.startsWith("Use the current") ? "Use the latest draft." : "Latest draft.";
    return "Use the current queue state and the latest draft.";
  }
  const askSol = async (message, config) => receive("sol", message, config);
  const askAstra = async (message, config) => receive("astra", message, config);
  const flush = () => new Promise(resolve => setImmediate(resolve));
  const sourceApi = await runRecipe("Clarification chat", {...compressUI,questionButton, questionPanel, questionInput,
    questionResponse, questionForm, askSolButton, askAstraButton, askSol, askAstra,
    game, currentAnswerArea, currentMoves, currentViewRoot, document},
    "return {attachSourceToAsk, selectedSources};");
  sourceApi.attachSourceToAsk({id:"paper-methods", title:"Paper methods", url:"https://example.test/paper", section:"Machine learning", findText:"MLPs were developed", text:"The selected source excerpt.", basis:"paper"});
  assert.equal(sourceApi.selectedSources.length, 1);
  questionButton.onclick();
  assert.equal(questionPanel.hidden, false);
  assert.equal(questionInput.focused, true);
  const press = (fields = {}) => {
    const key = {key:"Enter", defaultPrevented:false, preventDefault() { this.defaultPrevented = true; }, ...fields};
    questionInput.onkeydown(key);
    return key.defaultPrevented;
  };
  assert.equal(press({shiftKey:true}), false);
  assert.equal(press({isComposing:true}), false);
  assert.equal(press({repeat:true}), true);
  assert.equal(asked.length, 0);
  questionInput.value = "  On the GenScan diagram, which strand label is below the horizontal line?  ";
  assert.equal(press(), true);
  await flush();
  assert.deepEqual(asked.map(({message, ...rest}) => rest), [{tier:"sol", question:"On the GenScan diagram, which strand label is below the horizontal line?", config:{model:"GPT-6.2 Sol", reasoningEffort:"low"}, view:{...currentView, learnerState:{
    answerDraft:"Draft before first question",
    tables:[{rows:2, columns:2, cells:[
      {row:1, column:1, value:"filled"}, {row:1, column:2, value:""},
      {row:2, column:1, value:"other"}, {row:2, column:2, value:""}
    ]}], choices:["edge 12"], moves:["Place 12"]
  }, figureAttachments:[
    {type:"image_url", image_url:{url:"data:image/png;base64,AA=="}},
    {type:"image_url", image_url:{url:"data:image/jpeg;base64,Ag=="}}
  ], figureContext:"Primary figure 1: GenScan (strand label). Inspect this figure first when it answers the learner's question.\nSupporting figure 2: BLAT (strand label)."
  }}]);
  assert.equal(questionResponse.textContent, "Use the current queue state and the latest draft.");
  const multimodal = asked[0].message.content;
  assert.equal(multimodal[0].type, "text");
  assert.match(multimodal[0].text, /Paper methods/);
  assert.match(multimodal[0].text, /MLPs were developed/);
  assert.match(multimodal[0].text, /Primary figure 1: GenScan/);
  assert.deepEqual(multimodal.slice(1).map(part => Object.keys(part).sort()), [
    ["image_url", "type"], ["image_url", "type"]
  ]);
  answerBox.value = "Draft after the move";
  tableCells[0].value = "new filled";
  choices.splice(0, 1, {value:"edge 23"});
  moves.push("Color 12 black");
  questionInput.value = "  What does the BLAT alignment figure show after that move?  ";
  askAstraButton.onclick();
  await flush();
  assert.equal(asked.length, 2);
  assert.equal(asked[1].tier, "astra");
  assert.deepEqual(asked[1].config, {model:"gpt-6.3-astra", reasoningEffort:"xhigh"});
  assert.equal(asked[1].question, "What does the BLAT alignment figure show after that move?");
  assert.equal(asked[1].view.learnerState.answerDraft, "Draft after the move");
  assert.deepEqual(asked[1].view.learnerState.tables[0].cells, [
    {row:1, column:1, value:"new filled"}, {row:1, column:2, value:""},
    {row:2, column:1, value:"other"}, {row:2, column:2, value:""}
  ]);
  assert.deepEqual(asked[1].view.learnerState.choices, ["edge 23"]);
  assert.deepEqual(asked[1].view.learnerState.moves, ["Place 12", "Color 12 black"]);
  assert.deepEqual(asked[1].view.figureAttachments.map(figure => Object.keys(figure).sort()), [
    ["image_url", "type"], ["image_url", "type"]
  ]);
  assert.equal(asked[1].view.figureAttachments[0].image_url.url, "data:image/jpeg;base64,Ag==");
  assert.equal(asked[1].view.figureAttachments[1].image_url.url, "data:image/png;base64,AA==");
  assert.match(asked[1].view.figureContext, /^Primary figure 1: BLAT \(strand label\)/);
  assert.equal(questionResponse.textContent, "Use the current queue state and the latest draft.");
  questionInput.value = "   ";
  await questionForm.onsubmit({preventDefault() {}});
  assert.equal(asked.length, 2);
  assert.equal(compressReply.hidden,false);
  await compressReply.onclick();
  assert.equal(asked[2].tier,"astra");
  assert.equal(asked[2].view.originalQuestion,asked[1].question);
  assert.equal(asked[2].view.explanation,"Use the current queue state and the latest draft.");
  assert.match(asked[2].question,/9-word explanation to 4–5 words/);
  assert.match(asked[2].message.content[0].text,/Paper methods/);
  assert.deepEqual(asked[2].view.figureAttachments,asked[1].view.figureAttachments);
  assert.equal(questionResponse.textContent,"Use the latest draft.");
  await compressReply.onclick();
  assert.match(asked[3].question,/4-word explanation to 2 words/);
  assert.equal(asked[3].view.explanation,"Use the latest draft.");
  assert.equal(questionResponse.textContent,"Latest draft.");
  assert.equal(questionInput.value,"   ");
  assert.deepEqual(game.render(), currentView);
  assert.deepEqual(game.getStats(), progress);
  const defaultRead = runRecipe("Clarification chat", {...compressUI,questionButton, questionPanel, questionInput,
    questionResponse, questionForm, askSolButton, askAstraButton, askSol, askAstra,
    game, currentAnswerArea}, "return readLearnerState;");
  assert.deepEqual(defaultRead(answerArea).moves, [], "Games without board moves default to an empty move list.");
  questionInput.value = "Does the default answer area work?";
  const defaultQuestionForm = runRecipe("Clarification chat", {...compressUI,questionButton, questionPanel, questionInput,
    questionResponse, questionForm, askSolButton, askAstraButton, askSol, askAstra, game, document:{getElementById(id) {
      assert.equal(id, "answerArea"); return answerArea;
    }}}, "return questionForm;");
  await defaultQuestionForm.onsubmit({preventDefault() {}});
  await flush();
  assert.equal(asked.length, 5);
  assert.equal(asked[4].tier, "sol");
  assert.equal(asked[4].question, "Does the default answer area work?");
  assert.equal(asked[4].view.learnerState.answerDraft, "Draft after the move");
  assert.deepEqual(asked[4].view.learnerState.moves, []);
  assert.equal(asked[4].view.figureAttachments, undefined, "Text-only views send no image parts.");
  await compressReply.onclick();
  assert.equal(asked[5].tier,"sol");
  assert.equal(questionResponse.textContent,"Use the latest draft.");
  const button={},status={},compress=bindCompression(button,status);
  let displayed="A ten word explanation of the next step goes here.";
  const replace=text=>{displayed=text;};
  let calls=0;
  compress.offer(displayed,async()=>{calls++;return "Too short.";},replace);
  await button.onclick();
  assert.equal(calls,2);
  assert.match(status.textContent,/4–6 words/);
  assert.equal(displayed,"A ten word explanation of the next step goes here.");
  assert.equal(button.disabled,false);
  let finish;
  compress.offer(displayed,()=>new Promise(resolve=>{finish=resolve;}),replace);
  const stale=button.onclick();
  assert.equal(button.disabled,true);
  compress.clear();
  finish("A different step goes here.");
  await stale;
  assert.equal(displayed,"A ten word explanation of the next step goes here.");
  assert.equal(button.hidden,true);
});

checkRule("step-excerpts", "show saved source evidence for the active documented step", () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Step excerpts\n"));
  assert.ok(section, "Step excerpts recipe");
  assert.match(section, /\[step-excerpts\.js\]\(\.\.\/assets\/step-excerpts\.js\)/);
  assert.match(section, /Show sources/);
  assert.match(section, /sources/);
  assert.match(section, /findText/);
  assert.match(section, /Add to Ask/);
  assert.match(section, /kind:"quote"/);
  assert.match(section, /kind:"image"/);
  assert.match(section, /sources\.reset\(\)/);
  const helper = readFileSync(new URL("../assets/step-excerpts.js", import.meta.url), "utf8");
  assert.match(helper, /mountStepSources/);
  assert.match(helper, /sourceExcerpts/);
  assert.match(helper, /No source is saved for this step/);
  assert.match(helper, /Add to Ask/);
  const shell = readFileSync(new URL("../assets/arcade-shell.html", import.meta.url), "utf8");
  assert.match(shell, /id="showSourcesButton"/);
  assert.match(shell, /Show sources/);
  assert.match(shell, /id="stepSourcesPanel"/);
  const css = readFileSync(new URL("../assets/arcade-shell.css", import.meta.url), "utf8");
  assert.match(css, /\.step-sources\s*\{/);
});

checkRule("annotations", "mark source-backed claims and authored illustrations separately", () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Annotations\n"));
  assert.ok(section, "Annotations recipe");
  assert.match(section, /source-annotation/);
  assert.match(section, /authored-illustration/);
  assert.match(section, /sourceIds/);
});

checkRule("annotation-source-attachment", "attach selected source evidence to Ask context", () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Annotation source attachment\n"));
  assert.ok(section, "Annotation source attachment recipe");
  assert.match(section, /attachAnnotationSource/);
  assert.match(section, /findText/);
  assert.match(section, /sourceContext/);
});

checkRule("interpretation-panel", "keep the paper score interpretation visible", () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Interpretation panel\n"));
  assert.ok(section, "Interpretation panel recipe");
  assert.match(section, /How to interpret the paper's score/);
  assert.match(section, /renderInterpretation/);
});

checkRule("skip-and-resume", "step controls include Restart beside Prev and Skip and preserve earned credit", async () => {
  const {game, open} = openQueue();
  const stepCounter = {};
  const prevStepButton = {}, skipStepButton = {}, restartButton = {hidden:false}, nextButton = {};
  const section = doc.split(/^## /m).find(part => part.startsWith("Skip and resume\n"));
  const html = section?.match(/^~~~html\n([\s\S]*?)^~~~$/m)?.[1] ?? "";
  assert.doesNotMatch(html, /<select|Go to step/i);
  assert.match(html, /id="prevStepButton"[^>]*>Prev step<\/button>/);
  assert.match(html, /id="skipStepButton"[^>]*>Skip step<\/button>\s*<button id="restartButton"[^>]*>Restart<\/button>/);
  let view, switched = 0, nextScenarioAvailable = true;
  const choiceSource = readFileSync(new URL("../assets/choice-order.js", import.meta.url), "utf8");
  const {choicesInSavedOrder, shuffleChoiceIds} = Function(choiceSource + "\nreturn {choicesInSavedOrder, shuffleChoiceIds};")();
  const choices = [{value: "known", label: "Known answer"}, {value: "other", label: "Other answer"}];
  const quiz = {...scenario, steps: [{...scenario.steps[0], choices}, scenario.steps[1]]};
  let choiceOrders = {};
  const drawStep = runRecipe("Skip and resume", {
    game, scenario: quiz, stepCounter, prevStepButton, skipStepButton, restartButton, nextButton,
    choicesInSavedOrder, shuffleChoiceIds: choices => shuffleChoiceIds(choices, () => 0.999),
    readChoiceOrders: () => choiceOrders,
    saveChoiceOrders: orders => { choiceOrders = orders; },
    draw:next => { view = next; }, refreshProgress:() => {},
    hasNextScenario:() => nextScenarioAvailable, openNextScenario:() => { switched++; }}, "return drawStep;");
  assert.equal(stepCounter.textContent, "Step 1 of 2");
  assert.equal(prevStepButton.disabled, true);
  const original = game.getStats();
  skipStepButton.onclick();
  assert.equal(view.stepId, "take");
  assert.equal(stepCounter.textContent, "Step 2 of 2");
  assert.equal(open().render().stepId, "take");
  assert.equal(prevStepButton.disabled, false);
  assert.deepEqual(game.getStats(), original);
  skipStepButton.onclick();
  assert.equal(switched, 1);
  assert.equal(game.isComplete(), false);
  assert.deepEqual(game.getStats(), original);
  nextScenarioAvailable = false;
  drawStep(view);
  assert.equal(skipStepButton.hidden, true);

  prevStepButton.onclick();
  assert.equal(view.stepId, "initialize");
  assert.equal(open().render().stepId, "initialize");
  await game.submitAction("Find the initial queue", accept);
  const afterAction = game.getStats();
  skipStepButton.onclick();
  const resumed = open();
  assert.equal(resumed.render().stepId, "take");
  assert.match(resumed.render().given, /Initialization is complete/);
  assert.deepEqual(resumed.getStats(), afterAction);
  assert.equal(resumed.getStats().steps.take.actionFirst, 0);
  prevStepButton.onclick();
  assert.equal(view.phase, "action");
  assert.deepEqual(game.getStats(), afterAction);

  skipStepButton.onclick();
  assert.equal(stepCounter.textContent, "Step 2 of 2");
  assert.equal(skipStepButton.hidden, true);
  assert.equal(restartButton.hidden, false);
  restartButton.onclick();
  assert.deepEqual(choiceOrders, {initialize: ["other", "known"]});
  assert.equal(choicesInSavedOrder(choices, choiceOrders.initialize)[1], choices[0]);
  restartButton.onclick();
  assert.deepEqual(choiceOrders, {initialize: ["known", "other"]});
  assert.equal(stepCounter.textContent, "Step 1 of 2");
  assert.equal(open().render().stepId, "initialize");
  assert.equal(view.phase, "action");
  assert.deepEqual(game.getStats(), afterAction);
});

checkRule("previous-step", "reopen the previous step before checking and preserve its recorded progress", () => {
  const {game,open} = openQueue();
  const button = {};
  let view;
  const bind = runRecipe("Previous step", {}, "return bindPrevStep;");
  const update = bind(button, {game, draw:next => { view = next; }, refreshProgress() {}});
  assert.equal(button.disabled, true);
  game.revealAction();
  game.revealResult();
  game.next();
  game.revealAction();
  game.revealResult();
  assert.equal(game.isComplete(), true);
  const checked = game.getStats();
  update(game.render());
  assert.equal(button.disabled, false);
  button.onclick();
  assert.equal(view.stepId, "initialize");
  assert.equal(view.phase, "action");
  assert.equal(view.actionGuess, "");
  assert.equal(view.actionFeedback, "");
  assert.equal(view.resultAnswer, undefined);
  assert.equal(button.disabled, true);
  assert.deepEqual(game.getStats(), checked);
  const resumed = open();
  assert.equal(resumed.render().phase, "action");
  assert.equal(resumed.isComplete(), true);
  resumed.revealAction();
  resumed.revealResult();
  assert.equal(resumed.getStats().actionFirst, checked.actionFirst);
  assert.equal(resumed.getStats().resultFirst, checked.resultFirst);
});


checkRule("retry-step", "clear a settled step without advancing or recording another first attempt", () => {
  const {game,open} = openQueue();
  let click;
  const button = {dataset:{}, addEventListener: (_, handler) => { click = handler; }};
  let view;
  let hasNextScenario = false;
  const bind = runRecipe("Retry step", {}, "return bindRetryStep;");
  const update = bind(button, {game, draw: next => { view = next; }, refreshProgress() {},
    hasNextScenario: () => hasNextScenario});
  assert.equal(button.type, "submit");
  assert.equal(button.dataset.controlMode, "grade");
  const first = game.render();
  game.revealAction();
  game.revealResult();
  const checked = game.getStats();
  update(game.render());
  assert.equal(button.textContent, "Retry");
  assert.equal(button.dataset.controlMode, "retry");
  assert.equal(button.disabled, false);
  let prevented = false;
  click({preventDefault() { prevented = true; }});
  assert.equal(prevented, true);
  assert.equal(view.stepId, first.stepId);
  assert.equal(view.phase, first.phase);
  assert.deepEqual(view.board, first.board);
  assert.equal(view.actionGuess, "");
  assert.equal(view.resultGuess, "");
  assert.equal(view.resultAnswer, undefined);
  assert.equal(view.actionFeedback, "");
  assert.equal(view.resultFeedback, "");
  assert.equal(button.type, "submit");
  assert.equal(button.dataset.controlMode, "grade");
  const resumed = open();
  assert.equal(resumed.render().phase, first.phase);
  resumed.revealAction();
  resumed.revealResult();
  assert.equal(resumed.getStats().actionFirst, checked.actionFirst);
  assert.equal(resumed.getStats().resultFirst, checked.resultFirst);
  game.revealAction();
  game.revealResult();
  game.next();
  game.revealAction();
  const final = game.revealResult();
  update(final);
  assert.equal(button.disabled, true);
  hasNextScenario = true;
  update(final);
  assert.equal(button.textContent, "Retry");
  click({preventDefault() {}});
  assert.equal(view.stepId, final.stepId);
  assert.equal(view.resultAnswer, undefined);
  assert.equal(view.completed, true);
  assert.equal(button.textContent, "Grade");
  assert.equal(open().render().stepId, final.stepId);
});

checkRule("answer-box-keyboard", "size free-text boxes and preserve Enter and Shift+Enter", () => {
  const open = (attributes = {}) => createSession({scenarioId:"answer-rows", steps:[{...scenario.steps[0], ...attributes}]});
  const structured = open();
  assert.equal(structured.render().answerRows, 2);
  assert.equal(structured.revealAction().answerRows, 1);
  assert.equal(open({resultRule:undefined}).revealAction().answerRows, 2);
  assert.equal(open({resultRule:undefined, resultRows:4}).revealAction().answerRows, 4);
  let handler, submits = 0;
  const guess = {form: {requestSubmit() { submits++; }}, addEventListener: (_, callback) => { handler = callback; }};
  const sizeAnswerBox = runRecipe("Answer-box keyboard", {document: {querySelectorAll: () => [guess]}}, "return sizeAnswerBox;");
  sizeAnswerBox(guess);
  assert.equal(guess.rows, 2);
  const key = extra => {
    let prevented = false;
    handler({key: "Enter", preventDefault() { prevented = true; }, ...extra});
    return prevented;
  };
  assert.equal(key({shiftKey: true}), false);
  assert.equal(key({isComposing: true}), false);
  assert.equal(submits, 0);
  assert.equal(key({}), true);
  assert.equal(submits, 1);
});

checkRule("next-step-keyboard", "advance only when the next step is available and Enter is free", () => {
  let handler, advances = 0;
  const nextButton = {hidden: true, getClientRects: () => [1], click: () => { advances++; }};
  runRecipe("Next-step keyboard", {nextButton, document: {addEventListener: (_, callback) => { handler = callback; }}});
  const press = control => handler({key: "Enter", target: {closest: () => control}, preventDefault() {}});
  press(null);
  nextButton.hidden = false;
  press({role: "scenario picker"});
  assert.equal(advances, 0);
  press(nextButton);
  assert.equal(advances, 1);
});

checkRule("scenario-dropdown", "the scenario title opens the picker and the arrow follows the selection", async () => {
  let change;
  const picker = {value: "", addEventListener: (_, callback) => { change = callback; }};
  const opened = [];
  runRecipe("Scenario dropdown", {
    document: {getElementById: () => picker}, currentScenario: {id: "lecture"},
    openScenario: id => opened.push(id)
  });
  assert.equal(picker.value, "lecture");
  picker.value = "practice"; change();
  assert.deepEqual(opened, ["practice"]);

  const {CIRCUIT_PLAYWRIGHT_PACKAGE:pkg,CIRCUIT_BROWSER_EXE:exe}=process.env;
  if (!pkg || !exe) return;
  const {checkScenarioPicker}=await import("../assets/browser-checks.mjs");
  const browser=await require(pkg).chromium.launch({executablePath:exe,headless:true});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(3000);
    await page.goto(new URL("../assets/arcade-shell.html",import.meta.url).href);
    const html=doc.split("## Scenario dropdown\n")[1].split("~~~html\n")[1].split("~~~")[0];
    const title=page.getByRole("combobox",{name:"Scenarios",exact:true});
    await title.evaluate((select,markup)=>{
      const template=document.createElement("template");
      template.innerHTML=markup;
      const example=template.content.querySelector("select");
      if (example.id!==select.id || example.className!==select.className) throw Error("Picker and shell differ");
      select.innerHTML=example.innerHTML;
      select.add(new Option("A", "short"));
      select.add(new Option("A long scenario title that would otherwise push the arrow off the screen", "long"));
      document.getElementById("caseSearchToggle").hidden=false;
    },html);
    await page.addScriptTag({content:'const currentScenario={id:"lecture"};function openScenario(id){currentScenario.id=id;}\n'+recipe("Scenario dropdown")});
    await checkScenarioPicker(title,{current:"lecture",other:"practice",open:id=>title.selectOption(id),expectedTitle:/Practice problem/});
    for (const width of [1280,320]) {
      await page.setViewportSize({width,height:780});
      await title.selectOption("short");
      const small=await title.boundingBox();
      assert.ok(small.width<small.height*2,"Short title should have its arrow adjacent");
      assert.notEqual(await title.evaluate(el=>getComputedStyle(el).backgroundImage),"none");
      await title.click({position:{x:small.width-8,y:small.height/2}});
      await page.keyboard.press("Escape");
      await page.keyboard.press("ArrowDown");
      assert.equal(await title.inputValue(),"long");
      assert.equal(await page.evaluate(()=>currentScenario.id),"long");
      const large=await title.boundingBox(),search=await page.locator("#caseSearchToggle").boundingBox();
      assert.ok(large.width>small.width && large.x+large.width<=search.x && search.x+search.width<=width);
    }
  } finally { await browser.close(); }
});

checkRule("arcade-shell", "reuse the canonical shell, split desktop panes, and stack touch views", () => {
  const section = doc.split(/^## /m).find(part => part.startsWith("Arcade shell\n"));
  assert.ok(section, "Arcade shell recipe");
  const assetNames = [...section.matchAll(/^\[[^\]]+\]\(\.\.\/assets\/([A-Za-z0-9._-]+)\)$/gm)].map(match => match[1]);
  assert.deepEqual(assetNames.sort(), ["arcade-panel-state.js", "arcade-scroll.js", "arcade-shell.css", "arcade-shell.html"]);
  const html = readFileSync(new URL("../assets/arcade-shell.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const css = readFileSync(new URL("../assets/arcade-shell.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const scroll = readFileSync(new URL("../assets/arcade-scroll.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");

  assert.match(html, /<nav class="arcade-games"/);
  assert.match(html, /class="view-switch"[\s\S]*>Play<[/]button>[\s\S]*>Stats<[/]button>/);
  assert.ok(html.indexOf('class="arcade-games"') < html.indexOf('class="game-header"'));
  assert.match(html, /class="arcade-play"/);
  assert.match(html, /\barcade-workspace\b/);
  assert.match(html, /\barcade-controls\b/);
  assert.ok(html.indexOf("arcade-workspace") < html.indexOf("arcade-controls"));
  const controls = html.match(/<aside class="coach-panel arcade-controls"[\s\S]*?<\/aside>/)?.[0];
  assert.ok(controls, "Arcade controls panel");
  for (const control of ["Hint", "Show answer", "Notes"]) {
    assert.match(controls, new RegExp(`${control}<`));
  }
  assert.match(controls, /aria-label="Ask about this step"/);
  assert.match(html, /<script src="arcade-scroll\.js"><\/script>/);
  assert.match(html, /<script src="arcade-panel-state\.js"><\/script>/);
  assert.match(html, /<script src="choice-order\.js"><\/script>/);
  assert.match(html, /<script src="scenario-option\.js"><\/script>/);
  assert.match(html, /preserveVerticalScroll\s*=\s*createArcadeScrollGuard/);

  assert.match(css, /\.arcade-games\s*\{[\s\S]*display:\s*flex;[\s\S]*overflow-x:\s*auto;/);
  assert.match(css, /\.arcade-play\s*\{[\s\S]*display:\s*grid;[\s\S]*grid-template-columns:/);
  assert.match(css, /html\s*\{[^}]*overflow-anchor:\s*none;/);
  assert.match(css, /\.arcade-workspace,\s*\.arcade-controls\s*\{[\s\S]*overflow:\s*auto;[\s\S]*overflow-anchor:\s*none;/);
  assert.match(css, /\.arcade-scroll-space\s*\{[^}]*height:\s*0;[^}]*pointer-events:\s*none;/);
  assert.doesNotMatch(css, /\.arcade-controls\s*\{[^}]*min-height:\s*var\(--mobile-step-height/);
  assert.match(css, /@media \(max-width: 800px\)[\s\S]*\.arcade-play[\s\S]*display:\s*flex;[\s\S]*flex-direction:\s*column;[\s\S]*overflow:\s*visible;/);
  assert.match(scroll, /function createArcadeScrollGuard\(shell, panes\)/);
  assert.match(scroll, /button, summary, select, \[role="button"\]/);
  assert.match(scroll, /a\[href\^="#"\]/);
  assert.match(section, /preserve.*vertical position/i);
  assert.match(section, /preventScroll:true/);

  const source = readFileSync(new URL("../assets/arcade-panel-state.js", import.meta.url), "utf8");
  const setup = Function("window", "sessionStorage", "performance", source + "\nreturn rememberArcadePanels;");
  const saved = new Map();
  const session = {setItem: (key, value) => saved.set(key, value), getItem: key => saved.get(key) ?? null};
  const lifecycle = new Map();
  const browserWindow = {addEventListener: (event, callback) => lifecycle.set(event, callback)};
  let navigation = "navigate";
  const performance = {getEntriesByType: () => [{type: navigation}]};
  const remember = setup(browserWindow, session, performance);
  let game = "nj";
  let view = {scenario: "five-otu", step: 3, notes: {mode: "Calculator", open: true}};
  let restored;
  const install = () => remember("arcade-views", () => view, next => { restored = next; }, () => game);
  const views = install();
  views.save();
  const nj = view;
  game = "upgma";
  assert.equal(views.read(game), null);
  view = {scenario: "quartet", step: 1, notes: {mode: "Notes", open: true}};
  lifecycle.get("pagehide")();
  navigation = "reload";
  const reloaded = install();
  assert.deepEqual(restored, view);
  assert.deepEqual(reloaded.read("nj"), nj);
});

checkRule("scenario-completion", "only the last result earns a mark that survives refresh and replay", async () => {
  const {game, open} = openQueue();
  game.jump("take");
  assert.equal(game.isComplete(), false);
  await game.submitAction("Dequeue the front vertex", accept);
  assert.equal(game.isComplete(), false);
  await game.submitResult("Z", reject);
  assert.equal(game.isComplete(), false);
  await game.submitResult("B1", accept);
  assert.equal(open().isComplete(), true);
  const {resumeScenario} = runRecipe("Scenario completion", {}, "return {resumeScenario};");
  const completed = open();
  const before = completed.getStats();
  assert.equal(resumeScenario(completed, {refresh:true}).view.phase, "settled");
  const reopened = resumeScenario(completed);
  assert.equal(reopened.restarted, true);
  assert.equal(reopened.view.stepId, "initialize");
  assert.equal(reopened.view.phase, "action");
  assert.equal(open().isComplete(), true);
  assert.equal(open().isAttemptComplete(), false);
  assert.deepEqual(open().getStats(), before);
  open().jump("take");
  const unfinished = resumeScenario(open());
  assert.equal(unfinished.restarted, false);
  assert.equal(unfinished.view.stepId, "take");
  const another = createSession({scenarioId: "another", steps: scenario.steps, state: game.getState()});
  assert.equal(another.isComplete(), false);
  another.jump("take"); another.revealAction(); another.revealResult();
  assert.equal(another.isComplete(), true);

  let verifiedState;
  const verifiedSteps = [
    {id:"describe-table", resultOnly:true, requiredForCompletion:false, answer:"rows and columns"},
    {id:"construction", resultOnly:true, answer:"tree"},
    {id:"discrepancy", resultOnly:true, answer:"0"}
  ];
  const verified = () => createSession({
    scenarioId:"nj-hard", steps:verifiedSteps, completionPolicy:"verified-results",
    state:verifiedState, save:state => { verifiedState = state; }
  });
  const verifiedGame = verified();
  verifiedGame.revealResult();
  assert.equal(verifiedGame.isComplete(), false);
  verifiedGame.next();
  await verifiedGame.submitResult("tree", accept);
  verifiedGame.next();
  await verifiedGame.submitResult("0", accept);
  assert.equal(verified().isComplete(), true);
  assert.equal(verified().isComplete(), true);
  verified().restart();
  assert.equal(verified().isComplete(), true);

  const source = readFileSync(new URL("../assets/scenario-option.js", import.meta.url), "utf8");
  const createScenarioOption = Function("Option", source + "\nreturn createScenarioOption;")(class {
    constructor(text, value) { Object.assign(this, {text, value}); }
    setAttribute(name, value) { this[name] = value; }
  });
  const {paintScenarios, bindNextScenario} = runRecipe("Scenario completion", {createScenarioOption},
    "return {paintScenarios, bindNextScenario};");
  const picker = {replaceChildren(...options) { this.options = options; }};
  paintScenarios(picker, [{id:"lecture", title:"Lecture"}, {id:"practice", title:"Practice"}],
    new Map([["lecture", open()], ["practice", {isComplete: () => false}]]), "lecture");
  assert.equal(picker.value, "lecture");
  assert.deepEqual(picker.options.map(option => option.text), ["Lecture ✅", "Practice"]);
  assert.equal(picker.options[0]["aria-label"], "Lecture, completed");
  let complete = false;
  let opened = null;
  const button = {hidden: true, onclick: null};
  const select = {
    selectedIndex: 0,
    options: [{value: "first"}, {value: "second"}, {value: "third"}]
  };
  const refresh = bindNextScenario(button, select, () => complete, id => { opened = id; });
  assert.equal(button.hidden, true);
  complete = true;
  refresh();
  assert.equal(button.hidden, false);
  button.onclick();
  assert.equal(opened, "second");
  select.selectedIndex = 2;
  refresh();
  assert.equal(button.hidden, true);
});

checkRule("scenario-case-search", "open the matching checkpoint, consult AI on a miss, and prefer unfinished scenarios in the active mode", async () => {
  const {bindCaseSearch} = runRecipe("Scenario case search", {}, "return {bindCaseSearch};");
  const textCases = [
    {scenarioId:"first", stepIndex:9, aliases:["red near nephew in a zigzag deletion"]},
    {scenarioId:"second", stepIndex:17, aliases:["red near nephew in a zigzag deletion"]},
    {scenarioId:"other", stepIndex:2, aliases:["red far nephew in a straight deletion"]}
  ];
  const boardCases = textCases.map((entry, index) => ({...entry, stepIndex:index + 2}));
  const toggle = {setAttribute(name, value) { this[name] = value; }, focus() {}};
  const form = {hidden:true};
  const input = {value:"zigzag deletion", focus() { this.focused = true; }};
  const status = {};
  const opened = [];
  let activeMode = "text";
  const textComplete = new Set(["first"]);
  const aiRequests = [];
  bindCaseSearch({toggle, form, input, status, mode:() => activeMode,
    findWithAI:async request => {
      aiRequests.push(request);
      return request.description === "inner scarlet relative"
        ? [request.cases[1], request.cases[0], {scenarioId:"invented",stepIndex:0}]
        : [];
    },
    casesFor:mode => mode === "text" ? textCases : boardCases,
    isCompleted:(id, mode) => mode === "text" && textComplete.has(id),
    openAt:(...args) => opened.push(args)
  });
  const event = {preventDefault() {}};
  toggle.onclick();
  assert.equal(toggle["aria-expanded"], "true");
  assert.equal(input.focused, true);
  await form.onsubmit(event);
  assert.deepEqual(opened.pop(), ["second",17,"text"]);
  assert.equal(form.hidden, true);
  textComplete.add("second");
  toggle.onclick();
  await form.onsubmit(event);
  assert.deepEqual(opened.pop(), ["first",9,"text"]);
  activeMode = "interactive";
  toggle.onclick();
  await form.onsubmit(event);
  assert.deepEqual(opened.pop(), ["first",2,"interactive"]);
  assert.equal(aiRequests.length, 0);
  activeMode = "text";
  textComplete.delete("second");
  input.value = "inner scarlet relative";
  toggle.onclick();
  await form.onsubmit(event);
  assert.deepEqual(opened.pop(), ["second",17,"text"]);
  assert.equal(aiRequests[0].mode, "text");
  input.value = "red uncle";
  toggle.onclick();
  await form.onsubmit(event);
  assert.equal(aiRequests.length, 2);
  assert.equal(opened.length, 0);
  assert.equal(form.hidden, false);
  assert.match(status.textContent, /No matching case/);
  form.onkeydown({...event, key:"Escape"});
  assert.equal(toggle["aria-expanded"], "false");
});


checkRule("statistics-and-persistence", "track first-try accuracy and reveals as progress measures", async () => {
  const {game, open} = openQueue();
  game.jump("take");
  await game.submitAction("Enqueue", reject);
  await game.submitResult("Z", reject);
  await game.submitResult("B1", accept);
  game.restart();
  game.revealAction();
  await game.submitResult("B1, C1", accept);
  const stats = open().getStats();
  assert.equal(stats.actionFirst, 2);
  assert.equal(stats.actionReveals, 1);
  assert.equal(stats.actionCorrect, 0);
  assert.equal(stats.steps.take.resultFirst, 1);
  assert.equal(stats.steps.take.resultCorrect, 0);
  assert.equal(stats.steps.initialize.resultCorrect, 1);
  assert.equal(accuracy(stats), "25%");
  assert.deepEqual(Object.keys(stats).sort(), [
    "actionCorrect", "actionFirst", "actionReveals", "resultCorrect", "resultFirst", "resultReveals", "steps"
  ]);
  assert.deepEqual(Object.keys(open().getState()).sort(), [
    "completed", "completionPolicy", "cursor", "progress", "scenarioId", "stats", "stepIds", "version"
  ]);
  const showStats = runRecipe("Statistics and persistence", {
    accuracy,
    document: {createElement: () => ({})}
  }, "return showStats;");
  const summary = {}, lines = [];
  const rows = {replaceChildren() { lines.length = 0; }, append(row) { lines.push(row.textContent); }};
  showStats([["queue", {getStats: () => ({...stats, points: 10, streak: 5})}]], summary, rows);
  assert.equal(summary.textContent, "25% first-try accuracy · 1 reveals");
  assert.equal(lines.length, 2);
  assert.ok(lines.some(line => line.startsWith("queue · take · ")));
});

checkRule("keyboard-cell-navigation", "wrap horizontally while preserving caret, native Tab, and initial focus behavior", () => {
  const keyboard = readFileSync(new URL("../assets/table-keyboard.js", import.meta.url), "utf8");
  const bindTableGradeKey = Function(keyboard + "\nreturn bindTableGradeKey;")();
  const bind = runRecipe("Keyboard cell navigation", {bindTableGradeKey}, "return bindCellNavigation;");
  const listeners = {};
  const table = {addEventListener: (key, handle, capture) => { listeners[capture ? key + "Capture" : key] = handle; }};
  let focused;
  const rows = Array.from({length: 2}, () => Array.from({length: 3}, () => ({
    tagName: "INPUT", value: "", readOnly: true, selectionStart: 0, selectionEnd: 0,
    focus() { focused = this; listeners.focusin({target: this}); },
    setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  })));
  const unsupported = rows[1][1];
  Object.defineProperties(unsupported, {
    selectionStart: {configurable:true, get() { throw new TypeError("selection unsupported"); }},
    selectionEnd: {configurable:true, get() { throw new TypeError("selection unsupported"); }}
  });
  unsupported.setSelectionRange = () => { throw new TypeError("selection unsupported"); };
  const graded = [];
  function press(key, target = focused, options = {}) {
    let intercepted = false;
    let stopped = false;
    const event = {key, target, ...options, preventDefault() { intercepted = true; }, stopPropagation() { stopped = true; }};
    listeners.keydownCapture(event);
    if (!stopped) listeners.keydown(event);
    return intercepted;
  }
  const controls = bind(table, rows, cell => graded.push(cell));
  assert.deepEqual(rows.flat().map(cell => cell.tabIndex), [0, 0, 0, 0, 0, 0]);
  assert.equal(focused, undefined);
  focused = rows[0][0];
  assert.equal(controls.focusFirstCell(), rows[0][0]);
  assert.equal(focused.readOnly, false);
  assert.equal(press("Tab"), false);
  rows[0][1].focus();
  assert.equal(focused, rows[0][1]);
  assert.equal(focused.readOnly, false);
  focused.value = "7";
  focused.selectionStart = 0;
  focused.selectionEnd = 0;
  assert.equal(focused.value, "7");
  assert.equal(press("Tab"), false);
  assert.equal(press("ArrowRight"), false);
  assert.equal(focused, rows[0][1]);
  focused.selectionStart = focused.value.length;
  focused.selectionEnd = focused.value.length;
  assert.equal(press("ArrowRight"), true);
  assert.equal(focused, rows[0][2]);
  focused.value = "-3/4";
  focused.selectionStart = 2;
  focused.selectionEnd = 2;
  assert.equal(press("ArrowLeft"), false);
  assert.equal(focused, rows[0][2]);
  focused.selectionStart = 0;
  focused.selectionEnd = 0;
  assert.equal(press("ArrowLeft"), true);
  assert.equal(focused, rows[0][1]);
  assert.equal(focused.selectionStart, focused.value.length);
  assert.equal(focused.selectionEnd, focused.value.length);
  rows[0][2].focus();
  rows[0][2].selectionStart = rows[0][2].value.length;
  rows[0][2].selectionEnd = rows[0][2].value.length;
  assert.equal(press("ArrowRight"), true);
  assert.equal(focused, rows[1][0]);
  assert.equal(focused.selectionStart, 0);
  assert.equal(focused.selectionEnd, 0);
  assert.equal(press("ArrowLeft"), true);
  assert.equal(focused, rows[0][2]);
  assert.equal(focused.selectionStart, focused.value.length);
  assert.equal(focused.selectionEnd, focused.value.length);
  rows[1][0].focus();
  assert.equal(press("ArrowRight"), true);
  assert.equal(focused, unsupported);
  assert.equal(focused.readOnly, false);
  assert.equal(press("ArrowRight"), true);
  assert.equal(focused, rows[1][2]);
  assert.equal(press("ArrowDown"), false);
  assert.equal(focused, rows[1][2]);
  assert.equal(press("ArrowDown"), false);
  assert.equal(focused, rows[1][2]);
  assert.equal(press("ArrowLeft", focused, {shiftKey: true}), false);
  assert.equal(press("Enter"), true);
  assert.equal(press("Enter", focused, {repeat:true}), true);
  for (const option of ["shiftKey", "ctrlKey", "metaKey", "altKey", "isComposing"]) {
    assert.equal(press("Enter", focused, {[option]:true}), false);
  }
  assert.deepEqual(graded, [rows[1][2]]);
  assert.equal(press("Enter", {}), false);
  assert.equal(press("Tab"), false);
  assert.equal(press("Tab", rows[0][0], {shiftKey: true}), false);
  assert.equal(press("ArrowRight", {}), false);
});

checkRule("interactive-and-text-entry", "open the interactive board first and retain scenario order and independent progress", async () => {
  assertGradeControls("Sequences");
  const {createModeToggle, renderInteractive} = runRecipe("Interactive and text entry", {}, "return {createModeToggle, renderInteractive};");
  const cases = [{id:"first"}, {id:"second"}];
  const edits = [];
  const app = createModeToggle(cases, scenario => ({id:scenario.id, cursor:0}),
    scenario => ({id:scenario.id, cursor:0, applyBoardEdit(edit) { edits.push(edit); return true; }}));
  assert.deepEqual(app.scenarios.map(scenario => scenario.id), ["first","second"]);
  const board = app.choose(0);
  assert.equal(board.id, "first");
  assert.equal(app.edit({node:7,color:"black"}), true);
  assert.deepEqual(edits, [{node:7,color:"black"}]);
  board.cursor = 1;
  const text = app.toggle();
  assert.equal(text.id, "first");
  assert.equal(text.cursor, 0);
  text.cursor = 3;
  assert.equal(app.edit({node:7,color:"black"}), false);
  assert.equal(app.toggle().cursor, 1);
  assert.equal(app.toggle().cursor, 3);
  assert.equal(app.choose(1).id, "second");

  const controls = {
    given: {hidden:true}, instructions: {hidden:true},
    actionPrompt: {hidden:true, textContent:""}, actionForm: {hidden:true}, boardEdit: {hidden:false}
  };
  renderInteractive({phase:"action"}, controls);
  assert.equal(controls.given.hidden, false);
  assert.equal(controls.instructions.hidden, false);
  assert.equal(controls.actionPrompt.hidden, false);
  assert.equal(controls.actionPrompt.textContent, "What would you do next?");
  assert.equal(controls.actionForm.hidden, false);
  assert.equal(controls.boardEdit.hidden, true);
  renderInteractive({phase:"action", actionRevealed:true}, controls);
  assert.equal(controls.actionPrompt.hidden, true);
  assert.equal(controls.actionForm.hidden, true);
  assert.equal(controls.boardEdit.hidden, false);
  renderInteractive({phase:"action"}, controls, {easy:true});
  assert.equal(controls.actionPrompt.hidden, true);
  assert.equal(controls.actionForm.hidden, true);
  assert.equal(controls.boardEdit.hidden, false);

  const gatedStep = {...scenario.steps[0], id:"interactive-gated", requireAction:true};
  const gated = createSession({scenarioId:"interactive-gated", steps:[gatedStep]});
  const gatedControls = {
    given: {hidden:true}, instructions: {hidden:true},
    actionPrompt: {hidden:true, textContent:""}, actionForm: {hidden:true}, boardEdit: {hidden:false}
  };
  renderInteractive(gated.render(), gatedControls, {easy:true, requireAction:gatedStep.requireAction});
  await gated.submitAction("Wrong action", reject);
  renderInteractive(gated.render(), gatedControls, {easy:true, requireAction:gatedStep.requireAction});
  assert.equal(gated.render().phase, "action");
  assert.equal(gatedControls.actionPrompt.textContent, "What would you do next?");
  assert.equal(gatedControls.actionForm.hidden, false);
  assert.equal(gatedControls.boardEdit.hidden, true);
  await gated.submitAction(gatedStep.action, accept);
  renderInteractive(gated.render(), gatedControls, {easy:true, requireAction:gatedStep.requireAction});
  assert.equal(gated.render().phase, "result");
  assert.equal(gatedControls.actionForm.hidden, true);
  assert.equal(gatedControls.boardEdit.hidden, false);
});

test("a matching board earns credit without reproducing the reference edit sequence", () => {
  const check = runRecipe("Sequences", {}, "return checkBoardState;");
  const start = {parent:"red", uncle:"red", root:"black"};
  const intermediate = {parent:"black", uncle:"black", root:"red"};
  const repaired = {parent:"black", uncle:"black", root:"black"};
  const steps = [
    {before:start, after:intermediate, label:"Recolor parent, uncle, and grandparent"},
    {before:intermediate, after:repaired, label:"Restore the root's black color"},
    {before:"separate board", after:"separate result", label:"Solve the next exercise"}
  ];
  const same = (left,right) => JSON.stringify(left) === JSON.stringify(right);
  assert.deepEqual(check(steps,0,repaired,same),{
    credited:["Recolor parent, uncle, and grandparent","Restore the root's black color"],
    nextStep:2,exact:true
  });
  assert.deepEqual(check(steps,0,"separate result",same),{credited:[],nextStep:0,exact:false});
});

test("interactive grading preserves earlier credit supported by an incomplete board", () => {
  const check = runRecipe("Sequences", {}, "return checkBoardState;");
  const steps = [
    {before:"empty",after:"placed",label:"Place 10"},
    {before:"placed",after:"black",label:"Color 10 black"}
  ];
  const same = (a,b) => a === b;
  const includesProgress = (before,expected,submitted) => expected === "placed" && submitted === "red";
  assert.deepEqual(check(steps,0,"red",same,includesProgress),{
    credited:["Place 10"],nextStep:1,exact:false
  });
});

test("table grading checks partial and full submissions against the same correct state", () => {
  const submit = runRecipe("Multi-entry feedback", {}, "return submitTableGrade;");
  const gradeEntries = runRecipe("Multi-entry feedback", {}, "return gradeTableEntries;");
  const submission = [[[1, 0, 1]], [[2, "", 3]]];
  const expected = [[[0, 0, 1]], [[2, 5, 3]]];
  const table = {expected,
    get steps() { throw Error("A fill-in has a single expected state"); },
    get undo() { throw Error("A fill-in must not read sequence history"); },
    save() { this.saved = structuredClone(this.pending); }};
  const rendered = [];
  const render = (session, result) => rendered.push({pending:session.pending, result});
  const outcome = submit(table, submission, render);
  assert.deepEqual(outcome, {marks:[[["Recheck this entry","Correct","Correct"]],
    [["Correct","Recheck this entry","Correct"]]], complete:false});
  assert.equal(table.pending, submission);
  assert.deepEqual(table.saved, [[[1,0,1]], [[2,"",3]]]);
  assert.equal(rendered[0].pending, submission);
  assert.equal(table.expected, expected);
  submission[1][0][1] = 5;
  assert.equal(submit(table, submission, render).complete, false);
  submission[0][0][0] = 0;
  assert.equal(submit(table, submission, render).complete, true);
  assert.equal(gradeEntries(expected, expected).complete, true);
  assert.equal(gradeEntries([expected[0]], expected).complete, false);
});

checkRule("tree-and-graph-construction-games", "place vertices on a blank surface and join either endpoint first", async () => {
  const {graphPoint,nextGraphPoint,toggleConstructionEdge} = await import("../assets/graph-construction.mjs");
  assert.deepEqual(graphPoint(146,205,{left:100,top:120,width:200,height:100}),[23,85]);
  assert.deepEqual(graphPoint(98,240,{left:100,top:120,width:200,height:100}),[7,93]);
  assert.deepEqual(nextGraphPoint({}),[20,20]);
  assert.deepEqual(nextGraphPoint({A:[20,20]}),[40,20]);
  assert.deepEqual(toggleConstructionEdge([],"B","A"),{edges:[["B","A"]],added:true});
  assert.deepEqual(toggleConstructionEdge([["B","A"]],"A","B"),{edges:[],added:false});
});

checkRule("sequences", "a sequence drawn as a grid is still graded by board checkpoints", () => {
  const submit = runRecipe("Sequences", {}, "return submitBoardEdits;");
  const empty = [[null, null]], first = [[10, null]], last = [[10, 20]];
  const steps = [
    {before:empty, after:first, label:"Place 10"},
    {before:first, after:last, label:"Place 20"}
  ];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const checkpoint = {steps, index:0, credit() {}};
  const intermediate = submit(checkpoint, first, same, () => {});
  assert.equal(intermediate.exact, true);
  assert.deepEqual(intermediate.credited, ["Place 10"]);
  assert.equal(checkpoint.index, 1);
  const sequence = {steps, index:0, undo:[empty, first], credit() {}};
  let displayed;
  const outcome = submit(sequence, [[10, 99]], same, state => {
    displayed = state.pending ?? steps[state.index]?.before;
  });
  assert.equal(outcome.restored, true);
  assert.deepEqual(outcome.credited, ["Place 10"]);
  assert.equal(sequence.index, 1);
  assert.equal(sequence.pending, null);
  assert.deepEqual(displayed, first);
  assert.equal(submit(sequence, last, same, () => {}).exact, true);
});

checkRule("finish-button", "run Grade and reveal the next scenario only after the final state matches", async () => {
  const finish = runRecipe("Finish button", {}, "return finishGame;");
  let graded = 0, checked = 0, next = 0;
  const failed = await finish({
    async grade() { graded++; return {status:"graded", finalStateMatches:false}; },
    finalStateMatches() { checked++; return false; },
    showNextScenario() { next++; }
  });
  assert.deepEqual(failed, {status:"graded", finalStateMatches:false});
  assert.equal(graded, 1);
  assert.equal(checked, 1);
  assert.equal(next, 0);
  const passed = await finish({
    async grade() { graded++; return {status:"graded"}; },
    finalStateMatches() { checked++; return true; },
    showNextScenario() { next++; }
  });
  assert.deepEqual(passed, {status:"graded", finalStateMatches:true});
  assert.equal(graded, 2);
  assert.equal(checked, 2);
  assert.equal(next, 1);
  const stale = await finish({
    grade() { return undefined; },
    finalStateMatches() { checked++; return true; },
    showNextScenario() { next++; }
  });
  assert.equal(stale.finalStateMatches, false);
  for (const gradeResult of [{status:"stale"}, {status:"invalid"}, {status:"graded", correct:false}]) {
    const blocked = await finish({grade:() => gradeResult, finalStateMatches:() => true,
      showNextScenario:() => assert.fail("Finish accepted an unsuccessful grade")});
    assert.equal(blocked.finalStateMatches, false);
  }
  assert.equal(next, 1);
});

test("interactive errors restore the last valid board and save the credited prefix", () => {
  const submit = runRecipe("Sequences", {}, "return submitBoardEdits;");
  const steps = [
    {before:"empty",after:"placed",label:"Place 10"},
    {before:"placed",after:"black",label:"Color 10 black"},
    {before:"black",after:"inserted",label:"Insert another key"}
  ];
  const same = (a,b) => a === b;
  const renders = [];
  const render = (state, result) => renders.push({shown:state.pending ?? steps[state.index]?.before, ...result});
  function start(history) {
    return {steps, index:0, pending:"wrong", undo:history, credited:[],
      credit(labels) { this.credited.push(...labels); },
      save() { this.saved = {pending:this.pending, index:this.index}; }};
  }
  const missed = start(["empty"]);
  assert.equal(submit(missed,"wrong",same,render).restored, true);
  assert.deepEqual(missed.saved, {pending:null,index:0});
  assert.equal(renders.at(-1).shown,"empty");
  assert.deepEqual(missed.undo, []);

  const mixed = start(["empty","placed"]);
  assert.deepEqual(submit(mixed,"red",same,render).credited, ["Place 10"]);
  assert.deepEqual(mixed.saved, {pending:null,index:1});
  assert.equal(renders.at(-1).shown,"placed");
  assert.deepEqual(mixed.undo, []);

  const corrupted = start(["empty","placed","black"]);
  assert.deepEqual(submit(corrupted,"red",same,render).credited, ["Place 10","Color 10 black"]);
  assert.deepEqual(corrupted.saved, {pending:null,index:2});
  assert.equal(renders.at(-1).shown,"black");

  const incomplete = start(["empty","one correct edit"]);
  incomplete.isValidPartial = (_step, board) => board === "one correct edit";
  assert.equal(submit(incomplete,"wrong",same,render).restored, true);
  assert.equal(renders.at(-1).shown,"one correct edit");
  assert.deepEqual(incomplete.undo, ["empty"]);
  assert.equal(submit(incomplete,"one correct edit",same,render).restored, false);
});

test("successful interactive feedback names the accepted actions and agrees in number", () => {
  const submit = runRecipe("Sequences", {}, "return submitBoardEdits;");
  const steps = [{before:"empty",after:"placed",label:"Place 10"}];
  const describe = (actions, lastGradeEdits) => {
    const edits = actions.map((label,index) => ({key:index,label}));
    const session = {steps,index:0,lastGradeEdits,describeAcceptedEdits:() => edits,credit() {}};
    return submit(session,"placed",(a,b) => a === b,() => {}).feedback;
  };
  assert.deepEqual(describe(["placing 10 at the root"]),
    {tone:"good",text:"Placing 10 at the root is correct."});
  assert.deepEqual(describe(["placing 10 at the root","coloring 10 black"]),
    {tone:"good",text:"Placing 10 at the root, coloring 10 black are correct."});
  assert.deepEqual(describe(["placing 10 at the root","coloring 10 black"],[0]),
    {tone:"good",text:"Coloring 10 black is correct."});
});

test("interactive feedback names actual edits, uses the outcome color, and restores before the first error", () => {
  const restoreWithFeedback = runRecipe("Sequences", {}, "return restoreWithEditFeedback;");
  const edits = [
    {key:"place", label:"placing 10 at the root"},
    {key:"red", label:"coloring 10 red"},
    {key:"black", label:"coloring 10 black"},
    {key:"mark", label:"marking the black square at 10"}
  ];
  const apply = (board, edit) => board === "empty" && edit.key === "place" ? "placed" :
    board === "placed" && edit.key === "black" ? "black" : null;
  const events = [];
  const rollback = (initial, attempt) =>
    restoreWithFeedback(initial, attempt, apply, state => events.push(state), feedback => events.push(feedback));

  rollback("empty", edits);
  assert.deepEqual(events.splice(0), ["placed", {tone:"partial", text:
    "Correct was placing 10 at the root. However, coloring 10 red, marking the black square at 10 are not correct. Game state reset to before the first incorrect action."}]);
  rollback("placed", [edits[1]]);
  assert.deepEqual(events.splice(0), ["placed", {tone:"bad", text:
    "Coloring 10 red is incorrect. Game state reset to before the incorrect action."}]);
  rollback("placed", [{key:"rotate",label:"rotating right at 13"},{key:"red",label:"coloring 13 red"}]);
  assert.deepEqual(events.splice(0), ["placed", {tone:"bad", text:
    "Rotating right at 13 is incorrect. Game state reset to before the incorrect action."}]);
  rollback("empty", [edits[0]]);
  assert.deepEqual(events.splice(0), ["placed", {tone:"partial", text:
    "Correct was placing 10 at the root. Finish the remaining edits."}]);
  const checked = {lastGradeEdits:["place"]};
  restoreWithFeedback("empty", edits, apply, state => events.push(state), feedback => events.push(feedback), checked);
  assert.deepEqual(events.splice(0), ["placed", {tone:"bad", text:
    "Coloring 10 red is incorrect. Game state reset to before the incorrect action."}]);
  assert.deepEqual(checked.lastGradeEdits, ["place"]);
});

test("sequence answer follows the current step index", () => {
  const show = runRecipe("Sequences", {}, "return currentSequenceAnswer;");
  const expected = ["Place 10", "Color 10 black", "Place 20"];
  assert.equal(show(expected, 0, move => move), "Correct move: Place 10");
  assert.equal(show(expected, 1, move => move), "Correct move: Color 10 black");
  assert.equal(show(expected, 3, move => move), "");
});

test("interactive controls report the action they revealed, skipped, reopened, or reversed", () => {
  const {run, wireUndo} = runRecipe("Sequences", {}, "return {run:runBoardControl, wireUndo:wireSequenceUndo};");
  assert.match(doc.split(/^## /m).find(part => part.startsWith("Sequences\n")), /<button[^>]*id="undoMove"[^>]*>Undo<\/button>/);
  const button = {};
  const edits = ["placing 10", "coloring 10 red"];
  const messages = [];
  wireUndo(button, () => edits.pop(), message => messages.push(message));
  button.onclick();
  assert.deepEqual(edits, ["placing 10"]);
  assert.deepEqual(messages, ["Move undone: coloring 10 red"]);
  button.onclick();
  button.onclick();
  assert.deepEqual(edits, []);
  assert.deepEqual(messages, ["Move undone: coloring 10 red", "Move undone: placing 10"]);
  const events = [];
  const expected = [
    ["reveal", "Color 10 black", "Correct move: Color 10 black"],
    ["skip", "Place 20", "Skipped move: Place 20"],
    ["prev", "Place 10", "Move undone: Place 10"],
    ["undo", "coloring 10 red", "Move undone: coloring 10 red"]
  ];
  for (const [control, action, message] of expected) {
    run(control, () => { events.push(control); return action; }, feedback => events.push(feedback));
    assert.deepEqual(events.splice(0), [control, message]);
  }
  run("undo", () => null, feedback => events.push(feedback));
  assert.deepEqual(events, []);
});

test("one correct interactive board opens the next move during the check", () => {
  const submit = runRecipe("Sequences", {}, "return submitBoardEdits;");
  const steps = [
    {before:"empty",after:"placed",label:"Place 10"},
    {before:"placed",after:"black",label:"Color 10 black"}
  ];
  const events = [];
  const session = {steps,index:0,credit: labels => events.push(["credit",labels])};
  const render = (active,outcome) => events.push(["render",active.index,outcome.credited]);
  submit(session,"wrong",(a,b)=>a===b,render);
  submit(session,"placed",(a,b)=>a===b,render);
  assert.deepEqual(events,[["render",0,[]],["credit",["Place 10"]],["render",1,["Place 10"]]]);
});

checkRule("review-against-the-sources", "compare the ordered trace against independently worked answers", () => {
  const compare = runRecipe("Review against the sources", {assert}, "return compareTrace;");
  const worked = [
    {decision: "initial-queue", answer: "B1, C1", source: requirements[0].source},
    {decision: "dequeue", answer: "B1", source: requirements[1].source}
  ];
  compare(worked, scenario);
  assert.throws(() => compare(worked, {...scenario, steps: [...scenario.steps].reverse()}), /initial queue/);
  const steps = [scenario.steps[0], {...scenario.steps[1], answer: "C1"}];
  assert.throws(() => compare(worked, {...scenario, steps}), /FIFO loop/);
});

checkRule("review-every-action-screen", "clean starts and jumps hide hints until requested", () => {
  const {game} = openQueue();
  for (const step of scenario.steps) {
    const view = game.jump(step.id);
    assert.equal(view.actionPrompt, "What would you do next?");
    assert.match(view.given, /Directed edges/);
    for (const field of ["hint", "resultAnswer", "resultPrompt", "actionAnswer"]) assert.equal(view[field], undefined);
    assert.ok(game.toggleHint().hint);
    assert.equal(game.render().phase, "action");
    assert.equal(game.render().resultPrompt, undefined);
  }
});

checkRule("correct-answer-rationale", "open stored explanations or personalized AI rationales without changing correctness", async () => {
  const wire = runRecipe("Correct answer rationale", {}, "return wireCorrectRationale;");
  const makeButton = () => ({attrs:{}, setAttribute(name, value) { this.attrs[name] = value; }});
  const storedButton = makeButton(), storedPanel = {hidden:true, textContent:""};
  const storedExplainButton = {...makeButton(), hidden:true, disabled:false};
  const storedExplainPanel = {hidden:true, textContent:""};
  const gradeState = {verdict:"correct", progress:3};
  let storedRequest;
  wire({button:storedButton, explainButton:storedExplainButton, panel:storedPanel, explainPanel:storedExplainPanel,
    correct:true, structured:true, stored:"The selected state emits C.", question:"Which state emits C?", acceptedAnswer:"C+",
    answer:"C+", criterion:"emits C", askAI: async payload => {
      storedRequest = payload;
      return "The accepted C+ state emits C because its emission rule assigns C to that state. This confirms the stored rationale in the context of the question.";
    }});
  assert.equal(storedButton.hidden, false);
  assert.equal(storedPanel.hidden, true);
  assert.equal(storedExplainButton.hidden, true);
  assert.equal(storedButton.attrs["aria-expanded"], "false");
  storedButton.onclick();
  assert.equal(storedPanel.textContent, "The selected state emits C.");
  assert.equal(storedButton.attrs["aria-expanded"], "true");
  assert.equal(storedExplainButton.hidden, false);
  assert.equal(storedRequest, undefined);
  storedExplainButton.onclick();
  assert.equal(storedExplainPanel.textContent, "Generating AI explanation...");
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(storedExplainPanel.textContent, /accepted C\+ state/);
  assert.deepEqual(storedRequest, {
    question:"Which state emits C?",
    acceptedAnswer:"C+",
    storedRationale:"The selected state emits C.",
    targetLength:{min:54, max:81, unit:"characters"}
  });
  assert.deepEqual(gradeState, {verdict:"correct", progress:3});
  storedButton.onclick();
  assert.equal(storedPanel.hidden, true);
  assert.equal(storedExplainButton.hidden, true);
  assert.equal(storedButton.attrs["aria-expanded"], "false");

  const proseButton = makeButton(), prosePanel = {hidden:true, textContent:""};
  let request;
  wire({button:proseButton, panel:prosePanel, correct:true, structured:false, answer:"The cDNA blocks are exons.", criterion:"distinguishes exon blocks from introns", askAI: async payload => {
    request = payload;
    return "Your answer correctly identifies each aligned block as an exon-sized transcript segment.";
  }});
  proseButton.onclick();
  assert.equal(prosePanel.textContent, "Generating rationale...");
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.match(prosePanel.textContent, /correctly identifies/);
  assert.deepEqual(request, {answer:"The cDNA blocks are exons.", criterion:"distinguishes exon blocks from introns", maxSentences:4});

  let resolveFirst;
  const staleButton = makeButton(), stalePanel = {hidden:true, textContent:""};
  const first = new Promise(resolve => { resolveFirst = resolve; });
  wire({button:staleButton, panel:stalePanel, correct:true, structured:false, answer:"old", criterion:"old", askAI: () => first});
  staleButton.onclick();
  assert.equal(stalePanel.textContent, "Generating rationale...");
  wire({button:staleButton, panel:stalePanel, correct:true, structured:true, stored:"New stored rationale."});
  staleButton.onclick();
  assert.equal(stalePanel.textContent, "New stored rationale.");
  resolveFirst("Old response must not overwrite the new rationale.");
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(stalePanel.textContent, "New stored rationale.");

  let attempts = 0;
  const retryButton = makeButton(), retryPanel = {hidden:true, textContent:""};
  wire({button:retryButton, panel:retryPanel, correct:true, structured:false, answer:"retry", criterion:"retry", askAI: () => {
    attempts += 1;
    if (attempts === 1) throw new Error("temporary failure");
    return "The second request succeeded.";
  }});
  retryButton.onclick();
  assert.equal(retryPanel.textContent, "Rationale unavailable.");
  retryButton.onclick();
  retryButton.onclick();
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(attempts, 2);
  assert.equal(retryPanel.textContent, "The second request succeeded.");
});

checkRule("selective-prose-emphasis", "marks only bounded semantic spans and reports their word ratio", () => {
  const fakeDocument = {
    querySelector: () => ({replaceChildren() {}}),
    createTextNode: text => ({type: "text", text}),
    createElement: tag => ({type: "element", tag, textContent: ""})
  };
  const element = {replaceChildren(...nodes) { this.nodes = nodes; }};
  const sample = "The transition model preserves the reading frame across each splice and guides later exon selection during gene prediction while the graph keeps every coding segment in a consistent order.";
  const marks = [["model", "noun"], ["preserves", "verb"], ["later", "adjective"]].map(([word, kind]) => ({start: sample.indexOf(word), end: sample.indexOf(word) + word.length, kind}));
  const {markedWordRatio} = runRecipe("Selective prose emphasis", {document:fakeDocument}, "return {markedWordRatio};");
  assert.ok(Math.abs(markedWordRatio(sample, marks) - 0.1) <= 0.03);
  const render = runRecipe("Selective prose emphasis", {document:fakeDocument}, "return renderSelectiveEmphasis;");
  for (const [source, expected] of [
    ["The exon starts in this frame.", []],
    ["The exon starts in this reading frame.", ["exon"]],
    ["The exon starts in this frame. The exon starts in this reading frame. Read the exon.", ["exon"]],
    ["Check the 0.25 exon score here.", []],
    ["The single-exon model fits this frame", []]
  ]) {
    const supplied = Array.from(source.matchAll(/exon/g), match => ({start:match.index, end:match.index + 4, kind:"noun"}));
    render(element, source, supplied);
    assert.deepEqual(element.nodes.filter(node => node.type === "element").map(node => node.textContent), expected, source);
    assert.equal(element.nodes.map(node => node.text ?? node.textContent).join(""), source);
  }
  const result = runRecipe("Selective prose emphasis", {document:fakeDocument, element}, "const text = \"The transition model preserves the reading frame across each splice and guides later exon selection during gene prediction.\"; const marks = [[\"model\", \"noun\"], [\"preserves\", \"verb\"], [\"later\", \"adjective\"]].map(([word, kind]) => ({start:text.indexOf(word), end:text.indexOf(word) + word.length, kind})); renderSelectiveEmphasis(element, text, marks); return element.nodes;");
  assert.deepEqual(result.filter(node => node.type === "element").map(node => node.tag), ["strong", "em", "u"]);
  assert.equal(result.some(node => node.html), false, "the renderer must create text nodes, not inject HTML");
  const unsafe = runRecipe("Selective prose emphasis", {document:fakeDocument, element}, "renderSelectiveEmphasis(element, \"noun\", [{start:0, end:4, kind:\"toString\"}]); return element.nodes;");
  assert.equal(unsafe.some(node => node.type === "element"), false, "prototype property names are not emphasis kinds");
});

checkRule("maintain-snippet-coverage", "a changed rule with a stale snippet fails validation", () => {
  const {beginFeatureFromSnippet, planSnippetReuse, recordFeatureEvidence} = runRecipe("Maintain snippet coverage", {}, "return {beginFeatureFromSnippet, planSnippetReuse, recordFeatureEvidence};");
  const read = [];
  const plan = planSnippetReuse(anchor => { read.push(anchor); return "source " + anchor; }, [
    {feature:"Matrices", anchor:"symmetric-matrix-grading"}, {feature:"Notes", anchor:"notes-notepad"}
  ]);
  assert.deepEqual(read, ["symmetric-matrix-grading", "notes-notepad"]);
  assert.equal(plan[0].snippet, "references/recipes.md#symmetric-matrix-grading");
  assert.equal(plan[1].source, "source notes-notepad");
  assert.equal(beginFeatureFromSnippet(anchor => anchor === "sequences" ? "const board = createBoard();" : "", "sequences"), "const board = createBoard();");
  assert.deepEqual(recordFeatureEvidence(anchor => anchor === "sequences" ? "const board = createBoard();" : "", "Sequences", "sequences", "check-behavior: sequences"), {
    feature:"Sequences", snippet:"references/recipes.md#sequences", check:"check-behavior: sequences"
  });
  assert.throws(() => beginFeatureFromSnippet(() => "", "keyboard-cell-navigation"), /linked snippet is empty/);
  assert.throws(() => recordFeatureEvidence(() => "const grid = createGrid();", "Keyboard cell navigation", "keyboard-cell-navigation", ""), /verification check is required/);
  const showSnippet = fileURLToPath(new URL("show-snippet.mjs", import.meta.url));
  const show = anchor => spawnSync(process.execPath, [showSnippet, anchor], {encoding: "utf8"});
  for (const [anchor, heading] of [["sequences", "Sequences"], ["action-and-result", "Action and result"], ["keyboard-cell-navigation", "Keyboard cell navigation"]]) {
    const extracted = show(anchor);
    assert.equal(extracted.status, 0, extracted.stderr);
    assert.ok(extracted.stdout.startsWith("## " + heading + "\n"));
    assert.match(extracted.stdout, /~~~js[\s\S]+~~~/);
  }
  const matrix = show("symmetric-matrix-grading");
  assert.equal(matrix.status, 0, matrix.stderr);
  assert.match(matrix.stdout, /gradeSymmetricMatrix/);
  const missing = show("not-a-real-recipe");
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /No recipe section found/);
  const skillText = readFileSync(new URL("../SKILL.md", import.meta.url), "utf8");
  const ruleIds = [...skillText.matchAll(/^\[Snippet\]\(references\/recipes\.md#([\w-]+)\)\r?$/gm)].map(match => match[1]);
  assert.deepEqual([...testedRules].sort(), ruleIds.sort(), "Each rule needs a behavior test");
  const root = mkdtempSync(join(tmpdir(), "games-snippet-check-"));
  const scripts = join(root, "scripts"), references = join(root, "references");
  mkdirSync(scripts); mkdirSync(references);
  const checker = join(scripts, "check-snippets.mjs");
  const skill = join(root, "SKILL.md"), recipes = join(references, "recipes.md");
  const index = join(references, "snippet-index.json");
  const run = (...args) => spawnSync(process.execPath, [checker, ...args], {encoding: "utf8"});
  try {
    copyFileSync(new URL("check-snippets.mjs", import.meta.url), checker);
    const link = "\n[Snippet](references/recipes.md#choose)\n";
    writeFileSync(skill, "# Games\n\nChoose the first item." + link);
    writeFileSync(recipes, "# Recipes\n\n## Choose\n\n~~~js\nqueue.shift();\n~~~\n");
    const recorded = run("--record");
    assert.equal(recorded.status, 0, recorded.stderr);
    writeFileSync(skill, "# Games\n\nChoose the last item." + link);
    const stale = run("--record");
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /Update the matching code snippet/);
  } finally {
    for (const file of [checker, skill, recipes, index]) {
      try { unlinkSync(file); } catch (error) { if (error.code !== "ENOENT") throw error; }
    }
    for (const folder of [scripts, references, root]) rmdirSync(folder);
  }
});
