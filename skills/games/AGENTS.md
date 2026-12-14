# Games skill maintenance

- Read the matching rule and its complete linked recipe before editing a feature.
- Update the rule, linked code example, and behavior test in one change.
- Run the checks in this order before completing: `node scripts/check-behavior.mjs`, `node scripts/check-snippets.mjs --record`, then `node scripts/check-snippets.mjs`. Run the focused browser check when applicable.
- Use `node scripts/show-snippet.mjs <link-anchor>` when a complete recipe section is needed, and report the helper and passing check in the handoff.
