# Agent rules for Canopy

Canopy is a design system shared by several apps. Keep it app-neutral: no app names, copy or features in components. App-specific UI belongs in the app.

Each app may change only its accent, mark glyph and name. Do not add per-app tokens. If an app needs something new, add it here so every app gets it.

Never use another product's name, logo, colors, illustrations or interface text.

Every accent tint must come from `--cn-accent`. Do not hard-code accent colors in components.

`tokens.json` and `styles/tokens.css` must hold the same values. `test/tokens.test.ts` checks this.

Components must be accessible as drawn: real buttons, links and inputs, labels on icon-only buttons, and text contrast of 4.5:1.

Every component has a story in `stories/`. Add or update it in the same change as the component.

Branches follow git-flow (`docs/branching.md`). Branch from `develop` and open pull requests against `develop`. Never commit to `main` or `develop`.
