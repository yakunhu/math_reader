# Games recipes

Copy the pieces a game needs from [game-session.mjs](../assets/game-session.mjs), [game-tools.mjs](../assets/game-tools.mjs), and the [queue example](../assets/queue-example.mjs). The modules use standard JavaScript. The browser examples below assume those files are next to the game's script. Each heading corresponds to one requirement in [the skill](../SKILL.md).

## Editable source links

Keep the control in the bottom-left of the Arcade footer and update its mapped source file when the active game or scenario changes. Map each game to its actual editable source file in the local helper, rather than putting the path in page markup. Use a local helper endpoint or equivalent local command bridge that starts VS Code with the mapped file. Do not rely on a raw `vscode://` anchor as the only opener. Hide the control outside the local Arcade. If the helper is unavailable or returns an error, keep the page usable and show a short status message explaining that local VS Code opening is unavailable.

~~~html
<button id="editorLink" type="button" hidden>Edit source</button>
<span id="editorStatus" role="status" hidden></span>
~~~

~~~js
function renderEditorLink(button, status, method, openSource) {
  const available = typeof openSource === "function" && typeof method === "string" && method !== "";
  button.hidden = !available;
  status.hidden = true;
  if (!available) return;
  button.title = "Open the active source in Visual Studio Code";
  button.onclick = async () => {
    button.disabled = true;
    status.hidden = true;
    try {
      const result = await openSource(method);
      if (!result || result.opened !== true) throw new Error("local editor helper unavailable");
    } catch (error) {
      status.textContent = "Visual Studio Code could not be opened from this local Arcade.";
      status.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}

async function openSourceInLocalEditor(method) {
  const response = await fetch("/api/open-source", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({method})
  });
  if (!response.ok) throw new Error("editor helper request failed");
  return await response.json();
}
~~~

## Source locations

Look for the relevant class dates in the course checkout, then open the corresponding course notes. These are authoring-time examples.
Use a browser-accessible preview backed by the repository file. For Drive-only references, use the existing Drive file URL. Set the title’s link to open in a new Codex browser tab.
Use [documentation-links.js](../assets/documentation-links.js) in the browser or Node, and [slide-reference-server.cjs](../assets/slide-reference-server.cjs) for a loopback-only preview route. Maintain one per-course deck allowlist so cited titles can jump to exact slides or sections and the preview can download the original repository PowerPoint.

~~~powershell
rg --files transcripts -g '*.txt' -g '*.vtt'
rg -n -i 'zero in.degree|initial queue' transcripts -g '*.txt'
~~~

~~~js
// In Codex's tools runtime. Use the course and week from the user's request.
const hits = await tools.mcp__codex_apps__google_drive_search({
  special_filter_query_str: "trashed = false and mimeType = 'application/vnd.google-apps.document' and name contains 'CS 5343' and name contains 'Week of 11/3'"
});
const notes = hits.structuredContent.results;
if (notes.length === 1) {
  const doc = await tools.mcp__codex_apps__google_drive_get_document_text({document_id:notes[0].id});
  text(doc.structuredContent.paragraphs.map(p => p.text).join("\n"));
}

const linkApi = typeof require === "function"
  ? require("../assets/documentation-links.js")
  : typeof window !== "undefined" ? window.ArcadeDocumentationLinks : null;
if (linkApi) {
  const decks = [{id:"lecture-16", filename:"Lecture 16 - Gene prediction.pptx",
    labels:["Lecture 16 - Gene prediction", "Lecture 16"], slides:[18, 19, 20, 21]}];
  const references = linkApi.createDocumentationLinks(decks, {referencePrefix:"/references/"});
  const cited = references.findSlideReferences("Lecture 16 - Gene prediction, slides 18–21");
  if (typeof document !== "undefined") references.renderSourceCitation(
    document.querySelector("#source"), "Lecture 16 - Gene prediction, slides 18–21", {local:true});
}
// A paper-based scenario keeps its supporting sources in the same catalog as its course sources.
const scenarioSources = [{id:"paper-methods", title:"Paper methods", url:"https://example.test/paper",
  section:"Machine learning", findText:"MLPs were developed", basis:"paper"}];
~~~

## Documented steps

Record each decision the learner must make, including intermediate checks and changes to the drawing. Cite the actual slide, section, or transcript timestamp in the inventory. If different courses or conflicting procedures remain plausible, ask before choosing. Check all procedures practiced in a scenario, including comparison branches. Classify each as standard, explicitly taught, or unsupported. A new input can use a supported procedure.

~~~js
const decisions = [
  {id:"initial-queue", source:"Topological order, initial queue", expectedMove:"identify zero-in-degree vertices"},
  {id:"dequeue", source:"Topological order, FIFO loop", expectedMove:"remove the front vertex"}
];
// askUser is the authoring host's question adapter. It resolves with the user's selection.
async function chooseMaterials(candidates, courseSelectionIsClear, askUser) {
  if (courseSelectionIsClear) return candidates;
  return await askUser("Which course materials should this game follow?", candidates);
}
function keepCourseScenarios(scenarios) {
  return scenarios.filter(({procedures}) => procedures.length > 0 &&
    procedures.every(({basis}) => basis === "standard" || basis === "lecture"));
}
function validateNotation(scenarios) {
  const names = new Map();
  for (const scenario of scenarios) {
    for (const {role, name} of scenario.notation ?? []) {
      const previous = names.get(role);
      if (previous && previous !== name) {
        throw new Error(`Use ${previous} for ${role}, not ${name}.`);
      }
      names.set(role, name);
    }
  }
  return scenarios;
}

const approved = keepCourseScenarios([
  {name:"Boolean closure", procedures:[{basis:"lecture", source:"Boolean Floyd–Warshall, intermediate vertex loop"}]},
  {name:"Single pass over pairs", procedures:[{basis:"To Do-only variation", source:"To Do problem 2(b)"}]}
]);
~~~

## Documented prompt display

For a documentation-based game, store the exact source instruction for each step as `sourceInstruction`, separate from any authored `hint`. Render only the current step's instruction in the main view, outside **Hint**. Place the instructions above the answer controls. When a step has no answer input, place the instructions directly before **Grade**.

~~~js
function paintSourceInstruction(view, element) {
  const instruction = view.sourceInstruction ?? "";
  element.hidden = !instruction;
  element.textContent = instruction;
}

// Call this during each step render. Pass the visible answer group when the
// step has an input, including tables or other controls used to enter an answer.
function drawSourceInstruction(view, element, {answerFields, gradeButton}) {
  const anchor = answerFields && !answerFields.hidden ? answerFields : gradeButton;
  anchor.before(element);
  paintSourceInstruction(view, element);
}
~~~

## Selective prose emphasis

Mark only selected words in every full-sentence game text block. Use `<strong>` for key nouns, `<em>` for key verbs, and `<u>` for key adjectives. Keep the combined marked word count close to 10% of the block. Leave any sentence or text block of six words or fewer unmarked, including within a longer paragraph. Store AI text separately from its bounded word-span marks, and render the marks as DOM nodes so learner text and model output cannot inject HTML.

~~~js
const emphasisTag = {noun: "strong", verb: "em", adjective: "u"};

function eligibleEmphasisSentences(source) {
  const ranges = [];
  for (const {index, segment} of new Intl.Segmenter("en", {granularity:"sentence"}).segment(source)) {
    const words = segment.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+|[.,]\p{N}+)*/gu) ?? [];
    if (words.length > 6) ranges.push({start: index, end: index + segment.length});
  }
  return ranges;
}

function renderSelectiveEmphasis(element, text, marks = []) {
  const source = String(text ?? "");
  const eligible = eligibleEmphasisSentences(source);
  const accepted = marks
    .filter(mark => Number.isInteger(mark.start) && Number.isInteger(mark.end) &&
      mark.start >= 0 && mark.end > mark.start && mark.end <= source.length && Object.hasOwn(emphasisTag, mark.kind) &&
      eligible.some(range => mark.start >= range.start && mark.end <= range.end))
    .sort((a, b) => a.start - b.start || a.end - b.end);
  const nodes = [];
  let cursor = 0;
  for (const mark of accepted) {
    if (mark.start < cursor) continue;
    if (mark.start > cursor) nodes.push(document.createTextNode(source.slice(cursor, mark.start)));
    const tag = document.createElement(emphasisTag[mark.kind]);
    tag.textContent = source.slice(mark.start, mark.end);
    nodes.push(tag);
    cursor = mark.end;
  }
  if (cursor < source.length) nodes.push(document.createTextNode(source.slice(cursor)));
  element.replaceChildren(...nodes);
}

function markedWordRatio(text, marks) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean).length;
  const marked = (marks ?? []).reduce((total, mark) =>
    total + String(text ?? "").slice(mark.start, mark.end).trim().split(/\s+/).filter(Boolean).length, 0);
  return words ? marked / words : 0;
}

// Test a normal paragraph with three marked words in 29 words, about 10%.
const sample = "The transition model preserves the reading frame across each splice and guides later exon selection during gene prediction while the graph keeps every coding segment in a consistent order.";
const sampleMarks = [["model", "noun"], ["preserves", "verb"], ["later", "adjective"]].map(([word, kind]) => ({start: sample.indexOf(word), end: sample.indexOf(word) + word.length, kind}));
renderSelectiveEmphasis(document.querySelector("#feedback"), sample, sampleMarks);
if (Math.abs(markedWordRatio(sample, sampleMarks) - 0.1) > 0.03) throw new Error("emphasis is not close to 10%");
~~~

## Math Analyzer

[LaTeX rendering, selection and tutor context](../assets/math-analyzer.mjs)

Copy the module into the Arcade. Render each formula with `renderMath`, then call `bindAnalyzer` on the left pane. Pass the selected range to the inspector and send `tutorContext` with the source, current inputs and selection for every tutor action. Use the scenario's own evaluator. Extend the supported TeX commands for other notation as needed. Bind the dictionary icon with `bindDefinitionPicker({button,areas,lookup,reset})`. Pass the highlighted phrase and its surrounding explanation alongside the math and source. Render a reply only while the supplied `active()` callback is true.

Include the Ask AI reply, `{root: board, selector: 'p'}` and saved Chat paragraphs in `bindDefinitionPicker`’s `areas`. While active, give those paragraphs `touch-action: none` and pause click-to-edit on picked text.

Use `renderEquation(body, {id, name, explanation, latex, links})` for each equation. It returns the heading row for cross-links.

Pass `terms: {history: 'h_t'}` alongside `explanation: 'Bayes’ rule turns that history into a distribution.'` to link only “history” to hₜ. Use `[equationId, latex]` to point to another equation. For a worked example, call `linkMathTerms(paragraph, {'starting chance': 'prior'}, {concrete: true})` with the matching role key. List phrases in reading order before applying emphasis. Style `.math-term` and `.math-term[aria-pressed=true]`. Use `selection.phrase` to explain the linked term locally.

Pass `onClear` to `bindAnalyzer` to reset the inspector and invalidate pending explanations. It clears highlights when the learner clicks away. Mark other tools that need the selection with `data-keep-selection`. Store a cleared selection as `null` and call `clear()` to restore that state.

Use `links` only for navigation. Each `data-equation-anchor` marks the start of a linked expression. Keep the equation heading free of color legends.

Call `showMathMode(concrete, symbolic, worked, inputs)` with the entire symbolic section, including its heading.

Use `concreteFormula` to pair each token with a stable `key`, abstract `latex`, `definition` and source `targets` from `abstractSpan`. Pass `roles` to `renderMath`, use the selected formula ID and indices for the inspector and tutor, and call `restore(selection)` after slider updates.

Reuse one role object per term. Pass the controls panel as `inputs` to `bindAnalyzer`, set `data-role-key` on each linked input or value button, and style `[data-highlighted]` like selected symbols.

Pass all applicable labels to `renderMathType(description, types, kinds)` for selections and their parts. Both arguments accept a string or list. Use `Distribution` for the whole distribution and `probability` for the chance of one outcome.

## Sandbox mode

Use Sandbox mode to make a small, editable model of a complete procedure. Keep the whole chain visible as numbered blocks from its first step to its final prediction. The worked example below uses three neutral objects (A, B, and C) plus a final output block (D); its toy positions and scores are explicit data derived into matching count rows, and it is an authored illustration, not a paper claim. For each toy example, display paper and toy sizes in the same units, including `scores per position`, use `"unreported"` when the paper does not give a count, and replace the fixture counts only when exact source evidence is available. For a paper-based scenario, pass each step's paper source with its exact section and Ctrl+F excerpt to the existing `step-excerpts.js` and annotation helpers; keep authored sandbox additions labeled `basis:"authored-illustration"`. Render longer explanatory text with `renderSelectiveEmphasis` and the final score meaning with `renderInterpretation`.

~~~js
const sandboxOrder = ["A", "B", "C", "D"];
const sandboxStages = [
  {number:1, id:"A", label:"Input control", source:{basis:"authored-illustration", summary:"Toy control; no paper source is claimed."}},
  {number:2, id:"B", label:"Derived value", source:{basis:"authored-illustration", summary:"Toy rule; no paper source is claimed."}},
  {number:3, id:"C", label:"Combined value", source:{basis:"authored-illustration", summary:"Toy rule; no paper source is claimed."}},
  {number:4, id:"D", label:"Final prediction", source:{basis:"authored-illustration", summary:"Toy output; use the paper's definition when a paper is supplied."}}
];
const defaultToyExample = {
  positions:["A", "B", "C"],
  scores:[{position:"A", value:2}, {position:"B", value:3}, {position:"C", value:6}]
};

function matchingSizeRows({paper = {}, toy = defaultToyExample} = {}) {
  const shown = value => value === undefined || value === null ? "unreported" : value;
  const positionCount = toy.positions.length;
  const scoreCount = toy.scores.length;
  return [
    {unit:"positions", paper:shown(paper.positions), toy:positionCount},
    {unit:"scores", paper:shown(paper.scores), toy:scoreCount},
    {unit:"scores per position", paper:shown(paper.scoresPerPosition), toy:scoreCount / positionCount}
  ];
}

function computeSandboxValues(overrides = {}) {
  const value = key => Number.isFinite(overrides[key]) ? overrides[key] : undefined;
  const values = {A:value("A") ?? 2};
  values.B = value("B") ?? values.A + 1;
  values.C = value("C") ?? values.B * 2;
  values.D = value("D") ?? values.C - 1;
  return values;
}

function createSandbox({controlStep = "A", value = 2, from = controlStep, to = "D",
  paperSize, toyExample = defaultToyExample, sourceCatalog = [], paperInterpretation} = {}) {
  const controlIndex = sandboxOrder.indexOf(controlStep);
  const fromIndex = sandboxOrder.indexOf(from), toIndex = sandboxOrder.indexOf(to);
  if (controlIndex < 0 || fromIndex < 0 || toIndex < fromIndex || !Number.isFinite(value)) {
    throw new Error("Sandbox controls must name an ordered step and a finite value.");
  }
  const reference = computeSandboxValues();
  const current = computeSandboxValues({[controlStep]:value});
  const blocks = sandboxStages.map((stage, index) => {
    const stageSource = sourceCatalog.find(source => source.id === stage.id) ??
      {...stage.source, id:`sandbox-${stage.id}`};
    return {...stage, visible:true, value:current[stage.id], reference:reference[stage.id],
      changed:current[stage.id] !== reference[stage.id],
      effect:current[stage.id] - reference[stage.id], controlInPlay:index === controlIndex,
      inRequestedRange:index >= fromIndex && index <= toIndex, source:stageSource};
  });
  return {
    blocks,
    sizes:{units:"matching units", rows:matchingSizeRows({paper:paperSize, toy:toyExample})},
    prompt:`Change the value at step ${controlStep} and propagate it from ${from} to ${to}.`,
    finalPrediction:current.D,
    interpretation:paperInterpretation ?? "No paper interpretation is claimed for this authored toy output."
  };
}
~~~

## Compact dashboard

Keep the stage summaries in one row. Use a control group picker on smaller screens when all controls would otherwise push the affected metrics out of view. Give the active controls and all metric summaries room together. Test the view at desktop and phone sizes. This toy has two tweakable inputs and one derived metric.

~~~html
<div id="budget">
  <label>Servings <input name="servings" type="number" value="2"></label>
  <label>Price per serving <input name="price" type="number" value="3"></label>
  <div class="stages">
    <details><summary>Servings <output data-metric="servings"></output></summary>Number of servings.</details>
    <details><summary>Price <output data-metric="price"></output></summary>Cost per serving.</details>
    <details><summary>Total <output data-metric="total"></output></summary>Servings × price per serving.</details>
  </div>
</div>
~~~

~~~css
.stages { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .4rem; }
.stages [data-changed="true"] { background: #ffe4aa; border-bottom: 2px solid #985d0d; }
~~~

~~~js
function showCompactValues(outputs, values) {
  for (const output of outputs) {
    const next = String(values[output.dataset.metric]);
    output.dataset.changed = String(output.textContent !== "" && output.textContent !== next);
    output.textContent = next;
  }
}

function mountBudget(root) {
  const servings = root.querySelector('[name="servings"]');
  const price = root.querySelector('[name="price"]');
  const outputs = root.querySelectorAll("[data-metric]");
  function update() {
    const count = servings.valueAsNumber, cost = price.valueAsNumber;
    const total = Number.isFinite(count * cost) ? (count * cost).toFixed(2) : "—";
    showCompactValues(outputs, {servings: servings.value, price: price.value, total});
  }
  root.addEventListener("input", update);
  update();
}
~~~

## Case coverage and difficulty

Tag a step with the decision it actually asks the learner to perform. Tags on a scenario description or on a worked solution do not establish coverage. Build the source inventory independently of the game.

~~~js
import {auditCoverage} from "./game-tools.mjs";
// Each scenario has id, level, and steps; a graded step has practices:["decision-id"].
auditCoverage(decisions, scenarios);
// Set difficultyRequested only when the user asks for separate Easy and Hard levels.
auditCoverage(decisions, [easyScenario, hardScenario], {difficultyRequested: true});
// A missing decision reports its source location. Case-rich topics use levels only when requested.
~~~

## Difficulty levels

When updating an existing game, use the requested level and the feature’s applicability to choose which levels to change. If the helper returns null, ask whether the update should apply to both levels before you edit.

Default to the existing step-by-step trace and use the Hint button for optional guidance. Open Easy steps at their concrete question or input. Mark a step with `requireAction: true` when the user explicitly requests an action gate. Only when separate levels were requested, supply a Hard trace with selected related steps combined. Keep the same scenario choices and a separate session for each level. Offer Hint on request in both modes. In an unfinished Hard session, give a clue that leaves the answer and its structure for the player. Keep Show answer and the adjacent ? button available. A Hard clarification may explain wording or notation only; it must not provide the solution method, answer structure, or result until the session is finished or Show answer is clicked.
Default to **Easy** when the player has no saved difficulty for that game.
Build new games in **Easy** mode by default.

For non-interactive games with separate levels, mark a Hard short-answer step with `shortAnswer: true` and provide `easyChoices` containing documented, plausible options. `createEasySteps` converts that step to a multiple-choice Easy step while retaining its prompt, givens, and correct answer. Leave interactive boards, tables, matrices, and other structured-entry steps unchanged.

~~~html
<label for="scenarioSelect">Scenarios</label>
<select id="scenarioSelect"></select>
<label id="hardControl" hidden><input id="hardToggle" type="checkbox"> Hard</label>
<div id="tableRegion"></div>
<div id="actionRegion">
  <button id="hintButton" type="button">Hint</button>
  <button id="revealResult" type="button">Show answer</button>
  <button id="questionButton" type="button" aria-label="Ask a clarifying question">?</button>
</div>
~~~

~~~js
import {createSession} from "./game-session.mjs";
function createEasySteps(steps) {
  return steps.map(step => {
    if (!step.shortAnswer || step.interactive || step.table || step.matrix) {
      return step.requireAction ? step : {...step, resultOnly:true};
    }
    if (!Array.isArray(step.easyChoices) || step.easyChoices.length < 2) {
      throw new Error(`Easy choices are required for short-answer step ${step.id}.`);
    }
    const answer = step.easyAnswer ?? step.answer;
    const resultRule = {kind:"choice", expected:answer, options:step.easyChoices.map(option => option.value ?? option)};
    return {...step, kind:"choice", choices:step.easyChoices, answer, resultRule,
      fields:undefined, shortAnswer:undefined, resultOnly:true};
  });
}
const easySteps = createEasySteps(scenario.steps);
const easy = createSession({scenarioId:scenario.id, steps:easySteps});
// The authored Hard trace combines related decisions and has shorter optional hints.
const hard = levelsRequested && scenario.hard?.steps
  ? createSession({scenarioId:scenario.id, steps:scenario.hard.steps}) : null;
// Build and open new games in Easy unless the learner has a saved choice.
const buildDefaultDifficulty = "easy";
let game = easy;
const savedMode = typeof savedDifficulty === "string" ? savedDifficulty : null;
let difficulty = savedMode || buildDefaultDifficulty;
hardControl.hidden = !hard;
hardToggle.checked = Boolean(hard && savedMode === "hard");
function applyDifficultyGuidance(view) {
  const hardSolving = difficulty === "hard" && view.phase !== "settled";
  hintButton.hidden = false;
  answerStructure.hidden = hardSolving;
  revealResult.hidden = false;
  questionButton.hidden = false;
}
function renderDifficulty() {
  difficulty = hard && hardToggle.checked ? "hard" : undefined;
  game = difficulty ? hard : easy;
  const view = game.render();
  applyDifficultyGuidance(view);
  draw(view, tableRegion, actionRegion);
}
function hardClarificationRule() {
  return difficulty === "hard" && game.render().phase !== "settled"
    ? "Explain wording or notation only. Do not provide the solution method, answer structure, or result."
    : "";
}
async function askDifficultyQuestion(question) {
  questionResponse.textContent = await askAgent(question, game.render(), hardClarificationRule());
}
hardToggle.onchange = renderDifficulty;
function difficultyChangeTargets(mode, {only, appliesToOther} = {}) {
  if (only) return [only];
  if (appliesToOther === undefined) return null;
  return appliesToOther ? ["easy", "hard"] : [mode];
}
~~~

## Table setup recall

In Hard mode, give the problem inputs and a two-line description box. For example, in Prim’s algorithm the learner describes one row per selection, a column for each vertex of the given graph, and the cheapest edge weight and parent recorded for each candidate vertex. The exercise is to describe the layout before filling in any numbers. In Easy mode, show the table directly unless the game explicitly requests this recall gate. Accept equivalent wording. Store the outcome per scenario and layout for the current round. Restart begins a fresh round.

~~~js
const tableDescriptionPrompt = "How would you set up the table? Describe its exact rows, its columns, and what each cell represents.";

function needsTableDescription(interactive, layout, status, difficulty = "hard", requireDescription = false) {
  const unlocked = new Set(["correct", "revealed", "settled", "verified"]);
  return Boolean(interactive && (difficulty === "hard" || requireDescription) && layout && !unlocked.has(status));
}

function presentTableOrSetup({interactive, layout, status, difficulty = "hard", requireDescription = false, showPrompt, showTable}) {
  if (needsTableDescription(interactive, layout, status, difficulty, requireDescription)) {
    return showPrompt(tableDescriptionPrompt, layout.givens);
  }
  return showTable();
}

// Grade the description against the authored rows, columns, and cell meanings.
// Only an accepted answer or an explicit reveal unlocks the table on the next render.
~~~

## Game mode persistence

Save a game's mode choices under its stable game ID. Read that game's choices before opening its view, using defaults for the modes it supports.

~~~js
function createGameModePreferences(getStorage, prefix) {
  const latest = new Map();
  return {
    read(gameId, defaults) {
      let saved = latest.get(gameId);
      if (!saved) {
        try { saved = JSON.parse(getStorage().getItem(prefix + gameId)); } catch {}
      }
      return Object.fromEntries(Object.entries(defaults).map(([mode, fallback]) =>
        [mode, typeof saved?.[mode] === "boolean" ? saved[mode] : fallback]
      ));
    },
    save(gameId, modes) {
      latest.set(gameId, {...modes});
      try { getStorage().setItem(prefix + gameId, JSON.stringify(modes)); } catch {}
    }
  };
}
~~~

## Interactive and text entry

Open the interactive board by default. In Interactive, show the action prompt “What would you do next?” and hide learner-editable board controls until the action is accepted or explicitly revealed. Keep givens and noninteractive instructions visible. In Easy, open the interactive controls directly by default. Use the action gate if the user explicitly requests it. Share the scenario list and selection between modes, and open a separate session for each scenario and mode. Test the actual controls through every scenario and verify the scenario order and saved cursor in both modes.

~~~html
<label for="scenarioSelect">Scenarios</label><select id="scenarioSelect"></select>
<button id="interactiveToggle" type="button" aria-pressed="true">Interactive</button>
<p id="given"></p><p id="instructions"></p>
<form id="actionForm"><label id="actionPrompt" for="actionInput">What would you do next?</label><textarea id="actionInput" data-answer-box rows="2"></textarea><button id="checkAction" type="submit">Grade</button></form>
<section id="textMode" hidden></section><section id="boardMode" hidden></section>
~~~

~~~js
function createModeToggle(scenarios, openTextSession, openBoardSession) {
  const sessions = new Map();
  let index = 0;
  let interactive = true;
  function open() {
    const scenario = scenarios[index];
    const key = JSON.stringify([scenario.id, interactive]);
    if (!sessions.has(key)) {
      const create = interactive ? openBoardSession : openTextSession;
      sessions.set(key, create(scenario));
    }
    return sessions.get(key);
  }
  return {
    scenarios,
    choose(nextIndex) { index = nextIndex; return open(); },
    toggle() { interactive = !interactive; return open(); },
    edit(change) {
      if (!interactive) return false;
      return open().applyBoardEdit(change);
    }
  };
}

function renderInteractive(view, controls, {easy = false, requireAction = false} = {}) {
  const direct = Boolean((easy && !requireAction) || view.phase !== "action" || view.actionRevealed);
  controls.given.hidden = false;
  controls.instructions.hidden = false;
  controls.actionPrompt.hidden = direct;
  controls.actionPrompt.textContent = direct ? "" : "What would you do next?";
  controls.actionForm.hidden = direct;
  controls.boardEdit.hidden = !direct;
}
~~~

## Sequences

Connect Grade directly to `submitBoardEdits`, even if the board is drawn as a table. Check the final board first so equivalent edits earn full credit. If it fails, review the sequence and roll back to the first error. An unfinished sequence of correct edits earns partial credit. Wire the Undo button with `wireSequenceUndo` and pass the game’s operation for reversing its latest edit. Use `currentSequenceAnswer` with the current step index. Apply only that step’s expected board change, then use the Show answer feedback recipe to wait for Continue.

~~~js
// Each step provides its correct board state in `after`.
// Compare the submission with these states to find the furthest completed step.
function checkBoardState(steps, start, board, same, includesProgress = () => false, history = []) {
  const before = steps[start].before;
  let exact = -1, partial = start - 1;
  for (let index = start; index < steps.length; index++) {
    const expected = steps[index].after;
    if (same(board, expected)) exact = index;
    if (history.some(previous => same(previous, expected))) partial = index;
    const next = steps[index + 1];
    if (!next || !same(expected, next.before)) break;
    if (includesProgress(before, expected, board)) partial = index;
  }
  const last = exact >= 0 ? exact : partial;
  return {
    credited: steps.slice(start, last + 1).map(step => step.label),
    nextStep: last + 1,
    exact: exact >= 0
  };
}

function newSequenceEdits(edits, previouslyChecked = []) {
  const checked = new Set(previouslyChecked);
  return edits.filter(edit => !checked.has(edit));
}

// Use stable keys for accepted edits, even when two edits have the same label.
function gradeSequenceLabels(session, edits) {
  const byKey = new Map(edits.map(edit => [edit.key, edit.label]));
  const keys = [...byKey.keys()];
  const recent = newSequenceEdits(keys, session.lastGradeEdits);
  session.lastGradeEdits = keys;
  return recent.map(key => byKey.get(key));
}

function correctBoardFeedback(actions) {
  const subject = actions.join(", ") || "the submitted board";
  const verb = actions.length > 1 ? " are" : " is";
  return {tone:"good", text:subject[0].toUpperCase() + subject.slice(1) + verb + " correct."};
}

function submitBoardEdits(session, board, same, render) {
  const history = session.undo || [];
  const outcome = checkBoardState(session.steps, session.index, board, same, session.includesProgress, history);
  if (outcome.exact) {
    // Use the accepted edits from this submission so equivalent boards get accurate feedback.
    const edits = session.describeAcceptedEdits?.(board, history, outcome) ?? [];
    outcome.feedback = correctBoardFeedback(gradeSequenceLabels(session, edits));
  }
  if (outcome.credited.length) {
    session.credit(outcome.credited);
    session.index = outcome.nextStep;
  }
  const next = session.steps[session.index];
  const validPartial = candidate => Boolean(next && session.isValidPartial?.(next, candidate));
  const isValidDraft = !outcome.exact && validPartial(board);
  const retained = outcome.exact ? undefined : isValidDraft ? board : history.findLast(validPartial);
  // Null means render the current checkpoint. Never keep a rejected draft.
  session.pending = retained ?? null;
  session.undo = retained === undefined ? [] : [next.before];
  outcome.restored = !outcome.exact && !isValidDraft;
  session.save?.();
  render(session, outcome);
  return outcome;
}

// For a failed board check, validate each actual edit from a clean state.
// tryEdit returns the next verified state or null. A state can include the move cursor.
function reviewBoardEditPrefix(initial, edits, tryEdit) {
  let state = initial, reset;
  const correct = [], incorrect = [];
  for (const edit of edits) {
    const next = tryEdit(state, edit);
    if (next == null) {
      reset ??= state;
      incorrect.push(edit.label);
      continue;
    }
    state = next;
    if (reset === undefined) correct.push(edit);
  }
  return {state:reset ?? state, correct, incorrect};
}

function formatBoardEditFeedback({correct, incorrect}) {
  const good = correct.join(", "), bad = incorrect.join(", ");
  if (good) {
    const prefix = "Correct was " + good + ".";
    return {tone:"partial", text:bad
      ? prefix + " However, " + bad + (incorrect.length === 1 ? " is" : " are") +
        " not correct. Game state reset to before the first incorrect action."
      : prefix + " Finish the remaining edits."};
  }
  const label = incorrect[0] || "the submitted edit";
  return {tone:"bad", text:label[0].toUpperCase() + label.slice(1) +
    " is incorrect. Game state reset to before the incorrect action."};
}

// Call after the final board fails. Persist the restored state and clear rejected undo entries.
function restoreWithEditFeedback(initial, edits, tryEdit, restore, render, session = {}) {
  const review = reviewBoardEditPrefix(initial, edits, tryEdit);
  const correct = gradeSequenceLabels(session, review.correct);
  restore(review.state);
  render(formatBoardEditFeedback({...review, correct}));
}

function currentSequenceAnswer(steps, index, describe) {
  const current = steps[index];
  return current === undefined ? "" : "Correct move: " + describe(current);
}

// Each control returns the affected action after updating the board.
// For Undo, return the edit popped from history or describe the reversed board change.
function runBoardControl(control, perform, showFeedback) {
  const labels = {reveal:"Correct move", skip:"Skipped move", prev:"Move undone", undo:"Move undone"};
  const action = perform();
  if (action) showFeedback(labels[control] + ": " + action);
}

function wireSequenceUndo(button, undoLastEdit, showFeedback) {
  button.onclick = () => runBoardControl("undo", undoLastEdit, showFeedback);
}
~~~

~~~html
<button id="gradeMove" type="button">Grade</button>
<button id="revealMove" type="button">Show answer</button>
<button id="undoMove" type="button">Undo</button>
~~~

## Finish button

Add **Finish** to sequence games and variable-length fill-in tables. Run the existing **Grade** path first, await its result, then compare the resulting board or table with the final expected state. Reveal **Next Scenario** only when the Grade result is available and the final-state match succeeds. On failure, preserve the normal Grade feedback and state handling.

~~~js
async function finishGame({grade, finalStateMatches, showNextScenario}) {
  let result;
  try { result = await grade(); } catch { result = {status:"unavailable", graded:false}; }
  const gradeSettled = result != null && result.correct !== false &&
    !["invalid", "stale", "unavailable"].includes(result.status);
  const final = gradeSettled && Boolean(finalStateMatches(result));
  if (final) showNextScenario();
  return {...result, finalStateMatches:final};
}
~~~

~~~html
<button id="finishGame" type="button">Finish</button>
<button id="nextScenario" type="button" hidden>Next Scenario</button>
~~~

## Keyboard cell navigation

Make each editable cell a native input with `tabIndex = 0`. Use `bindTableGradeKey` from `assets/table-keyboard.js` for answer cells. The grade callback commits any pending edit and invokes the same action as **Grade**. Space can select an arrow endpoint.

~~~js
function bindCellNavigation(table, rows, gradeCurrentEntry, {initialFocus = false} = {}) {
  const directions = {ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1]};
  const cells = rows.flat();
  bindTableGradeKey(table, cell => cells.includes(cell), gradeCurrentEntry);
  for (const cell of cells) cell.tabIndex = 0;
  const atHorizontalBoundary = (cell, key) => {
    let start, end;
    try { ({selectionStart:start, selectionEnd:end} = cell); } catch { return true; }
    if (start == null || end == null) return true;
    return start === end && (key === "ArrowLeft" ? start === 0 : end === cell.value.length);
  };
  const focusCell = (cell, key) => {
    if (!cell) return;
    cell.readOnly = false;
    cell.focus();
    if (key !== "ArrowLeft" && key !== "ArrowRight") return;
    const position = key === "ArrowLeft" ? cell.value.length : 0;
    try {
      if (typeof cell.setSelectionRange === "function") cell.setSelectionRange(position, position);
      else { cell.selectionStart = position; cell.selectionEnd = position; }
    } catch { /* Some native input types do not support text selection. */ }
  };
  const focusFirstCell = () => { focusCell(cells[0]); return cells[0]; };
  table.addEventListener("focusin", event => {
    const cell = event.target;
    if (!cells.includes(cell)) return;
    cell.readOnly = false;
  });
  table.addEventListener("keydown", event => {
    if (event.key === "Tab") return;
    const row = rows.findIndex(cells => cells.includes(event.target));
    if (row === -1) return;
    const direction = directions[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const column = rows[row].indexOf(event.target);
    let target;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      if (!atHorizontalBoundary(event.target, event.key)) return;
      const delta = event.key === "ArrowLeft" ? -1 : 1;
      target = rows[row]?.[column + delta];
      if (!target) {
        const nextRow = rows[row + delta];
        target = nextRow && (delta < 0 ? nextRow.at(-1) : nextRow[0]);
      }
    } else {
      target = rows[row + direction[0]]?.[column + direction[1]];
    }
    if (!target) return;
    event.preventDefault();
    focusCell(target, event.key);
  });
  if (initialFocus) focusFirstCell();
  return {focusFirstCell};
}
~~~

## Action and result

Give each step a short `given` and move all optional prose to `hint`. Use `view` for the starting board, `actionView` for a board that opens after the setup action, and `resultView` for the board after the result is settled. Set `requireAction: true` for a setup drawing to open it after a correct guess or an explicit reveal. Use `actionRevealed` and `resultRevealed` to place Show answer content in the reveal panel. Use `renderRevealControl` from Show answer feedback. Hold the revealed action or result on screen until Continue. Keep accepted actions and results in their normal intended and feedback displays. Use the Answer-box keyboard recipe with this textarea.

~~~html
<p id="given"></p><div id="board"></div>
<button id="hintButton" type="button" aria-expanded="false" aria-controls="hint">Hint</button>
<p id="hint" hidden></p>
<p id="answer" class="answer-reveal" hidden></p>
<p id="intended" hidden></p>
<form id="guessForm">
  <label id="question" for="guess"></label><textarea id="guess" data-answer-box rows="2" autocomplete="off"></textarea>
  <button id="check">Grade</button><button id="reveal" type="button">Show answer</button>
</form>
<div class="grade-summary">
  <p id="feedback" role="status"></p>
  <button class="why-button" id="showFeedback" type="button" aria-controls="gradeExplanation" aria-expanded="false" hidden>Show feedback</button>
</div>
<div id="gradeExplanation" role="status" hidden></div>
<ul id="progressItems" role="status" hidden></ul>
~~~

~~~css
.answer-reveal {
  display: block;
  background: #eef0f2;
  border: 1px solid #c8d0d5;
  color: #28343b;
  padding: .6rem .8rem;
}
.grade-summary { display: flex; align-items: center; gap: .4rem; flex-wrap: nowrap; padding: .25rem 0; }
.grade-summary #feedback { margin: 0; flex: 0 0 auto; }
.grade-summary button, .grade-summary [role="status"] { flex: none; }
#gradeExplanation { display: block; margin-top: .6rem; }
.ai-feedback-items { margin: .35em 0 0; padding-inline-start: 1.35em; }
.ai-feedback-items li + li { margin-top: .3em; }
@media (max-width: 36rem) {
  .grade-summary { gap: .25rem; padding-inline: .25rem; }
}
~~~

~~~js
import {renderAiFeedback, setFeedback} from "./game-tools.mjs";
const el = id => document.getElementById(id);
function drawHint(view) {
  el("hintButton").setAttribute("aria-expanded", String(view.hintOpen));
  el("hint").hidden = !view.hintOpen;
  el("hint").textContent = view.hint || "";
}
let revealReview = null;
// Explanation-only endpoint. It must not grade or mutate the game. The
// server receives {question, selectedText} and returns {feedback}.
async function explainFeedback(request) {
  const response = await fetch("/api/explain-feedback", {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(request)
  });
  if (!response.ok) throw new Error("feedback explanation request failed");
  const result = await response.json();
  if (typeof result.feedback !== "string" || !result.feedback.trim()) throw new Error("empty feedback explanation");
  return result.feedback;
}
function draw(v, {preserveFeedback = false} = {}) {
  const reviewing = revealReview?.game === game && revealReview.stepId === v.stepId;
  if (!reviewing) revealReview = null;
  const action = (reviewing ? revealReview.phase : v.phase) === "action";
  el("given").textContent = v.given;
  renderBoard(el("board"), v.board);
  drawHint(v);
  el("intended").hidden = action || !v.actionAnswer || v.actionRevealed;
  el("intended").textContent = v.actionAnswer || "";
  const revealed = [
    v.actionRevealed ? "Expected action: " + (v.actionAnswer || "") : "",
    v.resultRevealed ? "Expected result: " + (v.resultAnswer || "") : ""
  ].filter(Boolean);
  el("answer").hidden = !revealed.length;
  el("answer").textContent = revealed.join("\n");
  el("question").textContent = action ? v.actionPrompt : v.resultPrompt;
  sizeAnswerBox(el("guess"), v.answerRows);
  // These are learner drafts, never expected answers. During review leave the
  // editable control untouched so blanks and partial entries remain visible.
  if (!reviewing) el("guess").value = (action ? v.actionDraft : v.resultDraft) || "";
  const retry = !reviewing && v.phase === "settled" && (v.hasNextStep || hasNextScenario());
  el("guessForm").hidden = v.phase === "settled" && !retry && !reviewing;
  el("guess").disabled = reviewing || v.phase === "settled";
  el("check").type = retry ? "button" : "submit";
  el("check").textContent = retry ? "Retry" : "Grade";
  el("check").disabled = reviewing || (v.phase === "settled" && !retry);
  renderRevealControl(el("reveal"), reviewing);
  const message = v.progressFeedback?.message || v.resultFeedback || v.actionFeedback || "";
  setFeedback(el("feedback"), message);
  const feedbackRequest = v.feedbackRequest || null;
  renderAiFeedback(el("showFeedback"), el("gradeExplanation"),
    /^(Partially correct|Incorrect)\./.test(message) ? v.aiFeedback : "", {
      preserveOpen:preserveFeedback,
      feedbackContext: feedbackRequest,
      askFeedback: feedbackRequest ? explainFeedback : undefined
    });
  const items = v.progressFeedback?.items || [];
  el("progressItems").hidden = !items.length;
  el("progressItems").replaceChildren(...items.map(text => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));
}
el("hintButton").onclick = () => drawHint(game.toggleHint());
el("check").onclick = event => {
  if (el("check").type !== "button") return;
  event.preventDefault();
  draw(game.retryStep());
  refreshProgress();
};
el("guessForm").onsubmit = async event => {
  event.preventDefault();
  if (revealReview) return;
  const active = game, v = active.render();
  const submit = v.phase === "action" ? active.submitAction : active.submitResult;
  const outcome = await submit(el("guess").value, grader);
  if (game !== active || outcome.status === "stale") return;
  draw(active.render());
  if (outcome.status === "unavailable") el("feedback").textContent = "AI unavailable. Try this guess again.";
  if (outcome.status === "invalid") el("feedback").textContent = "Enter a guess first.";
  refreshProgress();
};
el("reveal").onclick = () => {
  if (revealReview) {
    const {phase} = revealReview;
    revealReview = null;
    draw(phase === "action" ? game.render() : game.next());
    return;
  }
  const {stepId, phase} = game.render();
  if (phase === "settled") return;
  revealReview = {game, stepId, phase};
  draw(phase === "action" ? game.revealAction() : game.revealResult());
  refreshProgress();
};
~~~

### Example distinguishing an instruction from a hint

After a collision during quadratic probing, “What is the candidate index at i = 1?” gives away the probe counter. Ask for the next index. Put the counter and the formula behind Hint so the learner can recall both before calculating.

~~~js
const nextProbe = {
  id: "next-probe",
  given: "Reinsert 26.",
  action: "Determine the next probe index.",
  prompt: "Which index would you check next?",
  hint: "Use (home + i²) mod table size with i = 1. The home index stays fixed.",
  methodClue: /\bi\s*=\s*1\b/,
  answer: "10",
  resultRule: {kind: "numbers", expected: 10}
};
// This checkpoint has home index 9 already checked in a table of size 17.
~~~

## Subskill dropdown

Use a native details/summary dropdown for subskills. Keep the main round route available, and route each subskill to its own scenario without replacing the main round state.

~~~html
<nav aria-label="Practice skills">
  <details>
    <summary>Adjacency matrices</summary>
    <a href="#main">Full exercise</a>
    <ul>
      <li><a href="#multiply">Matrix multiplication</a></li>
      <li><a href="#vector">Matrix × vector</a></li>
      <li><a href="#determinants">Determinants</a></li>
    </ul>
  </details>
</nav>
~~~

~~~js
const routes = new Map([
  ["main", adjacencyRound],
  ["multiply", multiplicationRound],
  ["vector", vectorRound],
  ["determinants", determinantRound]
]);
let game;
function openRoute(route = location.hash.slice(1) || "main") {
  game = routes.get(route) ?? adjacencyRound;
  draw(game.render());
  refreshProgress();
}
addEventListener("hashchange", () => openRoute());
openRoute();
~~~

## Answer-box keyboard

Use the Answer-box keyboard recipe for every answer box. Plain Enter or Return submits the current guess. Shift+Enter keeps the textarea's native new-line behavior, while IME input and other modifier combinations are left alone.

Start free-text boxes at two rows, including action guesses and free-text results. Pass `view.answerRows` from `createSession` to `sizeAnswerBox` on every phase change. Compact structured answers use one row. Set `resultRows: 4` on a step that expects a four-row matrix.

~~~js
function sizeAnswerBox(guess, rows = 2) {
  guess.rows = rows;
}

for (const guess of document.querySelectorAll("textarea[data-answer-box]")) {
  guess.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.isComposing || event.key !== "Enter" || event.shiftKey ||
        event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) guess.form.requestSubmit();
  });
}
~~~

## Next-step keyboard

Use the same button for keyboard and click navigation. Focus it when a result settles and focus is still in the answer area. Leave Enter available for the learner’s currently focused control, such as a scenario picker.

~~~js
// nextButton is the existing Next step button. Its click handler advances the trace.
function handleNextStepKey(event) {
  if (event.key !== "Enter" || event.defaultPrevented || event.isComposing ||
      event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
  if (nextButton.disabled || nextButton.hidden || !nextButton.getClientRects().length) return;
  const control = event.target.closest?.("button, input, select, textarea, a[href], summary, [contenteditable], [role=button]");
  if (control && control !== nextButton) return;
  event.preventDefault();
  if (!event.repeat) nextButton.click();
}
document.addEventListener("keydown", handleNextStepKey);
~~~

## Grading and AI feedback

For each exercise, use one `createWordingCheck` instance from both Grade and Show answer. Pass the same field ID and learner wording from either button. The local recognizer may use a saved verdict for that entry. Showing the answer key alone gives the learner no credit.
For multiple-choice, Grade compares each selected choice with the stored answer immediately and locally for both correct and wrong choices. Never send a multiple-choice submission to AI for grading or Regrade. Parse fractions and decimals locally. Grade clearly correct and incorrect numbers locally, using AI only when the response needs interpretation. For other structured answers, a positive parse scores immediately. Every other negative parse and every free-text guess goes to the AI with the matching step and phase, for the active trace. Use text labels and colors for all three outcomes. Award first-try accuracy credit for a fully correct first answer. Place Show feedback beside an incorrect or partly correct verdict, and prefix the revealed content with “AI feedback:”. Ask evaluative AI feedback for one dash-prefixed line per submitted mistake only. Omit correct parts, praise, and omissions. Render those lines as text-only `<li>` elements inside an actual `<ul class="ai-feedback-items">`; never turn unformatted prose into an implicit list. Keep the Hint panel for the authored clue. When a learner clicks Show feedback on a multiple-choice result, request an explanation with the question and the exact choice text captured during Grade. This explanation lists only what was wrong in the submitted choice, without praise or omissions, and does not regrade or change progress. A failure leaves the control available for retry.
For a partial or incorrect non-multiple-choice verdict, place Regrade beside Show feedback. Capture the exact original answer or board, verdict, and feedback by stable submission id. Send that snapshot through a trusted server that reconstructs the question, givens, acceptable answers, and grading criteria before asking Astra Extra High to independently review meaning, reasoning, and valid alternatives. Ask the review for one dash-prefixed line per submitted mistake only, omitting correct parts, praise, and omissions. Render accepted review feedback through the same text-only `<ul class="ai-feedback-items">` path. Apply a valid review to the same submission only once; keep the draft and original verdict unchanged on failure, and allow a failed review to be retried.
While pending, keep the button labeled `Regrade` and disabled; immediately show a live `role="status"` message exactly `Re-grading answer with a strong model...` beside it until the request completes.
Keep `Correct` on one non-wrapping row with `Why?`; keep `Partially correct` or `Incorrect` on one non-wrapping row with applicable `Show feedback` and non-multiple-choice `Regrade`. Place expanded feedback or rationale below the row. Multiple-choice keeps its local stored-key grade and has no `Regrade` control. Its Show feedback request explains the submitted choice without changing that grade.

Grade the current phase independently of later work. Send the remaining trace with numbered offsets. Return `additionalPhases` for the consecutive correct parts and `followingMistake` for the first explicitly wrong later claim. The session applies the credited work and itemizes it by step and part. For `9 mod 7 = 2, insert 9 at index 3` in an empty table, accept the home calculation, its result, and the insertion action. Show **Partially correct**, flag the insertion result, and reopen that result question. Put the reason behind Show feedback. An omitted part leaves the learner at that part and adds no mistake of its own.

~~~html
<div class="grade-summary">
  <p id="feedback" role="status"></p>
  <button class="why-button" id="showFeedback" type="button" aria-controls="gradeExplanation" aria-expanded="false" hidden>Show feedback</button>
  <button id="regrade" type="button" hidden>Regrade</button>
  <span id="regradeStatus" role="status" aria-live="polite" hidden></span>
</div>
<div id="gradeExplanation" role="status" hidden></div>
~~~

~~~css
.grade-summary { display: flex; align-items: center; gap: .4rem; flex-wrap: nowrap; padding: .25rem 0; }
.grade-summary #feedback { margin: 0; flex: 0 0 auto; }
.grade-summary button, .grade-summary [role="status"] { flex: none; }
#gradeExplanation { display: block; margin-top: .6rem; }
.ai-feedback-items { margin: .35em 0 0; padding-inline-start: 1.35em; }
.ai-feedback-items li + li { margin-top: .3em; }
@media (max-width: 36rem) {
  .grade-summary { gap: .25rem; padding-inline: .25rem; }
}
[data-tone="correct"] { color: #8de9a9; }
[data-tone="partial"] { color: #ffe178; }
[data-tone="incorrect"] { color: #ff928e; }
~~~

~~~js
import {makeGrader, postGuess, judgeOnServer, renderAiFeedback, setFeedback} from "./game-tools.mjs";
const grader = makeGrader(payload => postGuess({...payload, instance: scenario.instance, difficulty}));

// Both buttons use this check for wording. The local recognizer returns true
// or false for a known verdict, and null for wording that needs AI.
function createWordingCheck(recognize, askAI) {
  const checks = new Map();
  return async function check(entryId, wording) {
    if (!wording.trim()) {
      checks.delete(entryId);
      return null;
    }
    const previous = checks.get(entryId);
    if (previous?.wording === wording) return previous.result;

    const result = Promise.resolve().then(() => recognize(entryId, wording) ?? askAI(entryId, wording));
    checks.set(entryId, {wording, result});
    let verdict;
    try {
      verdict = await result;
      return verdict;
    } finally {
      // An unavailable check can be retried. An older reply cannot clear a newer edit.
      if (verdict == null && checks.get(entryId)?.result === result) checks.delete(entryId);
    }
  };
}

function gradeStoredChoice(selected, expected) {
  return {correct:String(selected).trim() === String(expected).trim(), feedback:""};
}
// Example rule for an ordered vertex list, including valid alternative input separators.
const resultRule = {kind:"labels", domain:["A","B","C"], expected:["A","B"], ordered:true};
// Numeric rules parse decimals and simple fractions locally. Valid mismatches
// receive a local incorrect grade. Route wording that needs interpretation to AI.
// Preserve a rule's optional nonnegative tolerance, for example:
// {kind:"numbers", expected:[1 / 3], tolerance:0.01}
// Other rule shapes: {kind:"choice", options:["keep","move"], expected:"move"}

// Server route body. askModel is the host's configured structured-output AI adapter;
// it accepts {instructions,input,schema} and returns
// {correct,partiallyCorrect,feedback,additionalPhases,followingMistake}.
async function gradeRoute(request, askModel) {
  const payload = await request.json();
  const verdict = await judgeOnServer(payload, (id, instance, mode) => {
    if (id !== "queue") return null;
    const scenario = makeQueueScenario(instance);
    return mode === "hard" ? scenario.hard?.steps : scenario.steps;
  }, askModel);
  if (!verdict) return new Response(null, {status:503});
  return Response.json(verdict);
}

// Regrade route: the browser sends only the captured submission. Rebuild all trusted
// problem context from its id before asking Astra Extra High; do not trust browser rubric data.
async function regradeRoute(request, findSubmission, askModel) {
  const {submission} = await request.json();
  const context = await findSubmission(submission?.id);
  if (!submission || !context) return new Response(null, {status:503});
  const review = await askModel({
    model:"Astra Extra High",
    instructions:"Independently review meaning and reasoning. Reconsider the original verdict and feedback, accept valid equivalent alternatives, and return a corrected verdict only when warranted. If feedback is returned, use one dash-prefixed line per submitted mistake only. Omit correct parts, praise, and omissions.",
    input:{...context, answer:submission.answer, board:submission.board, originalVerdict:submission.verdict,
      originalFeedback:submission.feedback},
    schema:{type:"object", properties:{verdict:{type:"string", enum:["correct", "partial", "incorrect"]},
      feedback:{type:"string"}, rationale:{type:"string"}, validAlternatives:{type:"array", items:{type:"string"}}},
      required:["verdict", "feedback", "rationale", "validAlternatives"], additionalProperties:false}
  });
  return Response.json(review);
}

function renderVerdict(element, verdict, button, panel, {
  preserveOpen = false, regrade, feedbackContext, askFeedback
} = {}) {
  const detail = verdict?.followingMistake?.feedback || (verdict?.correct ? "" : verdict?.feedback);
  const label = !verdict ? "AI unavailable. Try again."
    : verdict.partiallyCorrect || verdict.followingMistake ? "Partially correct."
    : verdict.correct ? "Correct." : "Incorrect.";
  setFeedback(element, label);
  renderAiFeedback(button, panel, detail, {preserveOpen, feedbackContext, askFeedback});
  regrade?.sync();
  return detail;
}

// POST /api/explain-feedback. The session supplies the submitted choice's visible label.
async function explainFeedbackRoute(request, askModel) {
  const {question, selectedText} = await request.json();
  if (![question, selectedText].every(value => typeof value === "string" && value.trim())) {
    return new Response(null, {status:400});
  }
  const reply = await askModel({
    instructions:"Explain only what is wrong in the selected answer in plain language. Return one dash-prefixed line per mistake, with no praise, correct parts, or omissions. The stored grade is final.",
    input:{question, selectedText},
    schema:{type:"object", properties:{feedback:{type:"string"}}, required:["feedback"], additionalProperties:false}
  });
  return Response.json({feedback:reply.feedback});
}

// getSubmission must return a stable id plus the exact original answer/board, verdict, feedback, and answer kind.
// The server must rebuild the question, givens, acceptable answers, and grading criteria by id.
function createRegradeController({button, status, getSubmission, askReview, applyReview}) {
  const eligible = submission => submission?.kind !== "choice" &&
    (submission?.verdict === "partial" || submission?.verdict === "incorrect");
  const pendingText = "Re-grading answer with a strong model...";
  const setPendingStatus = pending => {
    if (!status) return;
    status.hidden = !pending;
    status.textContent = pending ? pendingText : "";
  };
  const copy = value => typeof structuredClone === "function"
    ? structuredClone(value) : JSON.parse(JSON.stringify(value));
  const reset = () => {
    submission = null; submissionId = null; applied = false;
    setPendingStatus(false);
    button.hidden = true; button.disabled = false; button.textContent = "Regrade";
  };
  let submission = null, submissionId = null, inFlight = false, applied = false;

  const sync = () => {
    if (inFlight) return;
    const current = getSubmission();
    if (!current) { reset(); return; }
    if (current.id === submissionId) return;
    submissionId = current.id;
    submission = copy(current);
    applied = false;
    setPendingStatus(false);
    button.hidden = !eligible(submission);
    button.disabled = false;
    button.textContent = "Regrade";
  };

  const regrade = async () => {
    if (!submission || !eligible(submission) || inFlight || applied) return;
    inFlight = true;
    button.disabled = true;
    setPendingStatus(true);
    try {
      const review = await askReview({submission:copy(submission)});
      const current = getSubmission();
      if (!current || current.id !== submissionId) { inFlight = false; sync(); return; }
      if (!review || !["correct", "partial", "incorrect"].includes(review.verdict) ||
          typeof review.feedback !== "string" || typeof review.rationale !== "string" ||
          !Array.isArray(review.validAlternatives) || review.validAlternatives.some(value => typeof value !== "string")) {
        throw new Error("Invalid regrade response");
      }
      await applyReview(review, submission);
      applied = true;
      setPendingStatus(false);
      button.hidden = true;
    } catch {
      // Keep the exact snapshot and original UI verdict; a failed review may be retried.
      setPendingStatus(false);
      button.disabled = false;
      button.textContent = "Regrade";
    } finally {
      inFlight = false;
    }
  };

  button.onclick = regrade;
  return {sync, regrade};
}
~~~

## Correct answer rationale

Put **Why?** directly beside a fully correct **Correct** result. Keep the grade, progress, and statistics unchanged when the learner opens or closes the rationale. Use stored, step-specific text for parser-graded answers. Once a stored rationale is open, reveal **AI Explain** beside **Why?**. On **AI Explain**, send the question, accepted answer, and stored rationale to the same AI request adapter with a target length of roughly two to three times the stored rationale, and render the explanation in a separate panel below it. For AI-accepted prose, send the learner’s answer and the relevant criterion to AI and limit the rationale to four sentences. Show **Generating rationale...** while it loads and keep **Correct** visible if the request fails.

~~~html
<div class="grade-summary">
  <p id="feedback" role="status">Correct.</p>
  <button id="whyButton" type="button" aria-controls="whyPanel">Why?</button>
  <button id="explainButton" type="button" aria-controls="explainPanel" hidden>AI Explain</button>
</div>
<p id="whyPanel" role="status" hidden></p>
<p id="explainPanel" role="status" hidden></p>
~~~

~~~css
.grade-summary { display: flex; align-items: center; gap: .4rem; flex-wrap: nowrap; padding: .25rem 0; }
.grade-summary #feedback { margin: 0; flex: 0 0 auto; }
.grade-summary button { flex: none; }
#whyPanel { display: block; margin-top: .6rem; }
#explainPanel { display: block; margin-top: .6rem; }
@media (max-width: 36rem) {
  .grade-summary { gap: .25rem; padding-inline: .25rem; }
}
~~~

~~~js
function wireCorrectRationale({button, explainButton, panel, explainPanel, correct, structured, stored, answer,
  question, acceptedAnswer, criterion, askAI}) {
  let cached = null;
  let aiExplanation = null;
  let pending = null;
  let explanationPending = null;
  const setExpanded = expanded => {
    panel.hidden = !expanded;
    if (typeof button.setAttribute === "function") button.setAttribute("aria-expanded", String(expanded));
    if (explainButton) {
      explainButton.hidden = !expanded || !structured;
      if (typeof explainButton.setAttribute === "function") {
        explainButton.setAttribute("aria-hidden", String(!expanded || !structured));
      }
    }
    if (!expanded && explainPanel) explainPanel.hidden = true;
  };
  const showStored = () => {
    cached = stored || "This matches the expected answer for this step.";
    panel.textContent = cached;
  };
  const explainStored = () => {
    if (!correct || !structured || panel.hidden || !explainPanel) return;
    if (aiExplanation !== null) {
      explainPanel.hidden = false;
      explainPanel.textContent = aiExplanation;
      return;
    }
    explainPanel.hidden = false;
    explainPanel.textContent = "Generating AI explanation...";
    if (explanationPending) return;
    const storedRationale = stored || "This matches the expected answer for this step.";
    const targetLength = {
      min: Math.ceil(storedRationale.length * 2),
      max: Math.ceil(storedRationale.length * 3),
      unit: "characters"
    };
    if (explainButton) explainButton.disabled = true;
    try {
      explanationPending = Promise.resolve(askAI({
        question,
        acceptedAnswer: acceptedAnswer ?? answer,
        storedRationale,
        targetLength
      })).then(reply => {
        aiExplanation = reply || "AI explanation unavailable.";
        if (explainPanel && !panel.hidden && explainButton?.onclick === explainStored) {
          explainPanel.hidden = false;
          explainPanel.textContent = aiExplanation;
        }
        return aiExplanation;
      }, () => {
        if (explainPanel && !panel.hidden && explainButton?.onclick === explainStored) {
          explainPanel.textContent = "AI explanation unavailable.";
        }
        return null;
      }).finally(() => {
        explanationPending = null;
        if (explainButton?.onclick === explainStored) explainButton.disabled = false;
      });
    } catch (error) {
      explanationPending = null;
      if (explainPanel) explainPanel.textContent = "AI explanation unavailable.";
      if (explainButton) explainButton.disabled = false;
    }
  };
  const toggle = () => {
    if (!correct) return;
    if (!panel.hidden) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    if (structured) {
      showStored();
      return;
    }
    if (cached !== null) {
      panel.textContent = cached;
      return;
    }
    panel.textContent = "Generating rationale...";
    if (pending) return;
    try {
      pending = Promise.resolve(askAI({answer, criterion, maxSentences: 4})).then(reply => {
        const text = reply || "Rationale unavailable.";
        cached = text;
        pending = null;
        if (button.onclick === toggle && !panel.hidden) panel.textContent = text;
        return text;
      }, () => {
        pending = null;
        if (button.onclick === toggle && !panel.hidden) panel.textContent = "Rationale unavailable.";
        return null;
      });
    } catch (error) {
      pending = null;
      panel.textContent = "Rationale unavailable.";
    }
  };
  button.hidden = !correct;
  setExpanded(false);
  button.onclick = toggle;
  if (explainButton) explainButton.onclick = explainStored;
}
~~~

## Tree and graph construction games

Use [graph-construction.mjs](../assets/graph-construction.mjs), adapted from Tree Lab’s UPGMA drawing controls. Keep positions and edges in the learner’s saved draft. Put given labels above an empty workspace and let learners choose where each vertex goes. Use the actual endpoints for grading. The workspace accepts clicks or Enter to place a vertex, and native vertex buttons support keyboard edge selection.

~~~js
import {mountGraphConstruction, toggleConstructionEdge} from "./graph-construction.mjs";

// The game owns positions, edges, selection, and undo history.
const tools = mountGraphConstruction(canvas, {
  place(label, point) { savePositions({...positions, [label]:point}); },
  remove: removeIsolatedVertex,
  resetSelection: clearSelectedEndpoint
});
toolbar.before(tools.controls);
tools.render({key:roundId, labels, points:positions, active:true, locked:false});

// Connect an endpoint pair after the construction tool permits selection.
function useEndpoint(label) {
  if (!tools.activate(label)) return;
  if (selected === undefined || selected === label) {
    selectEndpoint(selected === label ? undefined : label);
    return;
  }
  const change = toggleConstructionEdge(edges, selected, label);
  clearSelectedEndpoint();
  saveEdges(change.edges, change.added);
}
~~~

## Multi-entry feedback

Use `submitTableGrade` for an exercise with independent cells. Store its single correct state as `session.expected` for every submission. Compare each editable cell by grid, row, and column, including headers. Accept entries in any order and leave them in place after grading. Show missing required values and other entries to recheck in red. Show accepted entries in green, including blanks or allowed placeholders in cells that require no value. Clear marks affected by an edit. Show numbered placeholders in empty editable headers. Keep empty data cells visually blank and give each input an accessible label.

~~~html
<input aria-label="Column 1" placeholder="Column 1">
<input aria-label="Row 1" placeholder="Row 1">
<input aria-label="Value at row 1, column 2">
~~~

~~~js
// Header placeholders are visual labels and never count as submitted values.
// Use null for a cell that requires no value. Only the exercise defines
// which placeholders that cell accepts, such as 0 on a distance diagonal.
function gradeTableEntries(submission, expected, same = Object.is, acceptsPlaceholder = () => false) {
  // Grade leaves submitted values unchanged; the host renders each
  // "Recheck this entry" mark red without filling the expected answer.
  const marks = expected.map((grid, g) => grid.map((row, r) => row.map((answer, c) => {
    const value = submission[g]?.[r]?.[c];
    const blank = !String(value ?? "").trim();
    const correct = answer === null
      ? blank || acceptsPlaceholder(value, g, r, c)
      : !blank && same(value, answer);
    return correct ? "Correct" : "Recheck this entry";
  })));
  const entries = marks.flat(2);
  return {marks, complete:entries.length > 0 && entries.every(mark => mark === "Correct")};
}

function submitTableGrade(session, submission, render, same, acceptsPlaceholder) {
  const outcome = gradeTableEntries(submission, session.expected, same, acceptsPlaceholder);
  session.pending = submission;
  session.save?.();
  render(session, outcome);
  return outcome;
}
~~~

## Symmetric matrix grading

Use [`gradeSymmetricMatrix`](../assets/symmetric-matrix.mjs) with the numeric parser in `game-tools.mjs`. Supply the answer's canonical labels and square grid. Supply the learner's row labels, column labels, and grid in their visible order. Mark headers and cells in their submitted positions. A diagonal keyed as blank or zero accepts either. A nonzero diagonal is graded against its answer. The recipe accepts fractions and decimals locally. Pass `{tolerance: 0.001}` when the exercise allows rounding.

~~~js
import {gradeSymmetricMatrix} from "./symmetric-matrix.mjs";

function gradeMatrixInputs({rowInputs, columnInputs, cellInputs, answer, options}) {
  const outcome = gradeSymmetricMatrix({
    rowLabels: rowInputs.map(input => input.value),
    columnLabels: columnInputs.map(input => input.value),
    cells: cellInputs.map(row => row.map(input => input.value))
  }, answer, options);

  const mark = (input, result) => {
    input.dataset.mark = result;
    input.setAttribute("aria-invalid", String(result !== "Correct"));
  };
  rowInputs.forEach((input, i) => mark(input, outcome.rowMarks[i]));
  columnInputs.forEach((input, i) => mark(input, outcome.columnMarks[i]));
  cellInputs.forEach((row, r) => row.forEach((input, c) => mark(input, outcome.cellMarks[r][c])));
  return outcome;
}
~~~

~~~css
input[data-mark="Correct"] { outline: 2px solid #19805c; }
input[data-mark="Recheck this entry"] { outline: 2px solid #b63229; }
~~~

## Show answer feedback

On Show answer, keep the current prompt and switch the same button to Continue. Preserve entries already marked Correct. Fill the expected answer into each missing or wrong editable input, table cell, or header, and label that field Answer revealed. Keep choices and non-editable controls unchanged. Capture the learner’s draft and compare it to the stored answer before filling corrections. Render the expected answer in a separate read-only reveal panel. Save the review state with the current step so reload retains the revealed values and marks. On Continue, open the immediate next step and restore Show answer. Keep accepted blanks green and keep unverifiable free text separate from verified errors. Count the action as a reveal. Show the marks and detailed answer synchronously, then explain only the missed or incorrect submitted parts in the answer panel as one dash-prefixed line per mistake. Omit correct parts, praise, and omissions. Render the accepted lines with `renderAiFeedbackItems` as text-only `<li>` elements inside an actual `<ul class="ai-feedback-items">`; do not treat unformatted prose as a list. For quantitative prompts, name the specific values and what they represent with a plain English explanation. If the learner navigates while the feedback is loading, discard the old reply. Keep the existing AI feedback response between one and four sentences.

~~~js
import {renderAiFeedbackItems} from "./game-tools.mjs";

function renderRevealControl(button, awaitingContinue, blocked = false) {
  button.textContent = awaitingContinue ? "Continue" : "Show answer";
  button.disabled = blocked && !awaitingContinue;
  button.classList?.toggle("disabled", button.disabled);
}

function wireRevealControl(button, {isReviewing, showCurrentAnswer, continueOneStep}) {
  button.onclick = () => {
    if (button.disabled) return;
    if (isReviewing()) continueOneStep();
    else showCurrentAnswer();
    renderRevealControl(button, isReviewing());
  };
}

function explainRevealedAnswer({progress, present, isCurrent, explain, panel}) {
  present("Generating AI feedback...");
  const unavailable = "AI feedback is unavailable.";
  return Promise.resolve().then(() => explain(progress)).then(reply => {
    if (isCurrent()) present(renderAiFeedbackItems(panel, reply).length ? reply : unavailable);
  }, () => {
    if (isCurrent()) present(unavailable);
  });
}

// The exercise supplies the comparison against stored answers and its normal
// reveal render. Explain only the active reveal, with a four-sentence limit.
function showAnswerFeedback({draft, expected, compare, showAnswer, answerDetail, prompt, isCurrent, present, explain, panel}) {
  const progress = compare(draft);
  const submittedValues = Array.isArray(draft) ? draft.flat(Infinity) : [draft];
  const expectedValues = Array.isArray(expected) ? expected.flat(Infinity) : [expected];
  const values = progress.entries.map((entry, index) => entry.status === "correct"
    ? {value: entry.value ?? submittedValues[index], mark: "Correct"}
    : {value: entry.expected ?? expectedValues[index], mark: "Answer revealed"});
  // showAnswer fills only missed entries. It keeps learner-correct values
  // and renders the expected answer in a separate read-only panel.
  showAnswer({
    draft, progress, values,
    detailedAnswer: answerDetail({
      progress,
      includeSpecificValues: true,
      includePlainEnglishExplanation: prompt.type === "quantitative"
    })
  });
  if (progress.entries.some(entry => entry.status !== "correct")) {
    return explainRevealedAnswer({
      progress, present, isCurrent, panel,
      explain: snapshot => explain(snapshot, {maxSentences: 4})
    });
  }
}
~~~

## Optional new problem

Use one constructor for the givens, intermediate steps and answer rules. Only wire the **New problem** button when requested. A new instance starts a fresh round; a replay uses the same givens. Save the instance number beside progress so a refresh reconstructs the same problem and the server grades the same version.

~~~js
import {createSession} from "./game-session.mjs";
import {makeQueueScenario} from "./queue-example.mjs";
const storageKey = "queue-practice-v1";
let saved = {};
try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}") || {}; } catch {}
let scenario, game;
function openRound(instance, previousState) {
  scenario = makeQueueScenario(instance);
  game = createSession({scenarioId:scenario.id, steps:scenario.steps, state:previousState,
    save(state) {
      saved = {instance, state};
      try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch { /* session still playable */ }
    }});
}
openRound(saved.instance ?? 0, saved.state);
function newProblem() {
  game.restart(); // Clears current guesses, keeps earned completion and first-try statistics.
  openRound(scenario.instance + 1, game.getState());
  game.jumpToStep(scenario.steps[0].id); // Persist the new instance before the first guess.
  draw(game.render()); refreshProgress();
}
if (newProblemRequested) newProblemButton.onclick = newProblem;
~~~

## Skip and resume

Show **Step 1 of N**, **Prev step**, **Skip step**, and **Restart** in one bar, with Restart immediately after Skip step. Restart the current scenario in its active mode and keep the button available when Skip step is hidden. Supply any givens needed when skipping. Save the new position and restore its phase when returning. The host supplies `hasNextScenario` and `openNextScenario` for navigation between scenarios.

Apply the [choice-order helper](../assets/choice-order.js) on Restart and replay. Store shuffled choice IDs per question in the active round progress. Draw options in the saved order and grade using the selected choice ID.

~~~html
<span id="stepCounter"></span>
<div class="step-navigation">
  <button id="prevStepButton" type="button">Prev step</button>
  <button id="skipStepButton" type="button">Skip step</button>
  <button id="restartButton" type="button">Restart</button>
</div>
~~~

~~~js
function drawStep(view) {
  draw(view);
  const index = scenario.steps.findIndex(step => step.id === view.stepId);
  stepCounter.textContent = "Step " + (index + 1) + " of " + scenario.steps.length;
  prevStepButton.disabled = !view.hasPreviousStep;
  skipStepButton.hidden = view.phase === "settled" || (!view.hasNextStep && !hasNextScenario());
  refreshProgress();
}

drawStep(game.render());
prevStepButton.onclick = () => {
  if (!prevStepButton.disabled) drawStep(game.previousStep());
};
skipStepButton.onclick = () => {
  const view = game.render();
  if (view.phase === "settled") return;
  if (view.hasNextStep) {
    drawStep(game.skipStep());
  } else if (hasNextScenario()) {
    openNextScenario();
  }
};
function restartRound() {
  const previous = readChoiceOrders() ?? {};
  const orders = Object.fromEntries(scenario.steps.filter(step => step.choices?.length > 1).map(step => [
    step.id, shuffleChoiceIds(choicesInSavedOrder(step.choices, previous[step.id]))
  ]));
  const view = game.restart();
  saveChoiceOrders(orders);
  drawStep(view);
}
// Render choices with choicesInSavedOrder(step.choices, readChoiceOrders()?.[step.id]).
restartButton.onclick = restartRound;
nextButton.onclick = () => drawStep(game.next());
~~~

## Previous step

Bind the button to the session's `previousStep()` method. Call the returned updater when rendering a step. The session restores the previous step's starting view and clears its current guesses and feedback while retaining its first-attempt records and completion history.

~~~html
<button id="prevStepButton" type="button">Prev step</button>
~~~

~~~js
function bindPrevStep(button, {game, draw, refreshProgress}) {
  const update = view => { button.disabled = !view.hasPreviousStep; };
  button.onclick = () => {
    if (button.disabled) return;
    const view = game.previousStep();
    draw(view);
    update(view);
    refreshProgress();
  };
  update(game.render());
  return update;
}
~~~

## Retry step

Use `retryStep()` from [game-session.mjs](../assets/game-session.mjs). Update the button after rendering Next step and Next Scenario. Retry resets the current step, including the final step.
Style Retry with the Notes button color. Preserve the original Grade color when the button returns to Grade.

~~~js
function bindRetryStep(button, {game, draw, refreshProgress, hasNextScenario = () => false}) {
  const update = view => {
    const retry = view.phase === "settled" && (view.hasNextStep || hasNextScenario());
    button.type = retry ? "button" : "submit";
    button.textContent = retry ? "Retry" : "Grade";
    button.dataset.controlMode = retry ? "retry" : "grade";
    button.disabled = view.phase === "settled" && !retry;
  };
  button.addEventListener("click", event => {
    if (button.type !== "button" || button.disabled) return;
    event.preventDefault();
    const view = game.retryStep();
    draw(view);
    update(view);
    refreshProgress();
  });
  update(game.render());
  return update;
}
~~~

## Arcade shell

Call the repository's collection of games the **Arcade**. Reuse the canonical shell assets for every new Arcade and update the template whenever applying a requested Arcade UI change. The desktop layout keeps the board and controls in independently scrolling columns. Narrow or short touch views stack the panes and use document scrolling. Preserve each active desktop pane's vertical position and the mobile document's vertical position when Grade, Next, Retry, tool, select, or navigation actions rerender the view. Use the shared guard for ordinary controls, focus programmatically with `{preventScroll:true}`, and let explicit hash jump links clear the guard so they still move the page. Use the existing game handlers to wire navigation.

Use the refresh-state helper after restoring the active game and step. Capture open study panels and their display state. Check the game or step before restoring its panels. Use display-only state setters so refresh does not focus an input, submit an answer, or request AI.
Save the outgoing view under its game ID before switching. Load the returning game using its saved scenario and mode. Restore the saved round progress and any panels that still match the active step.

[HTML shell template](../assets/arcade-shell.html)

[CSS shell template](../assets/arcade-shell.css)

[Scroll-preservation helper](../assets/arcade-scroll.js)

[Refresh-state helper](../assets/arcade-panel-state.js)

~~~js
// The helper watches ordinary controls in both desktop panes and the mobile
// document. It restores their scrollTop/scrollY after the rerender.
const workspace = document.querySelector(".arcade-workspace");
const controls = document.querySelector(".arcade-controls");
const preserveVerticalScroll = createArcadeScrollGuard(document.querySelector(".app-shell"), [workspace, controls]);

// Do not let focus navigation move the viewport after a programmatic update.
answerInput.focus({preventScroll:true});
// Explicit in-page links are allowed to move the page normally.
// <a href="#answerForm">Go to question</a>

// Keep this in game startup after restoring the saved round and step.
function restoreCurrentPanels(saved) {
  if (saved.step !== currentStepKey()) return;
  notes.restorePanel(saved.notes);
  restoreAskPanel(saved.ask);
}
const gameViews = rememberArcadePanels("arcade-open-panels.v1",
  () => ({ round: currentRound(), step: currentStepKey(), notes: notes.panelState(), ask: captureAskPanel() }),
  restoreCurrentPanels,
  currentGameId);

function switchGame(gameId) {
  if (gameId === currentGameId()) return;
  gameViews.save();
  const saved = gameViews.read(gameId);
  const {restarted} = loadGame(gameId, saved?.round); // Check the saved round for a finished attempt.
  if (saved && !restarted) restoreCurrentPanels(saved);
}
~~~


## Scenario dropdown

[Scenario title and arrow styles](../assets/arcade-shell.css)

~~~html
<select class="scenario-title" id="roundSelect" aria-label="Scenarios">
  <option value="lecture" aria-label="Lecture example, completed">Lecture example ✅</option>
  <option value="practice">Practice problem</option>
</select>
~~~

~~~js
const scenarioPicker = document.getElementById("roundSelect");
scenarioPicker.value = currentScenario.id;
scenarioPicker.addEventListener("change", () => openScenario(scenarioPicker.value));
~~~

## Notes notepad

[Notes component](../assets/game-notes.js)

[Notes toolbar styles](../assets/game-notes.css)

[Markdown and LaTeX preview](../assets/note-preview.mjs)

[Local scenario storage](../assets/scenario-notes.js)

[Local file handler](../assets/scenario-notes.mjs)

For the local Arcade, load `scenario-notes.js` before `game-notes.js`. Use `scenarioNotes(privateDirectory, gameToScenarioIds)` with an allowlist mapping game IDs to sets of scenario IDs. In the same-origin loopback POST route `/api/scenario-notes`, pass the JSON body to that handler and send its returned status and JSON. Keep files outside the static tree. Use an isolated directory for tests.

Add Notes beside the `?` control and hide it initially. Reuse the complete component assets `game-notes.js`, `game-notes.css`, and `table-keyboard.js` from the Games skill assets directory. The component provides freeform text plus editable tables from 1×1 through 5×5, table insertion at the current text caret, row and column insertion or deletion, table deletion, and the shared keyboard behavior. Keep a separate pad for each game and scenario. Use stable IDs across modes. Save edits as they happen and restore text, tables, drawings and intermediate values on every return, including replays. Use durable scenario storage with a browser cache. Under **Table options**, **Clear table** empties that table’s cells while keeping its rows and columns. Beside **Insert table**, **Delete all** removes all text and tables from the current scenario’s notes. The Notes writing area expands to show all its text without an internal scrollbar. Add **Check notes** to the Notes toolbar. On click, have AI review the notes against the current problem, including table dimensions, cell positions, and blank cells. Show what is correct or needs revision and what to do next. Connect the helper to the game’s server-side AI and pass its active scenarioId, stepId, phase, and any mode or difficulty.

~~~html
<!doctype html>
<link rel="stylesheet" href="./game-notes.css">
<div id="notesRoot">
  <button id="questionButton" type="button" aria-label="Ask a clarifying question">?</button>
  <button type="button" data-notes="toggle" aria-controls="notesPanel" aria-expanded="false">Notes</button>
  <section id="notesPanel" class="game-notes" data-notes="panel" hidden></section>
</div>
<script src="./table-keyboard.js"></script>
<script src="./game-notes.js"></script>
~~~

~~~js
let activeContext = {scenarioId:"formula", stepId:"start", phase:"action"};
function currentContext() { return {...activeContext}; }

// Keep note-preview.mjs and its vendor/ directory beside game-notes.js.
// mountGameNotes puts the emoji icon just left of Insert table. Its menu covers Insert table and Delete all.
// Choosing ✅ or 🟡 copies it and closes the menu immediately. “Copied” has no background shape.
// It rises and fades above the choice, or fades in place with reduced motion. It clears even if playback stops.
const notes = mountGameNotes(document.getElementById("notesRoot"), "my-game-notes.v1",
  (blocks, signal) => requestGameNotesReview(currentContext(), blocks, signal));

function openScenario(gameId, scenarioId, stepId, phase, options = {}) {
  // Pass the active documented scenario and step, not a display title or placeholder.
  activeContext = {scenarioId, stepId, phase, ...options};
  notes.select(gameId, scenarioId, stepId);
}

function startRound(gameId, scenarioId, stepId, phase, options = {}) {
  // Reset the attempt while preserving both scenario notebooks.
  activeContext = {scenarioId, stepId, phase, ...options};
  notes.startRound(gameId, scenarioId, stepId);
}

// The reusable component adds Clear table under Table options and Delete all beside Insert table.
// Its writing area grows with the text so saved notes reopen without an internal scrollbar.
// requestGameNotesReview is the real host/server helper. Tests may intercept its POST response.
openScenario("inclusion", "formula", "start", "action");
// A later host navigation can use another valid context:
// openScenario("inclusion", "surjections", "target", "action");
~~~

~~~sh
# Set CIRCUIT_PLAYWRIGHT_PACKAGE and CIRCUIT_BROWSER_EXE for a real Chrome run.
node scripts/notes-browser-check.mjs
~~~

## Notes drawing pad

Use the same component assets as Notes. The Pad adapts coordinate mapping and endpoint selection from the BIOL Tree Lab UPGMA drawing code. Keep written notes and sketches separate. Prefill the selected vertex's current label. Record deletions in the edit history so Undo can restore a vertex and its attached edges together. Constrain the pad’s grid column so a long caption truncates in the header while the sketch keeps its width. Keep the caption field outside the collapsible drawing area so it stays editable. Keep Clone pad in the header so a collapsed sketch can be copied. Open the copy directly below the source with its own caption and edit history. Call `select` during scenario navigation and `startRound` for a new round or replay.

~~~html
<link rel="stylesheet" href="./game-notes.css">
<div id="scratchRoot">
  <button type="button" aria-label="Ask a clarifying question">?</button>
  <button type="button" data-notes="toggle" aria-controls="scratchPanel" aria-expanded="false">Notes</button>
  <section id="scratchPanel" class="game-notes" aria-label="Notes" data-notes="panel" hidden></section>
</div>
<script src="./table-keyboard.js"></script>
<script src="./game-notes.js"></script>
~~~

~~~js
const context = {scenarioId:"triangle", stepId:"edge-12", phase:"result", difficulty:"easy"};
const scratch = mountGameNotes(document.getElementById("scratchRoot"), "tutte-scratch.v1",
  (blocks, signal) => requestGameNotesReview(context, blocks, signal));
scratch.select("tutte", context.scenarioId, context.stepId);
// Select an existing vertex in Add vertex or Label vertex mode to edit its label.
// Delete mode offers edges and vertices as targets. Undo restores a removed target.
// Clone pad copies the caption and edit history into a new pad below the source.
// Keep the caption field visible and editable when collapsing the drawing.
// A replay keeps all saved drawings.
function replayPad() { scratch.startRound("tutte", context.scenarioId, context.stepId); }
~~~

~~~css
.notes-pad { grid-template-columns: minmax(0, 1fr); }
~~~

~~~sh
node scripts/notes-browser-check.mjs pad
~~~

## Scratch calculator

The Notes component includes Calculator in its tool picker. Put **Compute** beside the **Calculator** heading. Start **Numbers** blank. Players enter operators directly in **Numbers**. Shift+Enter adds a line break in Numbers. Enter or Compute evaluates each nonblank line independently and shows the results in order. With multiple entries, label each result with its input line number. Sum plain numbers separated by spaces, commas, or tabs within the same line. Automatically copy a successful single-line result only. Leave the clipboard untouched for any input with a line break, including an empty line. Keep the game’s Enter shortcut scoped to the game while a tool has focus.

Put **History** beside **Compute**. Toggle a hidden-by-default list of the five latest successful expressions and results, newest first. Count each successful input line separately and keep history across scenarios, restarts, and reloads within the Arcade.

The linked component saves the bottom **Intermediate values** box per scenario. Open drafts that are empty or contain only whitespace at two visible lines. Enter inserts a newline and grows the box up to ten visible lines. Additional lines scroll inside the box. **Compute** evaluates **Numbers**. Keep scratch work on restart.

Use the linked Notes component for expression parsing, including `log2(...)`, `log10(...)`, `ln(...)`, and `^` for powers. Powers group right to left and bind before a leading sign. Treat adjacent parentheses or function calls as multiplication at the same precedence as explicit multiplication and division. Two plain numbers separated by spaces still form a list.

Handle `calculator-error` at the host's AI endpoint. Show a local error for every invalid line and use the first invalid line and its exact local error to request one plain-language explanation. When a typo has several possible corrections, let the learner choose the intended value. The component keeps the local error visible if AI is unavailable and discards replies after edits.

~~~js
const tools = mountGameNotes(root, "study-notes.v1", reviewNotes);
// Shift+Enter adds a line. Enter or Compute evaluates each nonblank line. Copy only a successful single-line result.
// History opens the five latest successful results, one per expression, across scenarios and reloads.
// Numbers starts blank. Intermediate values opens at two rows for blank drafts, grows to ten rows on input, then scrolls.
// An expression such as (35 + 45) / 2 uses its own operators and copies 40.
// Type log2(8), log10(1000), ln(2), or 2^3 directly in Calculator.
// Implicit multiplication works too: 2(log2(8) + 2^3) copies 22.
// For the first invalid line, the component POSTs {phase:"calculator-error", entry, operation, error}
// to /api/grade. Return {reply} with the AI's explanation of the offending text.
// Reset the active calculation while preserving intermediate values.
if (restartingScenario) tools.startRound(gameId, scenarioId);
tools.select(gameId, scenarioId, stepId);
// In the game's keyboard handler, leave Enter to the open tool.
if (event.key === "Enter" && !event.defaultPrevented && !tools.hasFocus()) submitGameAnswer();
~~~

~~~sh
node scripts/notes-browser-check.mjs calculator
~~~

## Clarification chat

[Compress AI explanations](../assets/compress-explanation.js)

Every game and every mode, including Hard, has a visible `?` button that opens a question box with **Ask Sol** and **Ask Astra**. **Ask Sol** is the default and uses GPT-6.2 Sol with low reasoning. **Ask Astra** uses GPT-6.3 Astra with extra-high reasoning (`xhigh`). Send the learner's question together with the current game view to the selected agent, and render the response immediately above or below the box. Asking a question does not advance the current step or change its score. Apply the separate Hard-mode limits from the Difficulty levels recipe when the active mode is Hard.
At send time, include the latest answer-box draft, every table in the active answer area with its row and column dimensions plus each cell's row, column, and value including blanks, and the current choices and moves from other interactive controls. Attach the displayed course figures as actual multimodal image inputs, with their alt text, captions, and primary-figure instruction in the adjacent text part rather than only a filename. If the learner names one figure or diagram, place that image first so the tutor inspects it before other figures or surrounding quiz text. Use that learner state for clarification without grading it or mutating the game session.
Let the learner add a source item from **Show sources** or an annotation marker into the Ask box. Render selected sources as removable chips. Send each selected source’s title, link, section or page, exact Ctrl+F phrase, and short excerpt or document text as structured tutor context. The tutor should use that material in its reply and distinguish a linked source from an excerpt that was actually provided. Do not fetch an arbitrary URL merely because a learner pasted it into the box. Preserve selected sources across a clarification retry and clear them when the learner explicitly removes them or starts a fresh question.

~~~html
<button id="reveal" type="button">Show answer</button>
<button id="questionButton" type="button" aria-label="Ask a clarifying question">?</button>
<section id="answerArea" data-answer-area>
  <textarea id="answerBox" data-answer-box rows="2"></textarea>
  <!-- Render the active answer tables and native choice controls in this area. -->
</section>
<section id="questionPanel" hidden>
  <div id="questionResponse" aria-live="polite"></div>
  <button id="compressReply" type="button" hidden>Compress</button>
  <small id="compressStatus" role="status"></small>
  <form id="questionForm">
    <textarea id="questionInput" rows="2"></textarea>
    <button id="askSolButton" type="button">Ask Sol</button>
    <button id="askAstraButton" type="button">Ask Astra</button>
  </form>
  <div id="selectedSources" data-selected-sources aria-label="Sources attached to Ask"></div>
</section>
<script src="compress-explanation.js"></script>
~~~

~~~js
questionButton.onclick = () => {
  // Use this same handler in every mode, including Hard.
  questionPanel.hidden = false;
  questionInput.focus();
};
const selectedSources = [];
function renderSelectedSources() {
  const root = document.querySelector("[data-selected-sources]");
  if (!root) return;
  root.replaceChildren(...selectedSources.map(source => {
    const chip = document.createElement("span");
    chip.className = "source-chip";
    chip.textContent = source.title;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.setAttribute("aria-label", "Remove " + source.title);
    remove.textContent = "×";
    remove.onclick = () => {
      const index = selectedSources.findIndex(item => item.id === source.id);
      if (index >= 0) selectedSources.splice(index, 1);
      renderSelectedSources();
    };
    chip.append(remove);
    return chip;
  }));
}
function attachSourceToAsk(source) {
  if (!selectedSources.some(item => item.id === source.id)) selectedSources.push({
    id: source.id, title: source.title, url: source.url, section: source.section,
    findText: source.findText, text: source.text, basis: source.basis
  });
  renderSelectedSources();
}
function readLearnerState(answerArea, getMoves = () => []) {
  const area = answerArea ?? {querySelectorAll:() => []};
  const answer = area.querySelector?.("[data-answer-box]");
  const tables = [...area.querySelectorAll("table")].map(table => {
    // Use rendered table rows/cells and omit header cells while keeping data cells in mixed rows.
    const rows = [...table.rows]
      .map(row => [...row.cells].filter(cell => cell.tagName?.toUpperCase() !== "TH"))
      .filter(cells => cells.length);
    return {
      rows: rows.length,
      columns: rows[0]?.length ?? 0,
      cells: rows.flatMap((cells, rowIndex) => cells.map((cell, columnIndex) => {
        const control = cell.querySelector("input, textarea, select");
        return {row: rowIndex + 1, column: columnIndex + 1, value: control?.value ?? cell.textContent ?? ""};
      }))
    };
  });
  return {
    answerDraft: answer?.value ?? "",
    tables,
    choices: [...area.querySelectorAll("input[type=radio]:checked, input[type=checkbox]:checked, select")].map(choice => choice.value),
    moves: getMoves()
  };
}
const figureStopWords = new Set(["the", "and", "for", "from", "with", "this", "that", "what", "show", "does", "can", "how", "why", "figure", "image", "diagram"]);
function figureQuestionTerms(question) {
  return (question.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter(term => term.length >= 3 && !figureStopWords.has(term));
}
function normalizedNameInQuestion(name, question) {
  const normalized = name.toLocaleLowerCase().trim();
  if (!normalized) return false;
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, "u").test(question.toLocaleLowerCase());
}
function imageDataUrl(blob) {
  if (typeof FileReader === "function") return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : null);
    reader.onerror = () => reject(reader.error || new Error("image read failed"));
    reader.readAsDataURL(blob);
  });
  return blob.arrayBuffer().then(buffer => {
    if (typeof btoa !== "function") return null;
    let binary = "";
    const bytes = new Uint8Array(buffer);
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return `data:${blob.type || "image/png"};base64,${btoa(binary)}`;
  });
}
async function imageContent(image) {
  const source = image.currentSrc || image.src;
  if (!source) return null;
  if (/^data:image\//i.test(source)) return source;
  if (typeof fetch !== "function") return null;
  try {
    const response = await fetch(source, {credentials:"same-origin"});
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!/^image\//i.test(blob.type)) return null;
    return await imageDataUrl(blob);
  } catch {
    return null;
  }
}
async function readDisplayedFigures(root, question = "") {
  const scope = root ?? (typeof document === "undefined" ? null : document);
  const images = scope?.querySelectorAll ? [...scope.querySelectorAll("figure img, img[data-course-figure], img[data-figure-name]")] : [];
  const terms = figureQuestionTerms(question);
  const entries = (await Promise.all(images.filter(image => !image.hidden &&
    !image.closest?.('[hidden], [aria-hidden="true"]') && image.checkVisibility?.({visibilityProperty:true}) !== false)
    .map(async image => {
    const figure = image.closest?.("figure");
    const caption = figure?.querySelector?.("figcaption")?.textContent?.trim() ?? "";
    const alt = image.alt?.trim() ?? "";
    // Put the short name learners use on the image or figure in data-figure-name.
    const figureName = (image.getAttribute?.("data-figure-name") || figure?.getAttribute?.("data-figure-name") || "").trim();
    const label = `${figureName} ${alt} ${caption}`.toLocaleLowerCase();
    const labelTerms = label.match(/[\p{L}\p{N}]+/gu) ?? [];
    const content = await imageContent(image);
    if (!content) return null;
    return {
      content,
      figureName,
      alt,
      caption,
      explicitScore: normalizedNameInQuestion(figureName, question) ? 1 : 0,
      score: terms.reduce((score, term) => score + (labelTerms.includes(term) ? 1 : 0), 0)
    };
  }))).filter(Boolean);
  const bestExplicit = entries.reduce((score, entry) => Math.max(score, entry.explicitScore), 0);
  const bestScore = entries.reduce((score, entry) => Math.max(score, entry.score), 0);
  entries.forEach(entry => {
    entry.primary = bestExplicit > 0 ? entry.explicitScore === bestExplicit : bestScore > 0 && entry.score === bestScore;
    delete entry.explicitScore;
    delete entry.score;
  });
  entries.sort((left, right) => Number(right.primary) - Number(left.primary));
  return {
    images: entries.map(entry => ({type:"image_url", image_url:{url:entry.content}})),
    context: entries.map((entry, index) => {
      const label = entry.figureName || entry.alt || entry.caption || `course figure ${index + 1}`;
      const caption = entry.caption && entry.caption !== entry.alt ? ` (${entry.caption})` : "";
      return `${entry.primary ? "Primary" : "Supporting"} figure ${index + 1}: ${label}${caption}.${entry.primary ? " Inspect this figure first when it answers the learner's question." : ""}`;
    })
  };
}
function tutorMessage(question, view) {
  const {figureAttachments = [], figureContext = "", selectedSources = [], ...currentView} = view;
  return [
    {type:"text", text: ["Answer the learner's question. Inspect the figure or selected source they name first, even when the open exercise asks about something else.",
      selectedSources.length ? "Selected sources:\n" + selectedSources.map(source => JSON.stringify(source)).join("\n") : "No source was selected.",
      JSON.stringify({learnerQuestion:question, currentView}), figureContext].filter(Boolean).join("\n")},
    ...figureAttachments
  ];
}
let questionRevision = 0;
let activeTutor = "sol";
const compression = bindCompression(compressReply, compressStatus);
function tutorConfig(kind) {
  return kind === "astra"
    ? {model:"gpt-6.3-astra", reasoningEffort:"xhigh"}
    : {model:"GPT-6.2 Sol", reasoningEffort:"low"};
}
async function submitQuestion(kind = "sol") {
  const question = questionInput.value.trim();
  if (!question) return;
  const revision = ++questionRevision;
  compression.clear();
  activeTutor = kind;
  const answerArea = typeof currentAnswerArea === "function"
    ? currentAnswerArea() : document.getElementById("answerArea");
  const moveReader = typeof currentMoves === "function" ? currentMoves : undefined;
  const learnerState = readLearnerState(answerArea, moveReader);
  const view = {...game.render(), learnerState, selectedSources:[...selectedSources]};
  const figureBundle = await readDisplayedFigures(
    typeof currentViewRoot === "function" ? currentViewRoot() :
      (typeof currentViewRoot === "undefined" ? undefined : currentViewRoot),
    question
  );
  if (figureBundle.images.length) {
    view.figureAttachments = figureBundle.images;
    view.figureContext = figureBundle.context.join("\n");
  }
  const ask = kind === "astra" ? askAstra : askSol;
  if (revision !== questionRevision) return;
  questionResponse.textContent = "Thinking…";
  try {
    // Each adapter forwards this message to its model with content intact.
    const send = (prompt, context) => ask({role:"user", content:tutorMessage(prompt, context)}, tutorConfig(kind));
    const reply = await send(question, view);
    if (revision !== questionRevision) return;
    questionResponse.textContent = reply;
    compression.offer(reply, (prompt, explanation) =>
      send(prompt, {...view, originalQuestion:question, explanation}),
      text => { questionResponse.textContent = text; });
  } catch (error) {
    if (revision === questionRevision) questionResponse.textContent = "Tutor unavailable. Try again.";
  }
}
askSolButton.onclick = () => submitQuestion("sol");
askAstraButton.onclick = () => submitQuestion("astra");
questionInput.onkeydown = event => {
  if (event.defaultPrevented || event.key !== "Enter" || event.shiftKey || event.ctrlKey ||
      event.altKey || event.metaKey || event.isComposing) return;
  event.preventDefault();
  if (!event.repeat) submitQuestion("sol");
};
questionForm.onsubmit = async event => {
  event.preventDefault();
  await submitQuestion(activeTutor);
};
~~~

## Step excerpts

Reuse [step-excerpts.js](../assets/step-excerpts.js) with the canonical shell’s **Show sources** button and panel. Store source evidence on each documented step as `sources`, preserving the original wording or screenshot and its location. A source item can use `{id,title,url,section,findText,kind:"quote",text,basis}` or `{id,title,url,section,findText,kind:"image",src,alt,basis}`. For bundled screenshots, keep the original file under the game’s `assets/excerpts/` and use that path in `src`, preserving its caption and citation. Render only the active step’s evidence. Each item should offer **Add to Ask**, which calls the game’s source-selection adapter. Do not invent missing evidence; the helper reports when no source is saved.

~~~js
const sources = mountStepSources(button, panel, () => currentStep,
  source => attachSourceToAsk(source));
function switchStep(nextStep) {
  currentStep = nextStep;
  sources.reset();
}
~~~

The source panel is also the annotation surface. Put a citation marker beside the claim, formula, or control it supports. Use `basis:"authored-illustration"` for a toy rule or perturbation that the paper does not specify, and include a short explanation of the departure in the panel.

~~~js
function annotationFor(step, claim) {
  return (step.sources ?? []).find(source => source.id === claim.sourceId) ?? {
    id: claim.sourceId, title: "No source saved", basis: "authored-illustration",
    summary: "This step was added for teaching and has no saved source evidence."
  };
}
function addSourceToAsk(source, selected) {
  if (!selected.some(item => item.id === source.id)) selected.push({
    id: source.id, title: source.title, url: source.url, section: source.section,
    findText: source.findText, text: source.text, basis: source.basis
  });
  return selected;
}
~~~

## Annotations

Use a citation marker for a claim, formula, or control and keep its evidence separate from the learner’s answer.

~~~js
// Optional provenance annotations can mark source-backed claims separately from authored controls.
function renderAnnotationMarker(container, claim, sourceCatalog, openSources) {
  const marker = document.createElement("button");
  marker.type = "button";
  marker.className = "source-annotation";
  marker.textContent = "Source";
  marker.title = claim.basis === "authored-illustration"
    ? "Authored teaching illustration"
    : "Open source annotation";
  marker.onclick = () => openSources(sourceCatalog.filter(source => claim.sourceIds?.includes(source.id)));
  container.append(marker);
  return marker;
}
~~~

## Annotation source attachment

Keep selected source items in the Ask state and send only the fields needed to ground the reply.

~~~js
// Keep the selected evidence attached to the clarification request until removal or a fresh question.
function attachAnnotationSource(source, selectedSources, renderChips) {
  if (!selectedSources.some(item => item.id === source.id)) selectedSources.push({
    id: source.id, title: source.title, url: source.url, section: source.section,
    findText: source.findText, text: source.text, basis: source.basis
  });
  renderChips(selectedSources);
}
function sourceContext(selectedSources) {
  return selectedSources.map(({id, title, url, section, findText, text, basis}) =>
    ({id, title, url, section, findText, text, basis}));
}
~~~

## Interpretation panel

Keep the paper’s output meaning visible beside the final score and mark toy additions.

~~~js
// The interpretation text should state that independent outputs may equal one by chance.
function renderInterpretation(panel, interpretation) {
  panel.replaceChildren();
  const title = document.createElement("h3");
  title.textContent = "How to interpret the paper's score";
  const body = document.createElement("p");
  body.textContent = interpretation;
  panel.append(title, body);
}
~~~

## Scenario completion

Render completion from earned scenario history. Append ✅ to completed scenario names and announce completion in their accessible labels. Finishing or revealing the last concrete result earns the mark even when the learner jumped there. The final action, a wrong result, or navigation alone cannot earn it. For a construction exercise that requires verified work, opt into `completionPolicy: "verified-results"`; every step whose `requiredForCompletion` is not `false` must have its result accepted by **Grade**, while setup-only steps can set `requiredForCompletion: false`. **Show answer** and **Skip step** preserve the draft and award no verification credit. **Finish** can earn credit through the same grading as **Grade**. Keep first-try credit and reveal counts separate for every step.

Check current-attempt completion when reopening a scenario. Restart a finished attempt and keep the earned badge, statistics, and notes. Resume an unfinished attempt and keep the current view on refresh. Use the Restart choice-order handler for automatic replays so multiple-choice options reshuffle.

[Scenario option helper](../assets/scenario-option.js)

~~~js
function resumeScenario(game, {refresh = false, restart = () => game.restart()} = {}) {
  const restarted = !refresh && game.isAttemptComplete();
  if (restarted) restart();
  return {view: game.render(), restarted};
}

// One session per scenario id; inactive sessions can be reconstructed from saved state.
function paintScenarios(select, choices, sessions, currentId) {
  select.replaceChildren(...choices.map(s => {
    const completed = sessions.get(s.id).isComplete();
    return createScenarioOption(s.id, s.title, completed);
  }));
  select.value = currentId;
}
// In refreshProgress(), call paintScenarios after checking, revealing, switching or replaying.
// A construction game that requires verified work opts in when creating its
// session. Setup-only steps can be excluded from the verified-work check.
function createVerifiedSession(createSession, options) {
  // Use its per-step results for verification. Reveals stay in their own counters.
  return createSession({...options, completionPolicy:"verified-results"});
}

// Pass game.isAttemptComplete for Next Scenario and use game.isComplete for the picker badge.
function bindNextScenario(button, select, isComplete, openScenario) {
  function nextId() {
    const index = select.selectedIndex;
    return index >= 0 && index + 1 < select.options.length
      ? select.options[index + 1].value
      : null;
  }
  function refresh() {
    const next = nextId();
    button.hidden = !isComplete() || !next;
    button.onclick = () => {
      const destination = nextId();
      if (isComplete() && destination) openScenario(destination);
    };
  }
  refresh();
  return refresh;
}
~~~

## Scenario case search

Give cases searchable descriptions and common aliases. Attach them to the first relevant step in each mode. Supply cases in the same order as the dropdown and then by step. Keep the existing completion marks in the dropdown.

~~~html
<button id="caseSearchToggle" type="button" aria-label="Search cases" aria-controls="caseSearchForm" aria-expanded="false">🔍</button>
<form id="caseSearchForm" role="search" aria-label="Find a practice case" hidden>
  <input id="caseDescription" type="search" aria-label="Case description" placeholder="Describe the case" required>
  <button type="submit">Find case</button>
  <p id="caseSearchStatus" role="status"></p>
</form>
~~~

~~~js
function findCase(cases, description, isCompleted) {
  const ignore = new Set(["a", "an", "the", "where", "when", "is", "are", "case", "that", "with"]);
  const terms = text => (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(word => !ignore.has(word));
  const requested = terms(description);
  if (!requested.length) return null;
  const matches = cases.filter(entry => entry.aliases.some(alias => {
    const available = new Set(terms(alias));
    return requested.every(term => available.has(term));
  }));
  return matches.find(entry => !isCompleted(entry.scenarioId)) || matches[0] || null;
}

function bindCaseSearch({toggle, form, input, status, mode, casesFor, isCompleted, openAt, findWithAI}) {
  let revision = 0;
  function show(open) {
    if (!open) revision++;
    form.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    status.textContent = "";
    if (open) input.focus();
  }
  toggle.onclick = () => show(form.hidden);
  form.onkeydown = event => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    show(false);
    toggle.focus();
  };
  input.oninput = () => { revision++; status.textContent = ""; };
  form.onsubmit = async event => {
    event.preventDefault();
    const description = input.value.trim();
    if (!description) return;
    const request = ++revision;
    const activeMode = mode();
    const cases = casesFor(activeMode);
    const completed = id => isCompleted(id, activeMode);
    let match = findCase(cases, description, completed);
    if (!match) {
      status.textContent = "Searching with AI…";
      let found;
      try { found = await findWithAI({description, mode:activeMode, cases}); }
      catch (_) { /* Report a temporary failure below. */ }
      if (request !== revision || activeMode !== mode()) return;
      if (!Array.isArray(found)) {
        status.textContent = "AI case search is unavailable. Try again.";
        return;
      }
      // Use matches from the current catalog and retain its dropdown order.
      const matches = cases.filter(entry => found.some(candidate =>
        candidate.scenarioId === entry.scenarioId && candidate.stepIndex === entry.stepIndex));
      match = matches.find(entry => !completed(entry.scenarioId)) || matches[0] || null;
    }
    if (!match) {
      status.textContent = "No matching case in this game.";
      input.focus();
      return;
    }
    show(false);
    // Open the matched step in the active mode.
    openAt(match.scenarioId, match.stepIndex, activeMode);
  };
}
~~~


## Statistics and persistence

Count the first graded attempt per phase per step per round. A first-action reveal or first-result reveal gets zero accuracy credit. An AI outage, a retry, or a jump adds no first attempt. Restore the saved state as in **Optional new problem**. Put the totals and per-step rows in the Stats tab. Save the session state and show the accuracy and reveal totals.

~~~js
import {accuracy} from "./game-tools.mjs";
function showStats(sessions, summary, rows) {
  // Use the accuracy and reveal counts from each session.
  const total = {actionFirst:0, actionCorrect:0, resultFirst:0, resultCorrect:0, actionReveals:0, resultReveals:0};
  rows.replaceChildren();
  for (const [id, session] of sessions) {
    const stats = session.getStats();
    for (const key of Object.keys(total)) total[key] += stats[key];
    for (const [stepId, counts] of Object.entries(stats.steps)) {
      const li = document.createElement("li");
      li.textContent = [id, stepId, accuracy(counts), (counts.actionReveals + counts.resultReveals) + " reveals"].join(" · ");
      rows.append(li);
    }
  }
  const reveals = total.actionReveals + total.resultReveals;
  summary.textContent = accuracy(total) + " first-try accuracy · " + reveals + " reveals";
}
~~~

## Review against the sources

Use a reference trace prepared from the source separately from the implementation. Compare decisions, concrete results and intermediate states in order. Verify on screen that the learner has to supply each result before the updated drawing appears.

~~~js
import assert from "node:assert/strict";
function compareTrace(reference, scenario) {
  assert.equal(scenario.steps.length, reference.length, "missing or extra decision");
  reference.forEach((expected, i) => {
    const actual = scenario.steps[i];
    assert.ok(actual.practices.includes(expected.decision), expected.source);
    assert.deepEqual(actual.answer, expected.answer, expected.source);
    if ("before" in expected) assert.deepEqual(actual.view, expected.before, expected.source);
    if ("after" in expected) assert.deepEqual(actual.resultView, expected.after, expected.source);
  });
}
~~~

## Review every action screen

Open a clean browser profile. Adapt selectors to the game and navigate normally to each scenario and step. Use the published scenario inventory as the loop input. Inspect the visible givens and board for clues, including selected edges or colors that disclose the next move. After opening the result phase, check its question and the displayed action for procedure the learner must recall. Check the closed and opened Hint states in both phases.

~~~js
// Playwright example for the one-input view above. openScenario and jump select the actual UI controls.
async function checkActionAndResultScreens(page, cases, openScenario, jump, openResult) {
  for (const s of cases) {
    await openScenario(s.id);
    for (const step of s.steps) {
      await jump(step.id);
      assert.equal(await page.locator("#question").innerText(), step.actionPrompt || "What would you do next?");
      assert.equal(await page.locator("#given").innerText(), step.given);
      assert.equal(await page.locator("#intended").isVisible(), false);
      assert.equal(await page.locator("#answer").isVisible(), false);
      assert.equal(await page.locator("#feedback").innerText(), "");
      assert.equal(await page.getByText(step.prompt, {exact:true}).isVisible(), false);
      const hint = page.locator("#hint");
      assert.equal(await hint.isVisible(), false);
      await page.locator("#hintButton").click();
      assert.equal(await hint.isVisible(), true);
      assert.equal(await page.locator("#question").innerText(), step.actionPrompt || "What would you do next?");
      assert.equal(await page.locator("#intended").isVisible(), false);
      await page.locator("#hintButton").click();
      // Inspect the board here against the expected pre-move drawing.
      await openResult(step);
      assert.equal(await page.locator("#question").innerText(), step.prompt);
      assert.equal(await hint.isVisible(), false);
      if (step.methodClue) {
        const resultCopy = await page.locator("#question, #intended").allTextContents();
        assert.doesNotMatch(resultCopy.join(" "), step.methodClue);
        await page.locator("#hintButton").click();
        assert.match(await hint.innerText(), step.methodClue);
      }
    }
  }
}
~~~

## Maintain snippet coverage

Before coding, list each applicable feature and its recipe link. Run `node <Games skill folder>/scripts/show-snippet.mjs <link-anchor>` for each recipe. Import the linked asset or copy the helper into the code the game runs. Test each feature through its actual control or grading path. Record the helper, test result, and any adapter in the handoff.

When changing a feature rule, update its linked code and behavior test in the same change. Run `node scripts/check-behavior.mjs`, then `node scripts/check-snippets.mjs --record` and `node scripts/check-snippets.mjs` before finishing. The checker reports a missing link, empty example, or a rule edit whose example has not changed.

Add a named test to [check-behavior.mjs](../scripts/check-behavior.mjs) for each rule. For game wiring, reuse [browser-checks.mjs](../assets/browser-checks.mjs) with the actual game controls and independently worked answers. Use a clean browser profile and give the grading endpoint deterministic verdicts for success, rejection, and unavailability. Run authoring-only rules in the shared test suite and test optional controls in the browser when the game includes them.

~~~js
function beginFeatureFromSnippet(readSnippet, anchor) {
  const source = readSnippet(anchor);
  if (!source || !source.trim()) throw new Error("linked snippet is empty: " + anchor);
  return source;
}
function planSnippetReuse(readSnippet, features) {
  return features.map(({feature, anchor}) => ({
    feature,
    anchor,
    snippet: "references/recipes.md#" + anchor,
    source: beginFeatureFromSnippet(readSnippet, anchor)
  }));
}
function recordFeatureEvidence(readSnippet, feature, anchor, check, adapter) {
  beginFeatureFromSnippet(readSnippet, anchor);
  if (!check || !check.trim()) throw new Error("verification check is required: " + feature);
  return {feature, snippet:"references/recipes.md#" + anchor, check, ...(adapter ? {adapter} : {})};
}
// Build the plan before editing. readRecipe runs show-snippet.mjs for the supplied anchor.
// const plan = planSnippetReuse(readRecipe, [{feature:"Sequences", anchor:"sequences"}]);
// const evidence = recordFeatureEvidence(readRecipe, "Sequences", "sequences", "browser: grade a submitted board");
~~~

~~~js
import {test} from "node:test";
import {checkCompletionHistory} from "./browser-checks.mjs";

test("completion survives refresh and replay", async () => {
  await checkCompletionHistory({
    jumpToLast, nameAction, submitWrong, submitCorrect, mark, reload, replay
  });
});
~~~

~~~sh
node scripts/check-behavior.mjs
node scripts/check-snippets.mjs --record
node scripts/check-snippets.mjs
# From the game checkout, run the integration tests against the game itself.
node --test tests/browser.mjs
~~~
