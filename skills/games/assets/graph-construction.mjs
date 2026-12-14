// Adapted from Tree Lab's UPGMA drawing controls. The exercise owns grading.
const labelButton = (text, tool) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.dataset.tool = tool;
  return button;
};

export function graphPoint(clientX, clientY, bounds) {
  const percent = (value, size) => Math.max(7,Math.min(93,100 * value / size));
  return [percent(clientX - bounds.left,bounds.width),percent(clientY - bounds.top,bounds.height)];
}

export function nextGraphPoint(points) {
  const grid = [20,40,60,80];
  return grid.flatMap(y => grid.map(x => [x,y])).find(([x,y]) =>
    Object.values(points).every(([a,b]) => Math.hypot(x-a,y-b) >= 15));
}

export function toggleConstructionEdge(edges, from, to) {
  const index = edges.findIndex(([a,b]) => (a === from && b === to) || (a === to && b === from));
  return index < 0
    ? {edges:[...edges,[from,to]], added:true}
    : {edges:edges.filter((_,i) => i !== index), added:false};
}

export function mountGraphConstruction(canvas, {place, remove, resetSelection}) {
  const controls = document.createElement("div");
  controls.className = "graph-construction-tools";
  controls.setAttribute("role","group");
  controls.setAttribute("aria-label","Drawing tools");
  const label = document.createElement("select");
  label.setAttribute("aria-label","Drawing vertex label");
  const buttons = [labelButton("Place vertex","place"),labelButton("Draw edge","edge"),labelButton("Remove vertex","remove")];
  const instruction = document.createElement("p");
  instruction.className = "support";
  controls.append(label,...buttons,instruction);
  let tool = "place", context, view;

  function updateControls() {
    const tips = {place:"Choose a label, then click the canvas to place or move it.",
      edge:"Select two vertices to draw an edge. Select the same pair again to remove it.",
      remove:"Select a vertex with no edges to remove it."};
    for (const button of buttons) button.setAttribute("aria-pressed",String(button.dataset.tool === tool));
    canvas.tabIndex = view?.active && !view.locked && tool === "place" ? 0 : -1;
    instruction.textContent = tips[tool];
  }

  function setTool(next) {
    if (tool !== next) resetSelection();
    tool = next;
    updateControls();
  }
  for (const button of buttons) button.onclick = () => setTool(button.dataset.tool);
  label.onchange = () => setTool("place");

  function placeAt(event, point) {
    if (event.target !== canvas || !view?.active || view.locked || tool !== "place" || !label.value) return;
    event.preventDefault();
    place(label.value,point());
  }
  canvas.addEventListener("click",event => placeAt(event,() => graphPoint(event.clientX,event.clientY,canvas.getBoundingClientRect())));
  canvas.addEventListener("keydown",event => {
    if (event.key === "Enter" || event.key === " ") placeAt(event,() => nextGraphPoint(view.points));
  });

  return {
    controls,
    render(next) {
      view = next;
      if (context !== next.key) {
        context = next.key;
        label.replaceChildren(new Option("Vertex label",""),...next.labels.map(value => new Option(String(value),String(value))));
        tool = Object.keys(next.points).length ? "edge" : "place";
      }
      controls.hidden = !next.active || next.locked;
      updateControls();
    },
    activate(vertex) {
      if (!view?.active || tool === "edge") return true;
      if (tool === "remove") remove(vertex);
      return false;
    },
    focus() {
      if (view?.active && !view.locked && tool === "place") {
        label.focus({preventScroll:true});
        return true;
      }
      return false;
    }
  };
}
