// Handle grading before a board's own Enter handler or a native form submit.
function bindTableGradeKey(root, isAnswerCell, grade) {
  root.addEventListener("keydown", event => {
    if (event.key !== "Enter" || event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || !isAnswerCell(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) grade(event.target);
  }, true);
}

// Native Tab order, editable caret movement, and row-to-row arrows for text grids.
function bindTableCellKeys(input, cells, index, columns, activate, firstGridCell = 0) {
  input.tabIndex = 0;
  input.addEventListener("keydown", event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const key = event.key;
    if (key === "Enter") {
      event.preventDefault();
      activate();
      return;
    }
    const horizontal = key === "ArrowLeft" || key === "ArrowRight";
    if (horizontal) {
      const boundary = key === "ArrowLeft" ? 0 : input.value.length;
      if (input.selectionStart !== boundary || input.selectionEnd !== boundary) return;
      if (key === "ArrowLeft" && index === firstGridCell) return;
    }
    const offset = {ArrowUp:-columns, ArrowDown:columns, ArrowLeft:-1, ArrowRight:1}[key];
    if (offset === undefined) return;
    const target = cells[index + offset];
    if (!target) return;
    event.preventDefault();
    target.focus();
    if (horizontal) {
      const caret = key === "ArrowLeft" ? target.value.length : 0;
      target.setSelectionRange(caret, caret);
    } else target.select();
  });
}
