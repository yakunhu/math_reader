# Math Reader

[**Open the Vercel demo**](https://math-reader-gamma.vercel.app) · [Download ZIP](https://github.com/yakunhu/math_reader/archive/refs/heads/main.zip) · [Games skill](skills/games/SKILL.md)

Read an equation, see what each symbol means, then change a number and watch what happens.

**RL Murphy ’25** turns sections 1.1.1–1.2.6 of Kevin P. Murphy’s [*Reinforcement Learning: An Overview*](https://arxiv.org/pdf/2412.05265v5#page=13) (pp. 13–21) into nine interactive scenarios.

Start in **Abstract**. Click a symbol to highlight its matches, or drag across several symbols to ask about an expression. Open the scenario title dropdown to switch sections. You can replay the **Quick tour** from the header.

![Abstract mode highlights the belief state across equations and explains it in the side panel](docs/equations.png)

## Eight things to try

1. **Inspect an equation.** Click a symbol to see its definition, types and other occurrences. Drag across an expression to copy its LaTeX and ask about it.
2. **Switch to Concrete.** Adjust inputs and see the arithmetic update. Click a number to trace it back to its abstract symbol.
3. **Follow semantic links.** Select a linked phrase, image detail, formula or control to highlight the same concept across the page.
4. **Trace a derivation.** Follow the arrows between equations and open the cited page to check a step.
5. **Run an experiment.** Record successes and failures in [1.2.6 Belief state MDPs](https://math-reader-gamma.vercel.app/#rl-murphy-2025/belief-state-mdps/concrete) and compare the two probability curves.
6. **Use the dictionary.** Select words in the lesson, a definition or an AI reply to ask what they mean in context.
7. **Ask AI.** Ask about the selected expression and current values. Use **Compress** to shorten the explanation.
8. **Keep notes.** **Add note** saves the question and answer together. Edit Markdown and LaTeX, then click away to render them. Notes stay in this browser, separately for each scenario.

Try [Goal-conditioned MDPs](https://math-reader-gamma.vercel.app/#rl-murphy-2025/goal-conditioned-mdps). Switch to **Concrete**, click the windmill pin, then **Move right**. What happens to the two rewards?

![Concrete mode links the windmill goal in the illustration, text, equation and target control](docs/linked-trail.png)

<details>
<summary>See the tour, dictionary, experiments and Ask AI → Notes workflow</summary>

These are captures of the running reader. The tour, dictionary and tutor screenshots use sample AI replies.

| [Practice highlighting](docs/tour.png) | [Define a phrase](docs/dictionary.png) |
| --- | --- |
| ![Practice a drag in the quick tour](docs/tour.png) | ![Definition of posterior](docs/dictionary.png) |
| [**Test the wind**](docs/wind.png) | [**Choose a recommendation**](docs/context.png) |
| ![Explore the wind before crossing](docs/wind.png) | ![Compare click probabilities](docs/context.png) |
| [**Ask about a curve**](docs/tutor.png) | [**Import the exchange into Notes**](docs/notes.png) |
| ![Question and sample explanation with Add note](docs/tutor.png) | ![Saved question and answer](docs/notes.png) |

</details>

## Three ways to get started

### 1. Run the complete reader

Use Node.js 22.14+ and unzip the [download](https://github.com/yakunhu/math_reader/archive/refs/heads/main.zip), or clone this repo. From the extracted or cloned folder, run `npm start` and open [localhost](http://127.0.0.1:3000). All runtime dependencies are included.

For optional AI features, copy `.env.example` to `.env`, set `OPENAI_API_KEY` privately and restart. AI requests send the relevant selection, lesson context and any text you submit to OpenAI. The examples and note editor work without a key.

Open this folder in Codex or Claude Code and attach your own material. Try either prompt.

> Use the Games skill in skills/games to add a new game called Probability Lab alongside RL Murphy ’25. Use my attached notes to make a Bayes’ rule scenario with adjustable base rates and a linked probability tree. Test both modes.

> Add a scenario to RL Murphy ’25 from the next section of my attached source. Preserve the equation numbers, cite the pages, link terms to symbols and build a worked example with adjustable inputs. Check that its notes are separate.

### 2. Start with the UI template and snippets

> Build a fresh Math Reader for my attached chapter using the [HTML shell](skills/games/assets/arcade-shell.html), [CSS](skills/games/assets/arcade-shell.css), [snippets](skills/games/references/recipes.md#math-analyzer) and [Math Analyzer helper](skills/games/assets/math-analyzer.mjs). Give each section a scenario with linked diagrams, both modes, a dictionary, Ask AI and notes. Include a local start command and browser tests.

### 3. Start with the Games skill alone

Attach just [SKILL.md](skills/games/SKILL.md) and your source in a new project.

> Use the Games skill as a design specification. Build Math Reader from scratch for my source, using the Math Analyzer section. Implement the behavior yourself without the template or snippets. Make one scenario per section, keep API keys server-side and test the local app.

## Development and credits

Run `npm test` for the reader and API checks. The optional `npm run test:browser` uses Playwright with Chromium. For Vercel, deploy the repository root and add `OPENAI_API_KEY` as a production secret before deploying. Public requests use your API budget. The built-in rate limits apply per server instance and cannot cap spending.

Original code and the Games skill are [MIT licensed](LICENSE). Excerpts, adapted lessons and the cropped Figure 1.4 come from Kevin P. Murphy, [*Reinforcement Learning: An Overview*, v5](https://arxiv.org/abs/2412.05265v5), pp. 13–21, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [KaTeX and Marked](public/assets/vendor) retain their own licenses.
