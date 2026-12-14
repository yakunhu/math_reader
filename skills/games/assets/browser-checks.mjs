import assert from "node:assert/strict";

export async function checkActionScreen({heading, input, hint, hintButton, result, reveal, given}, expectedGiven, expectedHeading = "What would you do next?") {
  await heading.waitFor({state: "visible"});
  assert.equal(await heading.innerText(), expectedHeading);
  assert.equal(await input.isVisible(), true, "The action guess is open");
  assert.equal(await hint.isVisible(), false, "The hint stays hidden before the action guess");
  const draft = await input.inputValue();
  await hintButton.click();
  assert.equal(await hint.isVisible(), true);
  assert.equal(await input.inputValue(), draft);
  assert.equal(await result.isVisible(), false, "Opening a hint leaves the action unanswered");
  await hintButton.click();
  assert.equal(await result.isVisible(), false, "The concrete result stays hidden");
  assert.equal(await reveal.isVisible(), false, "The result reveal stays hidden");
  if (expectedGiven !== undefined) assert.match(await given.innerText(), expectedGiven);
}

export async function checkScenarioPicker(picker, {current, other, open, title = picker.locator("option:checked"), expectedTitle}) {
  assert.equal(await picker.inputValue(), current);
  await open(other);
  assert.equal(await picker.inputValue(), other);
  assert.match(await title.innerText(), expectedTitle);
  await open(current);
  assert.equal(await picker.inputValue(), current);
}

export async function checkAnswerKeyboard(input, guess, checkSubmitted) {
  await input.fill(guess);
  await input.press("End");
  await input.press("Shift+Enter");
  assert.equal(await input.inputValue(), guess + "\n");
  await input.press("Enter");
  await checkSubmitted();
}

export async function checkNextStepKeyboard(next, otherControl, currentStep, nextStep) {
  const original = await currentStep.innerText();
  await otherControl.press("Enter");
  assert.equal(await currentStep.innerText(), original, "Enter on another control must not advance");
  await next.press("Enter");
  assert.match(await currentStep.innerText(), nextStep);
}

export async function checkSkipAndResume({advance, back, input, reload, checkGivens}) {
  await input.fill("My first-step draft");
  await advance();
  await checkGivens();
  await reload();
  await checkGivens();
  await back();
  assert.equal(await input.inputValue(), "");
}

export async function checkCompletionHistory({jumpToLast, nameAction, submitWrong, submitCorrect, mark, reload, replay}) {
  const assertMark = async expected => assert.equal(await mark(), expected);
  await jumpToLast();
  await assertMark(false);
  await nameAction();
  await assertMark(false);
  await submitWrong();
  await assertMark(false);
  await submitCorrect();
  await assertMark(true);
  await reload();
  await assertMark(true);
  await replay();
  await assertMark(true);
}

export async function checkStatsPersistence({readStats, reload, expected}) {
  assert.deepEqual(await readStats(), expected);
  await reload();
  assert.deepEqual(await readStats(), expected);
}

