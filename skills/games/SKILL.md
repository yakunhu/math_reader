---
name: games
description: Build or revise study games for next-step recall, accuracy tracking, or interactive equation study with Math Analyzer.
---

# Games

## Implementation and tests

When the user says "snippet," they mean the reusable code for the feature.
Before coding, list each applicable feature and its recipe link. Run `node <Games skill folder>/scripts/show-snippet.mjs <link-anchor>` for each recipe. Import the linked asset or copy the helper into the code the game runs. Test each feature through its actual control or grading path. Record the helper, test result, and any adapter in the handoff.
When changing a feature rule, update its linked code and behavior test in the same change. Run `node scripts/check-behavior.mjs`, then `node scripts/check-snippets.mjs --record` and `node scripts/check-snippets.mjs` before finishing. Add a short browser test for every applicable feature in each game.
[Snippet](references/recipes.md#maintain-snippet-coverage)

## Editable source links

Put an **Edit source** control in each game page’s UI at the bottom-left of the Arcade footer. It should open the corresponding editable file in Visual Studio Code through a local helper that runs only in the local Arcade. Keep it hidden when the helper is unavailable, and show a useful status message when opening fails. Do not expose local source paths or editor controls in a public deployment.
[Snippet](references/recipes.md#editable-source-links)

## Core game logic

### Course sources and documented steps

Transcripts are usually in the course repository. Lecture notes are usually on Google Drive.
When a reference file exists in the local repository, link its displayed title to that copy. For a reference available only in Google Drive, link the existing Drive file. Open each reference in a new tab in the Codex browser.
Link every cited deck title to its local preview and jump to the cited slide or section when available.
For a scenario based on a paper, include the paper and any method, code, dataset, or course source that supports the scenario in its source catalog. Link the source title and retain the exact section or page used.
[Snippet](references/recipes.md#source-locations)

Build the steps from the available slides, lecture notes, or transcripts, including intermediate decisions and changes the learner must make. If it is unclear which sources to use, ask the user.
Use the standard algorithm or a version taught in the course. Exclude fictional rule changes created for the To Do problems.
Use the same variable name for the same mathematical or conceptual role across all scenarios in a game or game category.
[Snippet](references/recipes.md#documented-steps)

When a game is based on documentation, display the source problem's exact prompt or instruction for the current step in the main view without requiring **Hint**. If the source prompt has multiple parts, show only the part relevant to the current step. Keep this source instruction separate from authored hints; do not replace it with a hint or inferred wording.
Place every instruction for the current step above its answer input, or directly above **Grade** when the step has no input.
[Snippet](references/recipes.md#documented-prompt-display)

In every full-sentence block of AI-written game or scenario text, **bold** key nouns, *italicize* key verbs, and underline key adjectives. Mark roughly 10% of the words in each block across all three styles combined. Apply this to prewritten and live instructions, explanations, feedback, tutor replies, and multiple-choice options.
Leave any sentence or text block of six words or fewer unmarked.
[Snippet](references/recipes.md#selective-prose-emphasis)

### Scenario coverage

When the documentation covers many cases, spread them across scenarios that increase in difficulty. During review, verify that the player practices every documented case.
[Snippet](references/recipes.md#case-coverage-and-difficulty)

## Modes

### Math Analyzer

Render each LaTeX equation on the left. Make every symbol selectable, including operators, punctuation and indices. Highlight all occurrences and explain the selection on the right using the text or standard notation.
In descriptions, make only words and phrases linked to equations clickable. Clicking one highlights the matching LaTeX symbols everywhere they appear. For example, clicking “history” in “that history” highlights hₜ.
Clicking away clears the selection and its highlights. Keep the selection while using the dictionary, Ask AI, notes or controls.
Drag across symbols to ask AI about the expression automatically. Silently copy clicks and drags as LaTeX. Allow targeted follow-ups and include the saved source, section, relevant text and current selection in every AI request.
Beside **Selected expression** or **Selected symbol**, add a dictionary icon. When enabled, clicking a word or dragging across a phrase in left-side paragraphs, right-side explanations, Ask AI replies or saved Chat replies asks AI to define it in context. Show the definition on the right below the explanation or reply and keep the math selected.
In **Abstract**, show symbolic equations only. In **Concrete**, show only worked examples on the left and update them from controls on the right.
Map every concrete number and operator by its role, even when values change or coincide. Show and define the corresponding abstract element on the right. Open linked equations in **Abstract** with that element highlighted.
In **Concrete**, give every occurrence of the same term one shared definition. Selecting any occurrence or its right-side input highlights the input and all occurrences on the left.
Below each description in Abstract and Concrete, list every applicable **Type**, including whether the element is a variable or function. A belief state can be a **Variable**, a **State** and a **Distribution**.
Visually link shared or expanded expressions, even across nonadjacent equations. Explain each transition in one or two sentences for a reader with one semester of graduate statistics.
Omit default category highlighting and color legends from equations.
Place each explanation directly below its equation’s **bold heading** and above the formula.
For example, equation 1.2 may expand one term in 1.1, and 1.5 may reuse the left-hand side of 1.1.
[Snippet](references/recipes.md#math-analyzer)

### Sandbox mode

Keep the overall purpose of the pipeline in mind. Create a toy example using 2–3 objects for each step. For each toy example, describe how many actual elements were used in the paper. Reduce it to its minimal understandable component while keeping the entire idea represented.
Lay out the whole chain of events on the left side, from A to Z. Number the steps and show them all at once, with each step in its own block.
For a scenario based on a paper, make sure it maps onto the paper’s procedure. Annotate each step with the exact section and Ctrl+F excerpt it is based on. Let me click on the annotation like a citation to see the details. If a step is a sandbox addition, note it.
Let me tune the levers and see their effect on other values. Prompt me to change a value at step A and propagate it all the way down to step Z, or from step J to step M. Make it clear at what stage each hand-set control comes into play and how it affects the final prediction.
Add an interpretation section that explains how the final scores are interpreted by the paper. Apply the [markup rule](references/recipes.md#selective-prose-emphasis).
[Snippet](references/recipes.md#sandbox-mode)

#### Compact dashboard

Keep the pipeline stages in one overview row. Put every tweakable control within reach and group all the affected metrics together so I can tweak a value and see the results without scrolling up and down. Highlight every value that changed with the last tweak. Hide lengthy descriptions and the subcalculations for each key metric by default. Let me click a stage or metric to pop them open.
[Snippet](references/recipes.md#compact-dashboard)

### Easy and Hard

Default to one step-by-step trace with optional hints. Add separate difficulty levels only when requested. Easy guides the learner through intermediate results. Hard combines steps and keeps the answer structure hidden while the player is solving. Provide on-request **Hint** in both modes. Keep **Show answer** available with **?** directly next to it. In Hard, the clarification chat may explain wording or notation, but must leave the solution method, answer structure, and result for the learner until they finish or click **Show answer**.
When the user requests separate levels, show Hard as a toggle outside the Scenarios dropdown. The dropdown lists the same scenarios in both modes.
Default to **Easy** when the player has no saved difficulty for that game.
Build new games in **Easy** mode by default.
Keep shared tables, controls, and other features in the same layout and position in Easy and Hard whenever possible.
When a user requests a change in Easy or Hard, apply it to both modes whenever it fits both. Honor an explicit “Easy only” or “Hard only” request. Ask for clarification if you’re unsure whether the change applies to both.
Open each Easy step at its concrete question or input by default, including in Interactive. Use a **What would you do next?** gate only when explicitly requested.
In Easy mode for non-interactive games, replace each Hard-mode short-answer step with a multiple-choice question. Keep the same concept, givens, and correct answer. Use believable wrong answer choices that you can rule out using your lecture notes. Preserve the short-answer step in Hard. Do not apply this conversion to interactive boards, tables, matrices, or other structured entry steps.
[Snippet](references/recipes.md#difficulty-levels)

### Interactive and text entry

When a game offers an interactive mode, open it by default.
When an interactive version is requested, keep text entry and add a mode toggle outside the Scenarios dropdown. Keep the same scenarios in the same order. In Interactive, default to the action prompt “What would you do next?” and keep learner-editable board controls hidden until the action is accepted or explicitly revealed. Keep givens and noninteractive instructions visible. In Easy, open the interactive element directly by default. Use the action gate if the user explicitly requests it. Keep progress separate by mode and play through every scenario using the interactive controls.
[Snippet](references/recipes.md#interactive-and-text-entry)

#### Game Mode: Sequences

Choose the mode by the work the learner submits. Use Sequences when the learner makes ordered changes to a shared state, even if it is shown in a table. Use Tables when the learner fills cells that can be graded independently. Apply only the chosen mode's grading rules to the exercise.
Define one correct board state after each step, including the final step. Grade the submitted board against those states to determine which steps are complete.
For sequences of interactive actions, grade the submitted board state. Accept the furthest matching checkpoint in the current exercise, credit and list the steps it covers, and immediately open the first unfinished step. Preserve earlier credit supported by the board when a later result is incomplete or incorrect.
When **Grade** matches a correct state, show green feedback, including for intermediate states. Use “[Action] is correct.” for one action and “[Action], [action], [action] are correct.” for multiple actions.
List only accepted actions completed since the previous **Grade**, or since the start on the first check.
When **Grade** finds an error in a sequence, restore the board just before the first incorrect action.
Keep verified moves and valid partial edits before that error and discard subsequent edits. Use only actions the learner actually took. For mixed submissions, show yellow feedback using “Correct was [actions]. However, [actions] are not correct. Game state reset to before the first incorrect action.” If no correct action precedes the error, show red feedback naming only the first incorrect action, using “[Action] is incorrect. Game state reset to before the incorrect action.” Adjust singular and plural wording as needed and omit move numbers from interactive feedback.
Add an **Undo** button to every sequence game to reverse the most recent edit.
In Sequence games, **Show answer** applies and explains only the current step’s expected change.
For interactive controls, show “Correct move: [action]” after **Show answer**, “Skipped move: [action]” after **Skip step**, and “Move undone: [action]” after **Prev step** or **Undo**. Show answer and Skip step name the current expected action, Prev names the step it reopens, and Undo names the actual edit it reverses.
Example. After a red-black insertion with a red parent and a red uncle, accept recoloring both black while leaving their grandparent black when it is the root. This produces the same final tree as temporarily coloring the root red and then restoring it to black.
[Snippet](references/recipes.md#sequences)

#### Finish for sequences and variable-length tables

For sequence games and fill-in tables whose learner can add or remove rows, provide a **Finish** button. It awaits the same grading as **Grade**, then checks whether the submitted board or table matches the final expected state. Show **Next Scenario** only after that final-state check succeeds. If it fails, keep the same feedback, cell marks, saved entries, and partial-credit or rollback behavior as **Grade**.
[Snippet](references/recipes.md#finish-button)

#### Game Mode: Tables

For a request that only names Dijkstra's algorithm, default to a distance table. Let the learner enter cells in any order, even when the algorithm computes their answers in a particular order. If it's not clear whether the learner should submit a sequence of actions or fill in a table, ask before starting.
Define one correct state for each fill-in exercise, including tables and matrices. Compare each entry independently against that state to determine partial or full correctness, and keep the learner’s values in place.
For fill-ins in either mode, grade each cell, including editable row and column headers. **Grade** marks missing or wrong entries red and leaves the learner’s entries in place. Where no value is required, mark a blank or an accepted placeholder green, such as a blank or 0 on a distance-matrix diagonal. **Show answer** fills the expected answer into missing or wrong editable entries and labels those entries **Answer revealed**. Keep entries already marked **Correct** unchanged. For an end-only check, wait for the final submission.
Show placeholders such as **Row 1** and **Column 1** for empty editable headers. Leave empty data cells visually blank with accessible labels.
[Snippet](references/recipes.md#multi-entry-feedback)

For symmetric matrices, grade by row and column labels in either order. Accept a distance entered in either half, require both values to agree when both are filled, and leave the draft unchanged.
[Snippet](references/recipes.md#symmetric-matrix-grading)

In Hard mode, ask the learner to describe the exact rows, columns, and what each cell represents before showing an interactive table they will fill in. Keep it hidden until the description is correct or the learner chooses **Show answer**. Repeat on restart. Easy mode opens the table directly unless a description gate is explicitly requested.
[Snippet](references/recipes.md#table-setup-recall)

### Tree & graph construction games

When learners need to construct a tree or graph, start with an empty canvas. Let them place labeled vertices and draw edges between them. Preserve their layout as they work, and grade the connections independently of where they placed each vertex.
[Snippet](references/recipes.md#tree-and-graph-construction-games)

### Saved mode selections

Save each game’s selected modes and restore them when the player returns, including after a reload.
[Snippet](references/recipes.md#game-mode-persistence)

## Grading and feedback

### Parser and AI grading

**Grade** and **Show answer** share the verdict for each unchanged entry, including entries either button marked or revealed as correct. Use the AI fallback only for new or edited wording the game doesn’t recognize.
For **multiple-choice**, Grade compares each selected choice with the stored answer immediately and locally for both correct and wrong choices. Never send a multiple-choice submission to AI for grading or Regrade. Parse fractions and decimals locally. Grade clearly correct and incorrect numbers locally, using AI only when the response needs interpretation. For other structured answers, accept parser matches immediately and send parser misses and every free-text guess, including short phrases, to AI. If AI accepts the guess, mark it correct. If AI is unavailable, leave the guess ungraded for retry.
Display **Correct** in green, **Partially correct** in yellow, and **Incorrect** in red.
When AI feedback is available, place **Show feedback** immediately to the right of **Partially correct** or **Incorrect**. Open a separate panel with the prefix **AI feedback:** only when the learner clicks the button.
In **AI feedback**, list only the incorrect parts of the submitted answer, with one bullet per issue. Omit correct parts, praise, and omissions.
Keep **Correct** on one non-wrapping row with **Why?**; keep **Partially correct** or **Incorrect** on one non-wrapping row with applicable **Show feedback** and non-multiple-choice **Regrade**. Place expanded feedback or rationale below the row.
Hide **Regrade** for multiple-choice questions. When the learner clicks **Show feedback**, send the question and the full text of the choice they submitted to the model for an explanation. Keep the local grade unchanged.
Credit the prompted action or result and each consecutive later part the learner answers correctly. Update the board and list each credited action or result by step instead of showing just a count.
If the prompted answer is correct but a later answer is wrong, show **Partially correct**. Confirm what was correct, identify the first mistake by step and part, and resume there or at an earlier unanswered part.
For **Partially correct** or **Incorrect** non-multiple-choice submissions, place a **Regrade** button beside **Show feedback**. On click, send the exact original submitted answer or board, original grade and feedback, question, relevant givens, acceptable answers, and grading criteria to **Astra Extra High** for an independent review of meaning and reasoning, including valid alternatives. Apply a successful review to that same submission at most once; do not make a duplicate grading attempt. If the review fails, preserve the draft and original verdict and leave the submission unchanged.
While pending, keep **Regrade** disabled and immediately show a live status message exactly **Re-grading answer with a strong model...** beside it until the request completes.
[Snippet](references/recipes.md#grading-and-ai-feedback)

When an answer is fully correct, place a **Why?** button directly beside **Correct**. Open a rationale without changing the grade, progress, or stats. Use a stored, step-specific explanation for multiple-choice, numeric, label, table, and other structured answers. For a sentence or other free-text answer accepted by AI, request an AI rationale that refers to the learner's response and the criterion it satisfied, up to four sentences. Show **Generating rationale...** while that request runs and leave **Correct** visible if the rationale is unavailable.
When a correct answer’s stored **Why?** rationale is open, show **AI Explain** beside it; request an explanation only on click using the question, accepted answer, and stored rationale at roughly two to three times its length, without changing grade or progress.
[Snippet](references/recipes.md#correct-answer-rationale)

## Help and tools

### Hint and step prompts

Show only the essential inputs and state, such as “Insert 9,” and the current question. Put instructions, formulas, reminders, and details already readable from the board behind a **Hint** button. Open hints only on request and close them on each new step.
For AI feedback on partly graded work, review the learner’s current entries, grade marks, and unfinished work. Build on correct work and guide them toward completion while keeping the answers hidden. Give one sentence for a small correction and up to four when more work remains. Leave grades and progress untouched.
Use action and result prompts to ask what the learner should decide or enter. Put how to get there, including any counter or intermediate choice they must work out, behind **Hint**. Keep the same boundary when displaying the intended action above the result question.
Ask for the action, then ask for its result if the learner has yet to supply it. Show the intended action after the guess. For a setup drawing, first ask what to draw and show the working board after the action is accepted or revealed.
Use **Grade** to submit the current guess or board state and **Show answer** to reveal its expected action or result in every game and mode. Display the revealed helper text in a neutral gray panel immediately below the Hint area, in the normal page flow.
[Snippet](references/recipes.md#action-and-result)

### Ask tutor

Add a visible **?** button directly after the **Show answer** control in every game and every mode, including Hard. Clicking it opens a clarification box with **Ask Sol** and **Ask Astra**. **Ask Sol** is the default submission and uses GPT-6.2 Sol with low reasoning. **Ask Astra** uses GPT-6.3 Astra with extra-high reasoning (`xhigh`). Display the agent's response immediately above or below the box, choosing the clearer placement for the layout.
In the clarification box, Enter or Return submits to **Ask Sol**. Shift+Enter inserts a new line without submitting. Clicking either button uses the active question, current view, and current draft.
Add **Compress** to AI explanations. On each click, ask the same tutor to rewrite the current explanation in 40–60% of its current word count.
At question-send time, pass the learner’s current answer-box draft, table dimensions and positioned filled or blank cells, and current choices and moves from other interactive features to the selected tutor. Use that state in the reply without grading the answer or changing game progress.
For **Ask Sol** and **Ask Astra**, attach the displayed course figures as images with their captions or alt text. When the learner names a figure, have the tutor inspect it first, even when the open exercise asks about something else.
[Snippet](references/recipes.md#clarification-chat)

Add **Show sources** inside the **?** menu. While authoring each documented question, populate that step’s `sources` with the supporting paper, section, exact Ctrl+F phrase, short excerpt or screenshot, link, and a basis label. Preserve the source, show only active-step evidence, and state plainly when no source is saved. A source list can include a paper, a local slide, a method or code page, and a clearly labeled authored illustration.
[Snippet](references/recipes.md#step-excerpts)

## Annotations

When applicable, use an optional provenance annotation format for each substantive step. A clickable citation marker opens a panel or dialog with `sourceId`, title, link, section or page, exact short `findText` text for Ctrl+F, a quote or screenshot reference, and a `basis` such as `paper`, `course`, or `authored-illustration`. Label steps without source evidence as authored illustrations or unsupported extensions.
[Snippet](references/recipes.md#annotations)

When opened, an annotation should distinguish source-backed claims from teaching additions, link to the source, and offer **Add to Ask**. Keep selected evidence until the learner removes it or starts a fresh question, and pass its title, link, section, find phrase, and excerpt or document text with the current game state.
[Snippet](references/recipes.md#annotation-source-attachment)

## Interpretation

For a paper-based prediction game, add an interpretation block near the final output. Explain what the score represents, which label or measurement trained it, and how the authors use it. State that independent outputs need not sum to one and may equal one by chance. Do not call a score calibrated unless the source evaluates calibration. Mark toy controls, alternate scoring rules, manual activity settings, and other additions as authored what-if controls.
[Snippet](references/recipes.md#interpretation-panel)

### Show answer

Keep the current step visible after **Show answer** and replace that button with **Continue**. Advance exactly one step when the learner selects **Continue**, then restore **Show answer**.
When the learner clicks **Show answer**, preserve entries already marked **Correct**. Fill the expected answer into each missing or wrong editable input, table cell, or header, and label that field **Answer revealed** instead of **Correct**. Keep choices and non-editable controls unchanged. Show the expected answer in a separate read-only reveal panel. Make it detailed enough to answer the prompt. For quantitative prompts, name the specific values and what they represent with a plain English explanation. Show **Generating AI feedback...** where the explanation will appear and ask AI to explain the missed or incorrect parts in one to four sentences.
[Snippet](references/recipes.md#show-answer-feedback)

### Notes

Add a hidden-by-default **Notes** control directly next to **?** in every game and mode. It opens a reusable notepad for freeform text and editable tables up to 5×5. Let the player insert, resize, and delete tables, with the same keyboard cell navigation used by interactive tables.
Autosave notes permanently by game and scenario. Restore them across modes, restarts, replays and sessions. Clear them only when the learner explicitly deletes them.
Render Markdown and LaTeX in all notes, including Hu and Chat. Click to edit the original markup. Restore formatting on blur or Escape.
Under **Table options**, **Clear table** empties that table’s cells while keeping its rows and columns. Beside **Insert table**, **Delete all** removes all text and tables from the current scenario’s notes.
The Notes writing area expands to show all its text without an internal scrollbar.
Place an emoji icon to the left of **Insert table**. Clicking it opens a menu with only ✅ and 🟡 over **Insert table** and **Delete all**. Choosing an emoji copies it to the clipboard and immediately closes the menu. Show **Copied** as text with no background shape. Float it up from the chosen emoji and fade it out. With reduced motion, fade it out in place.
Add **Check notes** to the Notes toolbar. On click, have AI review the notes against the current problem, including table dimensions, cell positions, and blank cells. Show what is correct or needs revision and what to do next.
[Snippet](references/recipes.md#notes-notepad)

Use the **Notes** dropdown to switch between **Notes** and **Pad**. In Pad, **Insert pad** adds a square sketch for drawing and labeling vertices and connecting them with edges. Give each sketch a short editable caption beneath it. Keep drawings with the scenario’s notes.
Select an existing vertex in **Add vertex** or **Label vertex** mode to edit its prefilled label.
Choose **Delete** and select an edge or vertex to remove it. Deleting a vertex also removes its attached edges. **Undo** restores the deletion.
Choose **Clone pad** to copy its caption and drawing into an independently editable pad directly below the original.
Keep the caption field visible and editable when a pad is collapsed.
[Snippet](references/recipes.md#notes-drawing-pad)

Include **Calculator** in the **Notes** and **Pad** dropdown. Start **Numbers** blank. Use **Shift+Enter** for a new line. Use **Enter** or **Compute** beside the heading to evaluate each nonblank line and show its own result.
Add an **Intermediate values** box at the bottom. Open blank drafts at two visible lines. Grow as Enter adds lines up to ten, then scroll inside the box. Keep its contents with the scenario’s notes.
Automatically copy the result of a successful single-line calculation. Leave the clipboard untouched whenever Numbers contains a line break.
Put **History** beside **Compute**. Show the five latest successful expressions and results, newest first, counting each successful line separately. Keep history across scenarios, restarts, and reloads.
Accept typed or pasted arithmetic expressions, including `log2(...)`, `log10(...)`, `ln(...)`, and powers such as `2^3`.
Support implicit multiplication such as `2(3+4)`, `(2+3)(4-1)`, and `2log2(8)`.
Show the error for each invalid line and automatically ask AI to explain the first error beneath the results.
[Snippet](references/recipes.md#scratch-calculator)

## Navigation

### Scenario and subskill controls

When a game has multiple problems, let players choose among them from a dropdown labeled **Scenarios**.
Make the scenario title itself the dropdown, with a down arrow immediately after the title.
[Snippet](references/recipes.md#scenario-dropdown)

Call each repository's game collection its **Arcade**. For a new Arcade, reuse the canonical shell assets in the linked recipe. Update that template whenever applying a requested Arcade UI change. Keep desktop board and controls in independently scrolling columns. On narrow or short touch views, stack the panes and use document scrolling.
Preserve vertical scroll when ordinary buttons, selects, or tools rerender, including **Grade**, **Next**, **Retry**, and navigation controls, in every active desktop pane and the mobile document. Use the shared scroll guard and `{preventScroll:true}` for programmatic focus. Explicit hash jump links must still move the page.
On refresh, reopen the study panels that were open in the same tab, including Notes, Pad, Calculator, History, Ask AI, Hint, and source excerpts. Reuse available drafts and replies. Send new AI requests only on an explicit action.
When switching games, save the outgoing game. On return, restore its last scenario, mode, step, draft, and open study panels.
[Snippet](references/recipes.md#arcade-shell)

Put a search icon beside the Scenarios dropdown in place of the completion count. Clicking it opens a field for describing a case in the current game.
Jump to the relevant step in the first matching unfinished scenario in dropdown order. If every match is completed, open the first completed match. Use completion for the active mode.
If the case search parser finds no matches, use AI to check the current game's cases before reporting that no match was found.
[Snippet](references/recipes.md#scenario-case-search)

Add a **New problem** generator only when the user requests one. Its button creates a fresh instance of the same exercise and updates the givens, intermediate results, and answer checks to match.
[Snippet](references/recipes.md#optional-new-problem)

When a game has subskills, put them in a dropdown under the main game.
[Snippet](references/recipes.md#subskill-dropdown)

### Step controls

In every game and mode, show **Step 1 of N**, **Prev step**, **Skip step**, and **Restart** in the same step bar.
Let **Skip step** advance from an unanswered action or result in one click. On the last step, open the next scenario when available. Save the new position, supply the givens needed at the destination, and give no credit for skipped work.
Place **Restart** immediately after **Skip step**. It returns the current scenario and mode to Step 1 and stays available when **Skip step** is hidden.
On Restart or replay, reshuffle each multiple-choice question so its options appear in a different order. Keep choice IDs and answers intact, and save the order for revisits and refresh.
[Snippet](references/recipes.md#skip-and-resume)

Add a **Prev step** button that reopens the previous step in its unanswered state. Keep recorded first attempts and scenario completion.
[Snippet](references/recipes.md#previous-step)

When **Next step** or **Next Scenario** appears after grading or revealing an answer, replace **Grade** with **Retry**. Clear the answers and feedback for the current step and restore **Grade**. On **Next Scenario**, reopen the final step of the same scenario. Keep earlier work, completion history, and first-attempt records.
When the control says **Retry**, give it the same color as the **Notes** button. When it says **Grade**, preserve the original **Grade** color.
[Snippet](references/recipes.md#retry-step)

### Keyboard shortcuts

In every answer box, including free text and data entry, Enter or Return submits the current guess for checking. Shift+Enter inserts a new line.
Show two lines by default for free-text prompts, including action guesses and sentence answers. Use more lines when the answer format needs them.
[Snippet](references/recipes.md#answer-box-keyboard)

When **Next step** is available, Enter or Return advances to the next step.
[Snippet](references/recipes.md#next-step-keyboard)

In interactive tables and matrices, make each editable cell a native tab stop so Tab focuses the next input for immediate typing. Leave Tab and Shift+Tab unhandled so they traverse the grid and leave it naturally. Use arrow keys to move within the grid.
In an answer-table cell, Enter or Return commits the current entry and triggers **Grade** once.
[Snippet](references/recipes.md#keyboard-cell-navigation)

## Progress and stats

Mark a scenario completed as soon as the learner finishes its last step, even if they skipped earlier steps. Append ✅ to completed scenario names in the picker and keep the checkmark across replays. Record verified correctness and reveals separately for each step. For a construction exercise that requires verified work, opt into `completionPolicy: "verified-results"` so every required result must be accepted by **Grade**. Mark setup-only steps with `requiredForCompletion: false` when they should not gate verified construction credit. **Show answer** and **Skip step** preserve the draft and award no verification credit. **Finish** can earn credit through the same grading as **Grade**.
After the last step is complete, show **Next Scenario** if another scenario follows in the dropdown. Clicking it opens that scenario.
Reopening a finished scenario starts a fresh attempt at Step 1. Keep its completion mark, statistics, and notes. Resume an unfinished attempt where it left off. Refresh keeps the current view.
[Snippet](references/recipes.md#scenario-completion)

Keep a small **Stats** tab with overall first-try accuracy and a breakdown by step. Count each first attempt once, regardless of retries. Track reveals separately and give them no accuracy credit. Save the counts between sessions.
Omit points and streaks from the interface and from saved progress.
[Snippet](references/recipes.md#statistics-and-persistence)

## Review

Play through each scenario against those sources. Fix any documented step the game skips, performs for the learner, or puts out of order.
[Snippet](references/recipes.md#review-against-the-sources)

Check both action and result screens for clues to the method, including in the intended action shown above the result. Verify that Hint opens without giving away the current answer or changing progress.
[Snippet](references/recipes.md#review-every-action-screen)

## Disregard

<!-- DISABLED for now | In every mode, label the picker **Step**, list **Step 1**, **Step 2**, and so on, and show progress as **Step 1 of N**. -->
<!-- DISABLED for now | Selecting a step in the **Step** dropdown takes the player there immediately. Provide the givens they need, preserve their round progress, and leave skipped guesses out of the stats. -->
