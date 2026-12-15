# CLAUDE.md

## File Structure

- src/pages: Application pages serving as user-facing entry points.
- src/components: Reusable UI components representing distinct interface elements.
- public/icons: Store SVG icons as separate files rather than embedding SVG markup inline.
- src/composables: Reusable modules encapsulating shared logic and behavior.
- e2e/smoke.spec.ts: A straightforward, linear smoke test that navigates through each screen and captures a screenshot. Keep it that way.

## Rules

- There should be no comments in the code unless the user explicitly asks for them. Ask when code is not descriptive enough.
- There should be no tests unless the user explicitly asks for them. Ask when the code is established as core component.
- We strive to remove as many edge cases or custom temporary handling. Flag lines and suggest code snippet as replacement.
- We strive to remove as many uncertainties as possible by defining the data contract early. Fail fast the missing data to reduce edge case handling across components.
