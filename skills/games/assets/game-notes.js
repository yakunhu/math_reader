// Server-side tutor transport used by Circuit Studio and the reusable Notes example.
async function requestGameNotesReview(context, blocks, signal) {
  if (location.protocol === "file:") throw new Error("Open the local play server to check your notes.");
  const {threadId, ...step} = context;
  return requestGameToolReply({...step, kind:"notes-review", notes:blocks}, signal, "The tutor couldn’t review these notes. Try again.");
}

async function requestGameToolReply(body, signal, fallback) {
  const response = await fetch("/api/grade", {
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify(body),
    signal:AbortSignal.any([signal, AbortSignal.timeout(95000)])
  });
  const result = await response.json();
  if (!response.ok || typeof result?.reply !== "string" || !result.reply.trim()) {
    throw new Error(result?.error || fallback);
  }
  return result.reply.trim();
}

// Adapted from the BIOL Tree Lab UPGMA drawing workspace. A draft records
// vertex, edge, label and deletion edits so undo works after reopening it.
function createGraphPad(pad, {save, move, clone, remove}) {
  const size = 320, inset = 22;
  const makeSvg = (tag, attributes) => {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  };
  const sketch = document.createElement("article");
  sketch.className = "notes-pad";
  sketch.innerHTML = `
    <div class="notes-pad-header">
      <button type="button" data-pad-toggle><span aria-hidden="true" data-pad-disclosure></span><span data-pad-title></span></button>
      <div class="notes-pad-actions">
        <button type="button" class="subtle" data-pad-clone>Clone pad</button>
        <button type="button" class="subtle" data-pad-up aria-label="Move pad up" title="Move pad up">↑</button>
        <button type="button" class="subtle" data-pad-down aria-label="Move pad down" title="Move pad down">↓</button>
      </div>
    </div>
    <div class="notes-pad-content">
      <div class="notes-toolbar">
        <button type="button" class="subtle" data-pad-tool="vertex">Add vertex</button>
        <button type="button" class="subtle" data-pad-tool="edge">Draw edge</button>
        <button type="button" class="subtle" data-pad-tool="label">Label vertex</button>
        <button type="button" class="subtle" data-pad-tool="delete">Delete</button>
        <button type="button" class="subtle" data-pad-undo>Undo</button>
        <button type="button" class="linkbtn" data-pad-remove>Remove pad</button>
      </div>
      <p class="notes-pad-status" aria-live="polite"></p>
      <div class="notes-pad-label" hidden>
        <label>Vertex label <input type="text" maxlength="18" autocomplete="off"></label>
        <button type="button" class="subtle">Apply label</button>
      </div>
    </div>
    <label class="notes-pad-caption">Caption <input type="text" maxlength="120"></label>`;
  const find = selector => sketch.querySelector(selector);
  const toggle = find("[data-pad-toggle]"), title = find("[data-pad-title]");
  const up = find("[data-pad-up]"), down = find("[data-pad-down]");
  const content = find(".notes-pad-content");
  const buttons = [...sketch.querySelectorAll("[data-pad-tool]")];
  const undo = find("[data-pad-undo]"), status = find(".notes-pad-status");
  const labelEditor = find(".notes-pad-label"), labelInput = labelEditor.querySelector("input");
  const caption = find(".notes-pad-caption input");
  const svg = makeSvg("svg", {viewBox:`0 0 ${size} ${size}`, width:size, height:size,
    tabindex:0, role:"group"});
  content.append(svg);
  let position;
  function renderHeader() {
    const collapsed = pad.collapsed === true;
    const label = pad.caption.trim();
    title.textContent = label || "Pad " + position;
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.setAttribute("aria-label", (collapsed ? "Expand" : "Collapse") + " pad " + position +
      (label ? ", " + label : ""));
    content.hidden = collapsed;
  }
  function setPosition(number, total) {
    position = number;
    svg.setAttribute("aria-label", "Drawing pad " + number);
    caption.setAttribute("aria-label", "Caption for pad " + number);
    up.disabled = number === 1;
    down.disabled = number === total;
    renderHeader();
  }
  toggle.onclick = () => {
    pad.collapsed = pad.collapsed !== true;
    renderHeader();
    save();
  };
  up.onclick = () => move(-1);
  down.onclick = () => move(1);
  find("[data-pad-clone]").onclick = clone;
  caption.value = pad.caption;
  caption.oninput = () => { pad.caption = caption.value; renderHeader(); save(); };
  find("[data-pad-remove]").onclick = remove;

  const directions = {
    vertex:"Click blank space to place a vertex or select a vertex to edit its label.",
    edge:"Select two endpoints. Select one vertex twice for a loop.",
    label:"Select a vertex to label.",
    delete:"Select an edge or vertex to delete."
  };
  let tool = "vertex", selected, vertices = new Map();
  function add(edit) {
    pad.edits.push(edit);
    selected = undefined;
    save();
    draw();
    return edit.id;
  }
  function deleteElement(edit) {
    add(edit);
    svg.focus();
  }
  function activate(element, operation) {
    element.onclick = operation;
    element.onkeydown = event => {
      if (!["Enter"," "].includes(event.key)) return;
      event.preventDefault();
      operation();
    };
  }
  function applyLabel() {
    if (!vertices.has(selected)) return;
    const id = selected;
    add({kind:"label", id, label:labelInput.value.trim()});
    svg.querySelector(`[data-pad-vertex="${id}"]`).focus();
  }
  labelEditor.querySelector("button").onclick = applyLabel;
  labelInput.onkeydown = event => {
    if (event.key !== "Enter" || event.isComposing) return;
    event.preventDefault();
    applyLabel();
  };
  function chooseVertex(id) {
    if (tool === "delete") {
      deleteElement({kind:"delete-vertex", id});
    } else if (tool !== "edge") {
      selected = id;
      labelInput.value = vertices.get(id).label || String(id);
      draw();
      labelInput.focus();
      labelInput.select();
    } else if (tool === "edge" && selected !== undefined) {
      add({kind:"edge", from:selected, to:id});
      svg.querySelector(`[data-pad-vertex="${id}"]`).focus();
    } else if (tool === "edge") {
      selected = id;
      draw();
      svg.querySelector(`[data-pad-vertex="${id}"]`).focus();
    }
  }
  function place(x, y) {
    const id = pad.edits.reduce((max, edit) => edit.kind === "vertex" ? Math.max(max,edit.id) : max,0) + 1;
    return add({kind:"vertex", id, x, y});
  }
  svg.onclick = event => {
    if (tool !== "vertex" || event.target !== svg) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const clamp = value => Math.max(inset, Math.min(size - inset, value));
    place(clamp(point.x),clamp(point.y));
  };
  svg.onkeydown = event => {
    if (event.target !== svg || event.key !== "Enter" || tool !== "vertex") return;
    event.preventDefault();
    for (let y = 40; y < size; y += 48) for (let x = 40; x < size; x += 48) {
      if ([...vertices.values()].some(vertex => Math.hypot(vertex.x - x, vertex.y - y) < 36)) continue;
      const id = place(x,y);
      svg.querySelector(`[data-pad-vertex="${id}"]`).focus();
      return;
    }
  };
  for (const button of buttons) button.onclick = () => {
    tool = button.dataset.padTool;
    selected = undefined;
    draw();
  };
  undo.onclick = () => {
    pad.edits.pop();
    selected = undefined;
    save();
    draw();
  };

  function draw() {
    vertices = new Map();
    const edges = new Map();
    pad.edits.forEach((edit,index) => {
      if (edit.kind === "vertex") vertices.set(edit.id,{...edit});
      if (edit.kind === "label" && vertices.has(edit.id)) vertices.get(edit.id).label = edit.label;
      if (edit.kind === "edge") edges.set(index,edit);
      if (edit.kind === "delete-vertex") vertices.delete(edit.id);
      if (edit.kind === "delete-edge") edges.delete(edit.edge);
    });
    const pairs = new Map();
    for (const [index,{from,to}] of edges) {
      if (!vertices.has(from) || !vertices.has(to)) continue;
      const ids = [from,to].sort((a,b) => a - b);
      const key = ids.join("|");
      if (!pairs.has(key)) pairs.set(key,{ids,indices:[]});
      pairs.get(key).indices.push(index);
    }
    svg.replaceChildren();
    for (const {ids:[from,to], indices} of pairs.values()) {
      const a = vertices.get(from), b = vertices.get(to);
      const count = indices.length;
      for (const [index,edge] of indices.entries()) {
        const distance = Math.hypot(b.x-a.x,b.y-a.y) || 1;
        const bend = 24 * (index - (count - 1) / 2);
        const cx = (a.x+b.x)/2 - bend*(b.y-a.y)/distance;
        const cy = (a.y+b.y)/2 + bend*(b.x-a.x)/distance;
        const shape = from === to ? makeSvg("ellipse",{cx:a.x,cy:a.y+(a.y < 55 ? 17 : -17),rx:11+6*index,ry:17})
          : makeSvg("path",{d:`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`});
        shape.classList.add("notes-pad-edge");
        if (tool === "delete") {
          const name = from === to ? "Loop at " + (a.label || from) : "Edge " + (a.label || from) + " to " + (b.label || to);
          const target = makeSvg("g",{role:"button", tabindex:0, class:"notes-pad-edge-button",
            "aria-label":name + (count > 1 ? ", " + (index+1) + " of " + count : "")});
          const hit = shape.cloneNode();
          hit.setAttribute("class","notes-pad-edge-hit");
          hit.setAttribute("stroke-width",count > 1 ? 8 : 14);
          target.append(shape,hit);
          activate(target,() => deleteElement({kind:"delete-edge", edge}));
          svg.append(target);
        } else svg.append(shape);
      }
    }
    for (const {id,x,y,label} of vertices.values()) {
      const vertex = makeSvg("g", {role:"button", tabindex:0, "data-pad-vertex":id,
        "aria-label":"Vertex " + (label || id), "aria-pressed":String(id === selected)});
      const circle = makeSvg("circle", {cx:x,cy:y,r:11});
      const text = makeSvg("text",{x,y:y+4,"text-anchor":"middle"});
      text.textContent = label || id;
      vertex.append(circle,text);
      activate(vertex,() => chooseVertex(id));
      svg.append(vertex);
    }
    for (const button of buttons) button.setAttribute("aria-pressed",String(button.dataset.padTool === tool));
    labelEditor.hidden = selected === undefined || tool === "edge";
    undo.disabled = pad.edits.length === 0;
    status.textContent = tool === "edge" && selected !== undefined ? "Select the other endpoint." : directions[tool];
  }
  draw();
  return {sketch, setPosition, toggle, up, down};
}

// Keep both table commands in the layout while the emoji choices cover them.
function mountNotesEmoji(toolbar, copyText) {
  const doc = toolbar.ownerDocument;
  const insert = toolbar.querySelector("[data-insert]");
  const remove = toolbar.querySelector("[data-delete-all]");
  const tools = doc.createElement("div");
  tools.className = "notes-emoji-tools";
  tools.innerHTML = `
    <button type="button" class="subtle notes-emoji-toggle" aria-label="Copy emoji" title="Copy emoji" aria-haspopup="menu" aria-expanded="false">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5"/><path d="M8 14a4.6 4.6 0 0 0 8 0"/>
        <path d="M9 9h.01M15 9h.01" stroke-width="2.8"/>
      </svg>
    </button>
    <div class="notes-emoji-slot">
      <div class="notes-table-tools"></div>
      <div class="notes-emoji-menu" role="menu" aria-label="Copy emoji" aria-orientation="horizontal" hidden>
        <button type="button" role="menuitem" tabindex="-1" aria-label="Green check mark">✅</button>
        <button type="button" role="menuitem" tabindex="-1" aria-label="Yellow circle">🟡</button>
      </div>
      <span class="notes-emoji-feedback" role="status"></span>
    </div>`;
  insert.before(tools);
  const toggle = tools.querySelector(".notes-emoji-toggle");
  const commands = tools.querySelector(".notes-table-tools");
  const menu = tools.querySelector(".notes-emoji-menu");
  const feedback = tools.querySelector(".notes-emoji-feedback");
  const items = [...menu.children];
  commands.append(insert,remove);
  let revision = 0;
  let feedbackTimer, feedbackAnimation;

  function clearFeedback() {
    clearTimeout(feedbackTimer);
    feedbackAnimation?.cancel();
    feedbackAnimation = null;
    feedback.textContent = "";
  }
  function showFeedback(message, center) {
    const duration = 1250;
    feedback.style.left = center+"px";
    feedback.textContent = message;
    // A host may disable CSS animations. Expire the text even if playback never finishes.
    feedbackTimer = setTimeout(clearFeedback,duration);
    const end = {opacity:0};
    if (!doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      end.transform = "translate(-50%,-13px)";
    }
    feedbackAnimation = feedback.animate?.([{opacity:1},{opacity:1,offset:0.25},end],
      {duration,fill:"forwards"});
  }

  function outside(event) {
    if (!tools.contains(event.target)) close();
  }
  function escape(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }
  function close() {
    if (menu.hidden) return;
    if (menu.contains(doc.activeElement)) toggle.focus({preventScroll:true});
    menu.hidden = true;
    commands.inert = false;
    toggle.setAttribute("aria-expanded","false");
    doc.removeEventListener("pointerdown",outside,true);
    doc.removeEventListener("focusin",outside,true);
    doc.removeEventListener("keydown",escape,true);
  }
  function reset() {
    revision++;
    close();
    clearFeedback();
  }
  // A mouse click can copy a marker without blurring a Markdown editor or losing a table caret.
  const editing = () => doc.activeElement?.matches(".notes-body :is(textarea,input)");
  tools.addEventListener("mousedown",event=>{
    if (editing() && event.target.closest(".notes-emoji-toggle,.notes-emoji-menu")) event.preventDefault();
  });
  toggle.onclick = event => {
    if (!menu.hidden) return close();
    reset();
    commands.inert = true;
    menu.hidden = false;
    toggle.setAttribute("aria-expanded","true");
    if (!event.detail || !editing()) items[0].focus({preventScroll:true});
    doc.addEventListener("pointerdown",outside,true);
    doc.addEventListener("focusin",outside,true);
    doc.addEventListener("keydown",escape,true);
  };
  menu.onkeydown = event => {
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" ? -1 : 1;
    const next = (items.indexOf(doc.activeElement)+step+items.length)%items.length;
    items[event.key === "Home" ? 0 : event.key === "End" ? items.length-1 : next].focus();
  };
  for (const item of items) item.onclick = async () => {
    const current = ++revision;
    const center = item.offsetLeft + item.offsetWidth/2;
    close();
    let message;
    try {
      await copyText(item.textContent);
      message = "Copied";
    } catch {
      message = "Copy failed";
    }
    if (current !== revision) return;
    showFeedback(message,center);
  };
  return reset;
}

async function copyNotesText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  // Some standalone pages only support the copy event during a user action.
  let copied = false;
  function onCopy(event) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", value);
    event.preventDefault();
    copied = true;
  }
  document.addEventListener("copy", onCopy);
  try {
    if (!document.execCommand("copy") || !copied) throw new Error("Clipboard unavailable");
  } finally {
    document.removeEventListener("copy", onCopy);
  }
}

function evaluateScratchCalculation(entry) {
  const text = entry.trim().replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/");
  const decimal = /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i;
  const number = new RegExp("^[+-]?" + decimal.source + "$", "i");
  const entries = text.split(/[\s,]+/);
  const repeatedDecimal = text.match(/\d*\.\d*\.\d*/);
  const syntaxError = repeatedDecimal
    ? repeatedDecimal[0] + " contains two decimal points. Check which one belongs in the number."
    : "Check this line. Type an expression or separate numbers with spaces or commas.";
  let tokens;
  if (entries.every(value => number.test(value))) {
    tokens = entries.flatMap((value, index) => index ? ["+", {type:"number", value:Number(value)}] : [{type:"number", value:Number(value)}]);
  } else {
    // Scan complete numbers and supported function names. Keeping unknown
    // characters as tokens makes malformed input fail instead of being
    // partially evaluated.
    tokens = [];
    let cursor = 0;
    const numberAt = new RegExp("^" + decimal.source, "i");
    const functionAt = /^(log10|log2|ln)(?![A-Za-z0-9_])/i;
    while (cursor < text.length) {
      if (/\s/.test(text[cursor])) {
        cursor++;
        continue;
      }
      const functionMatch = text.slice(cursor).match(functionAt);
      if (functionMatch) {
        tokens.push({type:"function", name:functionMatch[1].toLowerCase()});
        cursor += functionMatch[0].length;
        continue;
      }
      const numberMatch = text.slice(cursor).match(numberAt);
      if (numberMatch) {
        tokens.push({type:"number", value:Number(numberMatch[0])});
        cursor += numberMatch[0].length;
        continue;
      }
      tokens.push(text[cursor++]);
    }
  }
  let position = 0;
  function startsPrimary(token) {
    return token === "(" || token?.type === "function";
  }
  function readPrimary() {
    const token = tokens[position++];
    if (token === "(") {
      const value = readExpression();
      if (tokens[position++] !== ")") throw new Error(syntaxError);
      return value;
    }
    if (token?.type === "number") return token.value;
    if (token?.type === "function") {
      if (tokens[position++] !== "(") throw new Error(syntaxError);
      const value = readExpression();
      if (tokens[position++] !== ")") throw new Error(syntaxError);
      if (!(value > 0) || !Number.isFinite(value)) throw new Error("Logarithms require a positive finite argument.");
      if (token.name === "log2") return Math.log2(value);
      if (token.name === "log10") return Math.log10(value);
      return Math.log(value);
    }
    throw new Error(syntaxError);
  }
  function readPower() {
    const value = readPrimary();
    if (tokens[position] === "^") {
      position++;
      const exponent = readUnary();
      const powered = value ** exponent;
      if (!Number.isFinite(powered)) throw new Error("Result exceeds the calculator’s range.");
      return powered;
    }
    return value;
  }
  function readUnary() {
    let sign = 1;
    while (tokens[position] === "+" || tokens[position] === "-") {
      if (tokens[position++] === "-") sign = -sign;
    }
    const value = sign * readPower();
    if (!Number.isFinite(value)) throw new Error("Result exceeds the calculator’s range.");
    return value;
  }
  function readTerm() {
    let value = readUnary();
    while (true) {
      let operator = tokens[position];
      const implicit = startsPrimary(operator) || (operator?.type === "number" && tokens[position - 1] === ")");
      if (implicit) operator = "*";
      else if (operator !== "*" && operator !== "/") break;
      else position++;
      const right = readUnary();
      switch (operator) {
        case "*": value *= right; break;
        case "/":
          if (right === 0) throw new Error("Cannot divide by zero.");
          value /= right;
          break;
      }
      if (!Number.isFinite(value)) throw new Error("Result exceeds the calculator’s range.");
    }
    return value;
  }
  function readExpression() {
    let value = readTerm();
    while (tokens[position] === "+" || tokens[position] === "-") {
      const operator = tokens[position++];
      const right = readTerm();
      if (operator === "+") value += right;
      else value -= right;
      if (!Number.isFinite(value)) throw new Error("Result exceeds the calculator’s range.");
    }
    return value;
  }
  const result = readExpression();
  if (position !== tokens.length) throw new Error(syntaxError);
  return result;
}

function mountScratchCalculator(container, saveScratch, readHistory, saveHistory) {
  container.innerHTML = `
    <div class="notes-heading notes-calculator-heading">
      <strong>Calculator</strong>
      <button type="button" class="subtle" data-calculator-compute title="Enter to compute. Shift+Enter for a new line." aria-keyshortcuts="Enter">Compute</button>
      <button type="button" class="subtle" data-history-toggle aria-expanded="false">History</button>
    </div>
    <div class="notes-calculator">
      <label>Numbers <textarea data-calculator-input rows="2" spellcheck="false"></textarea></label>
      <output aria-label="Calculator result" aria-live="polite"></output>
      <small data-calculator-explanation role="status" aria-label="AI explanation" hidden></small>
      <small data-copy-status role="status" hidden></small>
      <section class="notes-calculator-history" data-calculator-history aria-label="Calculation history" hidden>
        <p>No calculations yet.</p>
        <ul></ul>
      </section>
      <label>Intermediate values <textarea data-calculator-scratch rows="2" spellcheck="false"></textarea></label>
    </div>`;
  const input = container.querySelector("[data-calculator-input]");
  const scratch = container.querySelector("[data-calculator-scratch]");
  const output = container.querySelector("output");
  const explanation = container.querySelector("[data-calculator-explanation]");
  const copyStatus = container.querySelector("[data-copy-status]");
  const historyToggle = container.querySelector("[data-history-toggle]");
  const historyPanel = container.querySelector("[data-calculator-history]");
  const historyList = historyPanel.querySelector("ul");
  const historyEmpty = historyPanel.querySelector("p");
  const historyLimit = 5;
  const initialScratchRows = scratch.rows;
  let revision = 0;
  let pending;
  function fitScratch() {
    const scrollTop = scratch.scrollTop;
    scratch.rows = initialScratchRows;
    while (scratch.rows < 10 && scratch.scrollHeight > scratch.clientHeight) scratch.rows++;
    scratch.scrollTop = scrollTop;
  }
  function setScratch(value) {
    scratch.value = typeof value === "string" && value.trim() ? value : "";
    fitScratch();
  }
  function recentCalculations() {
    const saved = readHistory();
    return Array.isArray(saved)
      ? saved.filter(item => typeof item?.entry === "string" && Number.isFinite(item.result)).slice(0, historyLimit)
      : [];
  }
  function renderHistory(calculations) {
    historyEmpty.hidden = calculations.length > 0;
    historyList.replaceChildren(...calculations.map(({entry, result}) => {
      const item = document.createElement("li");
      item.textContent = entry + " = " + result;
      return item;
    }));
  }
  function showHistory(open) {
    historyPanel.hidden = !open;
    historyToggle.setAttribute("aria-expanded", String(open));
    if (open) renderHistory(recentCalculations());
  }
  function recordHistory(lines) {
    const successful = lines.filter(line => !line.error).slice(-historyLimit);
    if (!successful.length) return;
    const latest = successful.reverse().map(({entry, result}) => ({entry: entry.trim(), result}));
    const history = latest.concat(recentCalculations()).slice(0, historyLimit);
    saveHistory(history);
    if (!historyPanel.hidden) renderHistory(history);
  }
  function clearResult() {
    revision++;
    pending?.abort();
    pending = undefined;
    explanation.hidden = true;
    explanation.textContent = "";
    output.value = "";
    copyStatus.hidden = true;
    copyStatus.textContent = "";
  }
  async function explainError(failed, prefix, current) {
    explanation.hidden = false;
    if (location.protocol === "file:") {
      explanation.textContent = prefix + "Open the local game to get an AI explanation.";
      return;
    }
    const request = new AbortController();
    pending = request;
    explanation.textContent = prefix + "Checking the entry with AI…";
    try {
      const reply = await requestGameToolReply({
        phase:"calculator-error", entry:failed.entry, operation:"add", error:failed.error
      }, request.signal, "AI explanation unavailable.");
      if (revision === current) explanation.textContent = prefix + reply;
    } catch {
      if (revision === current) explanation.textContent = prefix + "AI explanation unavailable. Press Compute to try again.";
    } finally {
      if (pending === request) pending = undefined;
    }
  }
  async function copyResult(result, current) {
    let message;
    try {
      await copyNotesText(String(result));
      message = "Copied to clipboard.";
    } catch {
      message = "Clipboard unavailable. Select the result to copy it.";
    }
    if (current === revision) {
      copyStatus.textContent = message;
      copyStatus.hidden = false;
    }
  }
  function compute() {
    if (pending) return;
    clearResult();
    const current = revision;
    const entries = input.value.split("\n");
    const lines = [];
    for (const [index, entry] of entries.entries()) {
      if (!entry.trim()) continue;
      const line = index + 1;
      try {
        const result = evaluateScratchCalculation(entry);
        const displayed = Number.isInteger(result) ? result : Number(result.toPrecision(15));
        lines.push({line, entry, result: displayed});
      } catch (error) {
        lines.push({line, entry, error: error instanceof RangeError ? "Expression is too deeply nested." : error.message});
      }
    }
    if (!lines.length) {
      output.value = "Enter a calculation.";
      return;
    }
    const multiple = lines.length > 1;
    output.value = lines.map(({line, result, error}) =>
      multiple ? `Line ${line}: ${error ?? result}` : error ?? ("Result = " + result)).join("\n");
    recordHistory(lines);
    if (entries.length === 1 && !lines[0].error) void copyResult(lines[0].result, current);
    const failed = lines.find(line => line.error);
    if (failed) void explainError(failed, multiple ? `Line ${failed.line}: ` : "", current);
  }
  input.oninput = clearResult;
  scratch.oninput = () => {
    fitScratch();
    saveScratch(scratch.value);
  };
  input.onkeydown = event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      compute();
    }
  };
  container.querySelector("[data-calculator-compute]").onclick = compute;
  historyToggle.onclick = () => showHistory(historyPanel.hidden);
  return {
    show(focus) {
      setScratch(scratch.value);
      if (focus) input.focus({preventScroll: true});
    },
    setScratch,
    panelState: () => ({history: !historyPanel.hidden, entry: input.value, result: output.value}),
    restorePanel(saved) {
      input.value = saved.entry ?? "";
      output.value = saved.result ?? "";
      showHistory(saved.history === true);
    },
    clear() {
      input.value = "";
      clearResult();
      showHistory(false);
    }
  };
}

// Restore each scenario's notes, drawings, and calculator scratch work.
function mountGameNotes(root, storagePrefix = "game-notes.v1", reviewNotes) {
  const preview = import("./note-preview.mjs").catch(error => {
    console.warn("Notes will use plain text because the preview could not load.", error);
    return null;
  });
  const toggle = root.querySelector("[data-notes=toggle]");
  const panel = root.querySelector("[data-notes=panel]");
  const limit = 5;
  const memory = new Map();
  let storageAvailable = true;
  let game, scenario, blocks, pads, insertionPoint;
  let mode = "Notes";
  let pendingReview, reviewStep;

  panel.innerHTML = `
    <div data-notes-mode="notes"><div class="notes-heading"><strong>Notes</strong><div class="notes-toolbar">
      <button type="button" class="subtle" data-insert aria-expanded="false">Insert table</button>
      <button type="button" class="subtle" data-delete-all>Delete all</button>
      <button type="button" class="subtle" data-check-notes>Check notes</button>
    </div></div>
    <div class="notes-review" role="status" aria-label="Notes review" hidden></div>
    <div class="notes-size" hidden><label>Rows <select aria-label="Rows"></select></label><label>Columns <select aria-label="Columns"></select></label>
      <button type="button" class="subtle" data-add>Insert</button><button type="button" class="linkbtn" data-cancel>Cancel</button></div>
    <div class="notes-body"></div><p class="notes-status" role="status"></p></div>
    <div data-notes-mode="pad" hidden>
      <div class="notes-heading"><strong>Pad</strong><button type="button" class="subtle" data-insert-pad>Insert pad</button></div>
      <div class="notes-pads"></div><p class="notes-status" data-pad-status role="status"></p>
    </div><div data-notes-mode="calculator" hidden></div>`;
  const picker = document.createElement("details");
  picker.className = "notes-mode-picker";
  picker.innerHTML = `<summary aria-label="Choose Notes, Pad, or Calculator" title="Choose Notes, Pad, or Calculator"><span aria-hidden="true"></span></summary>
    <div><button type="button">Notes</button><button type="button">Pad</button><button type="button">Calculator</button></div>`;
  toggle.after(picker);
  const noteTools = panel.querySelector('[data-notes-mode="notes"]');
  const resetEmoji = mountNotesEmoji(noteTools.querySelector(".notes-toolbar"),copyNotesText);
  const padTools = panel.querySelector('[data-notes-mode="pad"]');
  const calculatorTools = panel.querySelector('[data-notes-mode="calculator"]');
  const calculatorHistoryKey = storagePrefix + ".calculator-history";
  const calculator = mountScratchCalculator(
    calculatorTools,
    value => storeDraft(calculatorKey(), value, !value.trim()),
    () => readDraft(calculatorHistoryKey),
    history => storeDraft(calculatorHistoryKey, history, false)
  );
  const sketches = panel.querySelector(".notes-pads");
  let padViews = new Map();
  const insertPad = panel.querySelector("[data-insert-pad]");
  const body = panel.querySelector(".notes-body");
  const sizes = panel.querySelector(".notes-size");
  const [rows, columns] = sizes.querySelectorAll("select");
  for (const select of [rows, columns]) {
    for (let n = 1; n <= limit; n++) select.add(new Option(n, n));
    select.value = "2";
  }
  const insert = panel.querySelector("[data-insert]");
  const check = panel.querySelector("[data-check-notes]");
  const review = panel.querySelector(".notes-review");
  const status = panel.querySelector(".notes-status");
  const storageKey = () => storagePrefix + "." + JSON.stringify([game, scenario]);
  const padKey = () => storageKey() + ".drawings";
  const calculatorKey = () => storageKey() + ".calculator";
  function readDraft(key) {
    if (storageAvailable) {
      try { return JSON.parse(localStorage.getItem(key)) ?? memory.get(key); }
      catch { /* Fall back to the draft in this tab. */ }
    }
    return memory.get(key);
  }
  function storeDraft(key, value, empty, sync=true) {
    if (empty) memory.delete(key);
    else memory.set(key,value);
    try {
      if (empty) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    if (sync && game!==undefined && [storageKey(),padKey(),calculatorKey()].includes(key)) {
      files?.changed(snapshot());
    }
  }
  function persistPads() {
    storeDraft(padKey(),pads,!pads.length);
    padTools.querySelector("[data-pad-status]").textContent = storageAvailable ? "" : "Drawings are available in this tab until you reload.";
  }
  function renderPads() {
    padViews = new Map(pads.map((pad,index) => {
      const view = padViews.get(pad) ?? createGraphPad(pad,{
        save:persistPads,
        move:offset => movePad(pad,offset),
        clone:() => clonePad(pad),
        remove:() => {
          pads.splice(pads.indexOf(pad),1);
          persistPads();
          renderPads();
          insertPad.focus();
        }
      });
      view.setPosition(index+1,pads.length);
      return [pad,view];
    }));
    sketches.replaceChildren(...Array.from(padViews.values(),view => view.sketch));
  }
  function clonePad(pad) {
    const copy = {caption:pad.caption, edits:structuredClone(pad.edits)};
    pads.splice(pads.indexOf(pad)+1,0,copy);
    persistPads();
    renderPads();
    padViews.get(copy).sketch.querySelector("svg").focus();
  }
  function movePad(pad, offset) {
    const index = pads.indexOf(pad), destination = index + offset;
    if (destination < 0 || destination >= pads.length) return;
    [pads[index], pads[destination]] = [pads[destination], pads[index]];
    persistPads();
    renderPads();
    const {up, down, toggle} = padViews.get(pad);
    const control = offset < 0 ? up : down;
    (control.disabled ? toggle : control).focus();
  }
  insertPad.onclick = () => {
    pads.push({caption:"",edits:[]});
    persistPads();
    renderPads();
    sketches.lastElementChild.querySelector("svg").focus();
  };
  function clearReview() {
    pendingReview?.abort();
    pendingReview = undefined;
    check.disabled = false;
    review.hidden = true;
    review.textContent = "";
  }
  check.onclick = async () => {
    if (pendingReview) return;
    review.hidden = false;
    if (blocks.length === 1 && !blocks[0].trim()) {
      review.textContent = "Write a note or insert a table to review.";
      return;
    }
    const request = new AbortController();
    pendingReview = request;
    check.disabled = true;
    review.textContent = "Checking notes…";
    try {
      const reply = await reviewNotes(structuredClone(blocks), request.signal);
      if (pendingReview === request) review.textContent = reply;
    } catch (error) {
      if (pendingReview === request) review.textContent = error instanceof TypeError || error.name === "TimeoutError"
        ? "The tutor couldn’t review these notes. Try again." : error.message;
    } finally {
      if (pendingReview === request) { pendingReview = undefined; check.disabled = false; }
    }
  };
  function persist() {
    clearReview();
    const empty = blocks.length === 1 && blocks[0] === "";
    storeDraft(storageKey(),blocks,empty);
    status.textContent = storageAvailable ? "" : "Notes are available in this tab until you reload.";
  }

  function showSizes(show) {
    sizes.hidden = !show;
    insert.setAttribute("aria-expanded", String(show));
  }
  function show(open, focus = true) {
    picker.open = false;
    resetEmoji();
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    if (!open) showSizes(false);
    else if (mode === "Calculator") calculator.show(focus);
    else if (focus && mode === "Pad") insertPad.focus();
    else if (focus) {
      const first = body.querySelector("textarea");
      if (!first.value.trim()) first.focus();
      else body.querySelector(".note-preview")?.focus();
    }
  }
  toggle.onclick = () => show(panel.hidden);
  picker.onfocusout = event => { if (!picker.contains(event.relatedTarget)) picker.open = false; };
  picker.onkeydown = event => {
    if (event.key !== "Escape" || !picker.open) return;
    picker.open = false;
    picker.querySelector("summary").focus();
  };
  function setToolMode(nextMode) {
    mode = nextMode;
    toggle.textContent = mode;
    panel.setAttribute("aria-label",mode);
    noteTools.hidden = mode !== "Notes";
    padTools.hidden = mode !== "Pad";
    calculatorTools.hidden = mode !== "Calculator";
    if (mode !== "Notes") showSizes(false);
  }
  for (const choice of picker.querySelectorAll("button")) choice.onclick = () => {
    setToolMode(choice.textContent);
    show(true);
  };
  insert.onclick = () => {
    showSizes(sizes.hidden);
    if (!sizes.hidden) rows.focus();
  };
  panel.querySelector("[data-cancel]").onclick = () => { showSizes(false); insert.focus(); };
  panel.querySelector("[data-delete-all]").onclick = () => {
    blocks = [""];
    showSizes(false);
    commitEdit(0);
  };
  panel.querySelector("[data-add]").onclick = () => {
    const {block, offset} = insertionPoint;
    const text = blocks[block];
    const cells = Array.from({length:Number(rows.value)}, () => Array(Number(columns.value)).fill(""));
    blocks.splice(block, 1, text.slice(0, offset), cells, text.slice(offset));
    showSizes(false);
    commitEdit(block + 1, 0, 0);
  };

  function commitEdit(block, row, column) {
    persist();
    render();
    const part = body.children[block];
    const field = typeof blocks[block] === "string" ? part.querySelector("textarea") :
      part.querySelector("table").rows[row].cells[column].firstElementChild;
    field.hidden = false;
    field.focus();
    return field;
  }

  function tableBlock(grid, index) {
    const part = document.createElement("div");
    part.className = "notes-table-block";
    const table = document.createElement("table");
    table.setAttribute("aria-label", "Notes table " + ((index + 1) / 2));
    const inputs = [];
    let row = 0, column = 0;
    grid.forEach((values, r) => {
      const tr = table.insertRow();
      values.forEach((value, c) => {
        const input = document.createElement("input");
        input.type = "text";
        input.autocomplete = "off";
        input.value = value;
        input.setAttribute("aria-label", "Row " + (r + 1) + ", column " + (c + 1));
        input.oninput = () => { grid[r][c] = input.value; persist(); };
        input.onfocus = () => {
          table.querySelector("[data-current]")?.removeAttribute("data-current");
          input.dataset.current = "";
          row = r;
          column = c;
          insertionPoint = {block:index + 1, offset:0};
        };
        const position = inputs.push(input) - 1;
        bindTableCellKeys(input, inputs, position, values.length, () => {
          const next = inputs[position + 1] ?? body.children[index + 1].querySelector("textarea");
          next.hidden = false;
          next.focus();
        });
        tr.insertCell().append(input);
      });
    });
    const options = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = "Table options";
    const actions = document.createElement("div");
    actions.className = "notes-table-actions";
    options.append(summary, actions);
    function command(label, operation, disabled = false) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "subtle";
      button.textContent = label;
      button.disabled = disabled;
      button.onclick = operation;
      actions.append(button);
    }
    function deleteTable() {
      const offset = blocks[index - 1].length;
      blocks.splice(index - 1, 3, blocks[index - 1] + blocks[index + 1]);
      commitEdit(index - 1).setSelectionRange(offset, offset);
    }
    function insertRow(at) {
      grid.splice(at, 0, Array(grid[0].length).fill(""));
      commitEdit(index, at, column);
    }
    function insertColumn(at) {
      for (const values of grid) values.splice(at, 0, "");
      commitEdit(index, row, at);
    }
    command("Insert row above", () => insertRow(row), grid.length === limit);
    command("Insert row below", () => insertRow(row + 1), grid.length === limit);
    command("Insert column left", () => insertColumn(column), grid[0].length === limit);
    command("Insert column right", () => insertColumn(column + 1), grid[0].length === limit);
    command("Delete row", () => {
      if (grid.length === 1) return deleteTable();
      grid.splice(row, 1);
      commitEdit(index, Math.min(row, grid.length - 1), column);
    });
    command("Delete column", () => {
      if (grid[0].length === 1) return deleteTable();
      for (const values of grid) values.splice(column, 1);
      commitEdit(index, row, Math.min(column, grid[0].length - 1));
    });
    command("Clear table", () => {
      for (const values of grid) values.fill("");
      commitEdit(index, row, column);
    });
    command("Delete table", deleteTable);
    table.oncontextmenu = event => {
      const input = event.target.closest("input");
      if (!input) return;
      event.preventDefault();
      input.focus();
      options.open = true;
      actions.querySelector("button:enabled").focus();
    };
    part.append(table, options);
    return part;
  }

  function render() {
    insertionPoint = {block:blocks.length - 1, offset:blocks.at(-1).length};
    body.replaceChildren(...blocks.map((block, index) => {
      if (Array.isArray(block)) return tableBlock(block, index);
      const part = document.createElement("div");
      part.className = "notes-text-block";
      const field = document.createElement("textarea");
      field.rows = blocks.length === 1 ? 3 : 2;
      field.value = block;
      field.setAttribute("aria-label", "Freeform notes" + (index ? " after table " + (index / 2) : ""));
      // The mirror sizes the grid as text wraps. The final character also measures an empty last line.
      const mirror = document.createElement("div");
      mirror.setAttribute("aria-hidden", "true");
      const fitText = () => { mirror.textContent = field.value + "\u200b"; };
      fitText();
      const rememberCaret = () => { insertionPoint = {block:index, offset:field.selectionEnd}; };
      field.onblur = field.onfocus = rememberCaret;
      field.oninput = () => { blocks[index] = field.value; fitText(); rememberCaret(); persist(); };
      part.append(field, mirror);
      preview.then(module => {
        if (part.parentNode === body) module?.bindNotePreview(part, field, mirror);
      });
      return part;
    }));
  }

  const files=window.createScenarioFiles?.(panel);
  const snapshot=()=>({blocks,pads,scratch:readDraft(calculatorKey())||""});
  function loadNotebook({blocks:saved,pads:drawings,scratch},fromFile=false) {
    calculator.setScratch(scratch);
    const valid = Array.isArray(saved) && saved.length % 2 === 1 &&
      saved.every((part, index) => index % 2 === 0 ? typeof part === "string" :
        Array.isArray(part) && part.length >= 1 && part.length <= limit &&
        part.every(r => Array.isArray(r) && r.length >= 1 && r.length <= limit &&
          r.length === part[0].length && r.every(v => typeof v === "string")));
    blocks = valid ? saved : [""];
    pads = Array.isArray(drawings) ? drawings.filter(pad =>
      typeof pad?.caption === "string" && Array.isArray(pad.edits) && pad.edits.every(edit =>
        edit?.kind === "vertex" ? Number.isInteger(edit.id) && Number.isFinite(edit.x) && Number.isFinite(edit.y) :
        edit?.kind === "edge" ? Number.isInteger(edit.from) && Number.isInteger(edit.to) :
        edit?.kind === "delete-vertex" ? Number.isInteger(edit.id) :
        edit?.kind === "delete-edge" ? Number.isInteger(edit.edge) :
        edit?.kind === "label" && Number.isInteger(edit.id) && typeof edit.label === "string")) : [];
    if (fromFile) {
      storeDraft(storageKey(),blocks,blocks.length===1 && !blocks[0],false);
      storeDraft(padKey(),pads,!pads.length,false);
      storeDraft(calculatorKey(),scratch,!scratch,false);
    }
    render();
    renderPads();
  }
  function select(nextGame,nextScenario,nextStep) {
    if (game!==nextGame || scenario!==nextScenario || reviewStep!==nextStep) clearReview();
    reviewStep=nextStep;
    if (game===nextGame && scenario===nextScenario) return;
    calculator.clear();
    if (game!==nextGame) setToolMode("Notes");
    game=nextGame;
    scenario=nextScenario;
    show(false);
    loadNotebook({blocks:readDraft(storageKey()),pads:readDraft(padKey()),scratch:readDraft(calculatorKey())});
    files?.open(game,scenario,storageKey(),snapshot(),data=>loadNotebook(data,true));
  }
  return {
    select,
    startRound(nextGame=game,nextScenario=scenario,nextStep) {
      select(nextGame,nextScenario,nextStep);
      clearReview();
      calculator.clear();
      show(false);
    },
    panelState: () => ({mode, open: !panel.hidden, calculator: mode === "Calculator" ? calculator.panelState() : null}),
    restorePanel(saved) {
      if (!["Notes", "Pad", "Calculator"].includes(saved?.mode)) return;
      setToolMode(saved.mode);
      show(saved.open !== false, false);
      if (saved.mode === "Calculator" && saved.calculator) calculator.restorePanel(saved.calculator);
    },
    hasFocus: () => panel.contains(document.activeElement) || picker.contains(document.activeElement) || toggle === document.activeElement
  };
}
