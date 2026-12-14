import {checkStructured} from "./game-tools.mjs";

const correct = "Correct";
const recheck = "Recheck this entry";
const blank = value => value == null || String(value).trim() === "";
const trimLabel = value => typeof value === "string" ? value.trim() : value;
const numberMatches = (value, expected, tolerance = 0) =>
  checkStructured(value, {kind:"numbers", expected, tolerance}) === true;

function indexLabels(labels, normalizeLabel) {
  const index = new Map();
  for (const [position, rawLabel] of labels.entries()) {
    const label = normalizeLabel(rawLabel);
    index.set(label, index.has(label) ? -1 : position);
  }
  return index;
}

function readAxis(labels, expected, normalizeLabel) {
  const normalized = labels.map(normalizeLabel);
  const indices = indexLabels(normalized, value => value);
  const marks = normalized.map(label =>
    expected.has(label) && indices.get(label) >= 0 ? correct : recheck);
  return {indices, marks, complete:indices.size === expected.size && marks.every(mark => mark === correct)};
}

function square(cells, size) {
  return cells.length === size && cells.every(row => Array.isArray(row) && row.length === size);
}

/**
 * Grade one symmetric matrix. The expected key's axes both use expected.labels.
 * A blank off-diagonal key entry can use its reciprocal value. A blank or zero
 * diagonal key entry accepts blank or exact numeric zero.
 */
export function gradeSymmetricMatrix(
  {rowLabels, columnLabels, cells}, expected,
  {tolerance = 0, same = (value, key) => numberMatches(value, key, tolerance),
    acceptsDiagonal = value => blank(value) || numberMatches(value, 0),
    normalizeLabel = trimLabel} = {}
) {
  const labels = expected.labels.map(normalizeLabel);
  const keyLabels = new Set(labels);
  if (!labels.length || keyLabels.size !== labels.length || labels.some(blank) ||
      !square(expected.cells, labels.length)) {
    throw new TypeError("The answer key needs distinct non-empty labels and a square grid.");
  }

  const rows = readAxis(rowLabels, keyLabels, normalizeLabel);
  const columns = readAxis(columnLabels, keyLabels, normalizeLabel);
  const cellMarks = cells.map(row => row.map(() => recheck));
  let complete = rows.complete && columns.complete && square(cells, labels.length);
  const locate = (row, column) => [rows.indices.get(labels[row]), columns.indices.get(labels[column])];
  const valueAt = ([row, column]) => cells[row]?.[column];
  function mark([row, column], accepted) {
    if (cellMarks[row]?.[column] !== undefined) cellMarks[row][column] = accepted ? correct : recheck;
  }

  for (let row = 0; row < labels.length; row++) {
    const diagonal = locate(row, row);
    const key = expected.cells[row][row];
    const value = valueAt(diagonal);
    const optionalDiagonal = blank(key) || numberMatches(key, 0);
    const accepted = optionalDiagonal ? acceptsDiagonal(value, key, labels[row]) : !blank(value) && same(value, key);
    mark(diagonal, accepted);
    complete &&= accepted;

    for (let column = row + 1; column < labels.length; column++) {
      const directKey = expected.cells[row][column];
      const reciprocalKey = expected.cells[column][row];
      const distance = blank(directKey) ? reciprocalKey : directKey;
      if (blank(distance) || (!blank(directKey) && !blank(reciprocalKey) && !same(directKey, reciprocalKey))) {
        throw new TypeError("The answer key needs one consistent value for each off-diagonal pair.");
      }

      const direct = locate(row, column);
      const reciprocal = locate(column, row);
      const first = valueAt(direct);
      const second = valueAt(reciprocal);
      const firstMatches = !blank(first) && same(first, distance);
      const secondMatches = !blank(second) && same(second, distance);
      const agree = !(firstMatches && secondMatches) || same(first, second);
      const firstOK = agree && (firstMatches || (blank(first) && secondMatches));
      const secondOK = agree && (secondMatches || (blank(second) && firstMatches));
      mark(direct, firstOK);
      mark(reciprocal, secondOK);
      complete &&= firstOK && secondOK;
    }
  }

  return {complete, rowMarks:rows.marks, columnMarks:columns.marks, cellMarks};
}
