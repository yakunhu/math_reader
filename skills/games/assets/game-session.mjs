/*
 * Reusable two-phase game session. A saved state contains only progress and
 * stats keyed by stable scenario and step IDs. Expected answers remain in
 * `steps`, so render() cannot expose them before the relevant phase.
 */

import {checkStructured, followingPhases, readVerdict} from "./game-tools.mjs";

const clone = value => JSON.parse(JSON.stringify(value));

function requireSteps(steps) {
  if (!Array.isArray(steps) || steps.length === 0) throw new TypeError("steps must be a non-empty array");
  const ids = new Set();
  for (const step of steps) {
    if (!step || typeof step.id !== "string" || !step.id.trim()) throw new TypeError("each step needs a stable id");
    if (ids.has(step.id)) throw new TypeError("step ids must be unique");
    ids.add(step.id);
  }
}

function blankStep(step) {
  return {
    phase: step.resultOnly ? "result" : "action",
    actionFirstAttempted: false,
    resultFirstAttempted: false,
    actionCorrect: false,
    resultCorrect: false,
    actionRevealed: false,
    resultRevealed: false,
    settled: false,
    actionFeedback: "",
    resultFeedback: "",
    actionGuess: "",
    resultGuess: ""
  };
}

function blankStats() {
  return {
    actionFirst: 0,
    actionCorrect: 0,
    resultFirst: 0,
    resultCorrect: 0,
    actionReveals: 0,
    resultReveals: 0,
    steps: {}
  };
}

function blankStepStats() {
  return {
    actionFirst: 0,
    actionCorrect: 0,
    resultFirst: 0,
    resultCorrect: 0,
    actionReveals: 0,
    resultReveals: 0
  };
}

function completionSatisfied(steps, progress, completionPolicy) {
  if (completionPolicy === "verified-results") {
    const required = steps.filter(step => step.requiredForCompletion !== false);
    return required.length > 0 && required.every(step => progress[step.id].resultCorrect === true);
  }
  return progress[steps.at(-1).id].settled;
}

function normalizeState(scenarioId, steps, supplied, completionPolicy) {
  const candidate = supplied && typeof supplied === "object" ? clone(supplied) : {};
  const stepIds = steps.map(step => step.id);
  const sameScenario = !candidate.scenarioId || candidate.scenarioId === scenarioId;
  const sameSteps = !candidate.stepIds || (Array.isArray(candidate.stepIds) && candidate.stepIds.length === stepIds.length && candidate.stepIds.every((id, i) => id === stepIds[i]));
  const saved = sameScenario && sameSteps ? candidate : {};
  const valid = new Set(steps.map(step => step.id));
  const progress = {};
  for (const step of steps) {
    const old = saved.progress?.[step.id];
    progress[step.id] = {...blankStep(step), ...(old || {})};
    if (!progress[step.id].actionGuess) progress[step.id].actionGuess = old?.lastGuess || "";
    if (progress[step.id].settled) progress[step.id].phase = "settled";
    else if (step.resultOnly || old?.phase === "result" || progress[step.id].actionRevealed || (!old?.phase && progress[step.id].actionFirstAttempted)) progress[step.id].phase = "result";
    else progress[step.id].phase = "action";
  }
  const cursor = valid.has(saved.cursor) ? saved.cursor : steps[0].id;
  const stats = {...blankStats(), ...(saved.stats || {}), steps: {...(saved.stats?.steps || {})}};
  for (const step of steps) stats.steps[step.id] = {...blankStepStats(), ...(stats.steps[step.id] || {})};
  // The default policy preserves the existing replay badge. Verified-result
  // sessions require every result to have been accepted by Grade, so a legacy
  // reveal-only badge is not reused when that policy is first enabled.
  const savedPolicy = saved.completionPolicy;
  const earned = savedPolicy === completionPolicy || (completionPolicy !== "verified-results" && !savedPolicy)
    ? Boolean(saved.completed) : false;
  const completed = earned || completionSatisfied(steps, progress, completionPolicy);
  return {version: 1, scenarioId, stepIds, progress, stats, completed, completionPolicy, cursor};
}

function resultOf(value) {
  const verdict = readVerdict(value === true ? {correct:true} : value);
  return verdict ? {status:"graded", ...verdict} : {status:"unavailable", graded:false};
}

export function createSession({scenarioId, steps, state, save, completionPolicy = "last-step"} = {}) {
  if (typeof scenarioId !== "string" || !scenarioId.trim()) throw new TypeError("scenarioId is required");
  requireSteps(steps);
  const byId = new Map(steps.map(step => [step.id, step]));
  if (!["last-step", "verified-results"].includes(completionPolicy)) {
    throw new TypeError("completionPolicy must be last-step or verified-results");
  }
  let current = normalizeState(scenarioId, steps, state, completionPolicy);
  let generation = 0;
  const inflight = new Map();
  const drafts = new Map();
  let hintOpen = false;
  let progressFeedback = null;
  let mistakeHint = "";

  function persist() {
    if (typeof save === "function") save(clone(current));
  }

  function stepState(id = current.cursor) {
    return current.progress[id];
  }

  function updateCompletion() {
    current.completed ||= completionSatisfied(steps, current.progress, completionPolicy);
  }

  function render() {
    const step = byId.get(current.cursor);
    const status = stepState();
    const verdict = message => message.match(/^(Incorrect|Partially correct)\.\s*(.*)$/s);
    const actionNote = verdict(status.actionFeedback);
    const resultNote = verdict(status.resultFeedback);
    const action = status.phase === "action";
    const expected = action ? step.action : step.answer;
    const rule = action ? step.actionRule : step.resultRule;
    const rows = action ? step.actionRows : step.resultRows;
    const output = {
      scenarioId,
      stepId: step.id,
      phase: status.phase,
      hasPreviousStep: current.cursor !== steps[0].id,
      hasNextStep: current.cursor !== steps.at(-1).id,
      answerRows: rows ?? (checkStructured(expected, rule) === true ? 1 : 2),
      given: step.given ?? "",
      actionPrompt: step.actionPrompt || "What would you do next?",
      actionFeedback: actionNote ? actionNote[1] + "." : status.actionFeedback,
      resultFeedback: resultNote ? resultNote[1] + "." : status.resultFeedback,
      actionGuess: drafts.get(`${current.cursor}:action`) || status.actionGuess || "",
      resultGuess: drafts.get(`${current.cursor}:result`) || status.resultGuess || "",
      actionRevealed: status.actionRevealed,
      resultRevealed: status.resultRevealed,
      completed: current.completed,
      hintOpen, progressFeedback
    };
    output.aiFeedback = [status.resultFeedback ? resultNote?.[2] : actionNote?.[2], mistakeHint].filter(Boolean).join("\n");
    const feedbackPhase = status.resultFeedback ? "result" : "action";
    const feedbackRule = feedbackPhase === "action" ? step.actionRule : step.resultRule;
    if ((feedbackPhase === "action" ? actionNote : resultNote) && feedbackRule?.kind === "choice") {
      const submitted = feedbackPhase === "action" ? status.actionGuess : status.resultGuess;
      const options = feedbackPhase === "action" ? step.actionChoices : step.choices;
      const selected = options?.find(option => option?.value === submitted);
      output.feedbackRequest = {
        question: feedbackPhase === "action" ? output.actionPrompt : step.prompt,
        selectedText: selected?.label ?? submitted
      };
    }
    if (hintOpen) output.hint = step.hint || "Use the board as the current state and recall the next operation.";
    const board = (status.settled && step.resultView) || (status.phase === "result" && step.actionView) || step.view;
    if (board !== undefined) output.board = board;
    if (status.actionRevealed || status.phase === "result" || status.phase === "settled") {
      output.actionAnswer = step.action;
      output.resultPrompt = step.prompt;
    }
    if (status.resultRevealed || status.phase === "settled") output.resultAnswer = step.answer;
    return output;
  }

  function jump(stepId) {
    if (!byId.has(stepId)) throw new RangeError("unknown step: " + stepId);
    generation += 1;
    hintOpen = false;
    progressFeedback = null;
    mistakeHint = "";
    current.cursor = stepId;
    persist();
    return render();
  }

  function advance() {
    const index = steps.findIndex(step => step.id === current.cursor);
    return index < steps.length - 1 ? jump(steps[index + 1].id) : render();
  }

  function next() {
    return stepState().settled ? advance() : render();
  }

  function skipStep() {
    return stepState().settled ? render() : advance();
  }

  function reopenStep(id) {
    const {actionFirstAttempted,resultFirstAttempted} = stepState(id);
    current.progress[id] = {...blankStep(byId.get(id)), actionFirstAttempted, resultFirstAttempted};
    drafts.delete(id + ":action");
    drafts.delete(id + ":result");
    return jump(id);
  }

  function previousStep() {
    const index = steps.findIndex(step => step.id === current.cursor);
    return index > 0 ? reopenStep(steps[index - 1].id) : render();
  }

  function retryStep() {
    return stepState().settled ? reopenStep(current.cursor) : render();
  }

  function restart() {
    generation += 1;
    hintOpen = false;
    progressFeedback = null;
    mistakeHint = "";
    drafts.clear();
    for (const step of steps) current.progress[step.id] = blankStep(step);
    current.cursor = steps[0].id;
    // `completed` is earned history and intentionally survives a replay.
    persist();
    return render();
  }

  function recordFirst(kind, id, correct) {
    const item = current.progress[id];
    const stat = current.stats.steps[id];
    if (kind === "action") {
      if (item.actionFirstAttempted) return;
      item.actionFirstAttempted = true;
      current.stats.actionFirst += 1; stat.actionFirst += 1;
      if (correct) { current.stats.actionCorrect += 1; stat.actionCorrect += 1; }
    } else {
      if (item.resultFirstAttempted) return;
      item.resultFirstAttempted = true;
      current.stats.resultFirst += 1; stat.resultFirst += 1;
      if (correct) { current.stats.resultCorrect += 1; stat.resultCorrect += 1; }
    }
  }

  function revealAction() {
    const id = current.cursor, item = stepState(id);
    if (item.phase !== "action") return render();
    generation += 1;
    recordFirst("action", id, false);
    item.actionRevealed = true; item.actionFeedback = "Action revealed.";
    item.phase = "result";
    current.stats.actionReveals += 1; current.stats.steps[id].actionReveals += 1;
    persist();
    return render();
  }

  function revealResult() {
    const id = current.cursor, item = stepState(id);
    if (item.phase !== "result") return render();
    generation += 1;
    recordFirst("result", id, false);
    item.resultRevealed = true; item.settled = true; item.phase = "settled";
    item.resultFeedback = "Result revealed.";
    current.stats.resultReveals += 1; current.stats.steps[id].resultReveals += 1;
    updateCompletion(); persist();
    return render();
  }

  function creditCorrect(phase, id) {
    const item = stepState(id);
    if (item.phase !== phase) return;
    drafts.delete(`${id}:${phase}`);
    recordFirst(phase, id, true);
    if (phase === "action") {
      item.actionCorrect = true;
      item.actionFeedback = "Correct.";
      item.phase = "result";
    } else {
      item.resultCorrect = true;
      item.resultFeedback = "Correct.";
      item.settled = true;
      item.phase = "settled";
    }
  }

  function submit(kind, guess, grader) {
    if (kind !== "action" && kind !== "result") throw new TypeError("kind must be action or result");
    const id = current.cursor, item = stepState(id), step = byId.get(id);
    if ((kind === "action" && item.phase !== "action") || (kind === "result" && item.phase !== "result")) return render();
    if (typeof grader !== "function" || String(guess ?? "").trim() === "") return {...render(), status: "invalid", graded: false};
    const key = [generation, id, kind].join("\u001f");
    if (inflight.has(key)) return inflight.get(key);
    const requestGeneration = generation;
    progressFeedback = null;
    mistakeHint = "";
    drafts.set(`${id}:${kind}`, String(guess));
    const rule = kind === "action" ? step.actionRule : step.resultRule;
    const grading = rule?.kind === "choice"
      ? Promise.resolve({status:"graded", correct:checkStructured(guess, rule) === true, feedback:""})
      : Promise.resolve().then(() => grader({scenarioId, stepId: id, phase: kind, guess, step})).then(resultOf);
    const promise = grading.catch(() => ({status:"unavailable", graded:false})).then(outcome => {
      inflight.delete(key);
      if (requestGeneration !== generation || current.cursor !== id) return {status:"stale", graded:false, view:render()};
      if (outcome.status !== "graded") return { ...outcome, view:render() };
      const index = steps.indexOf(step);
      const following = followingPhases(steps, index, kind);
      const additional = outcome.additionalPhases ?? 0;
      const mistake = outcome.followingMistake;
      if (additional > following.length || (mistake?.offset ?? 0) > following.length) return {status:"unavailable", graded:false, view:render()};
      if (outcome.correct) {
        item[kind + "Guess"] = String(guess);
        creditCorrect(kind, id);
        const covered = following.slice(0, additional);
        for (const {step: later, phase} of covered) creditCorrect(phase, later.id);
        if (covered.length || mistake) {
          const next = following.slice(additional).find(({step: later, phase}) => stepState(later.id).phase === phase);
          current.cursor = (next?.step ?? covered.at(-1)?.step ?? step).id;
          hintOpen = false;
          const label = part => `Step ${part.stepNumber} (${part.phase})`;
          const items = [{step, stepNumber:index + 1, phase:kind}, ...covered].map(part =>
            `${label(part)} — Correct. ${part.phase === "action" ? part.step.action : part.step.prompt}`);
          if (mistake) {
            const wrong = following[mistake.offset - 1];
            items.push(`${label(wrong)} — Needs another try.`);
            mistakeHint = mistake.feedback;
            if (wrong === next && mistake.offset === additional + 1) recordFirst(wrong.phase, wrong.step.id, false);
          }
          progressFeedback = {message:mistake ? "Partially correct. Your answer to the original prompt was correct." : "Correct.", items};
        }
        updateCompletion();
        persist();
        return {...outcome, view:render()};
      }
      drafts.delete(`${id}:${kind}`);
      const label = outcome.partiallyCorrect ? "Partially correct." : "Incorrect.";
      const feedback = label + " " + outcome.feedback;
      if (kind === "action") {
        item.actionGuess = String(guess);
        recordFirst("action", id, false);
        item.actionFeedback = feedback;
        if (!step.requireAction) item.phase = "result";
      } else {
        item.resultGuess = String(guess);
        recordFirst("result", id, false);
        item.resultFeedback = feedback;
      }
      persist();
      return {...outcome, view:render()};
    });
    inflight.set(key, promise);
    return promise;
  }

  return {
    render,
    jump,
    jumpToStep: jump,
    next,
    previousStep,
    retryStep,
    skipStep,
    restart,
    revealAction,
    revealResult,
    toggleHint: () => { hintOpen = !hintOpen; return render(); },
    submitAction: (guess, grader) => submit("action", guess, grader),
    submitResult: (guess, grader) => submit("result", guess, grader),
    getState: () => clone(current),
    getStats: () => clone(current.stats),
    isComplete: () => current.completed,
    isAttemptComplete: () => completionSatisfied(steps, current.progress, completionPolicy)

  };
}
