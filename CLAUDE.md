# Agent rules for Canopy

Canopy is a design system shared by several apps. Keep it app-neutral: no app names, copy or features in components. App-specific UI belongs in the app.

Each app may change only its accent, mark glyph and name. Do not add per-app tokens. If an app needs something new, add it here so every app gets it.

Never use another product's name, logo, colors, illustrations or interface text.

Every accent tint must come from `--cn-accent`. Do not hard-code accent colors in components.

`tokens.json` and `styles/tokens.css` must hold the same values. `test/tokens.test.ts` checks this.

Components must be accessible as drawn: real buttons, links and inputs, labels on icon-only buttons, and text contrast of 4.5:1.


Branches follow git-flow (`docs/branching.md`). Branch from `develop` and open pull requests against `develop`. Never commit to `main` or `develop`.

## Check develop before you ask

Before you raise a question on a ticket, fetch `origin/develop` and check whether the problem it describes is already fixed there (search `git log origin/develop` for related tickets and read the current code). If it is fixed, comment with the commit or ticket that fixed it and close or update the ticket. Do not ask a blocking question about a problem develop has already solved.

## Keep Storybook current

Storybook (`stories/`, published at https://canopy-design.cjay.io on every push to `develop`) is how people see Canopy. Any change to the design system updates Storybook in the same pull request:

- A new component gets a story in `stories/`, covering its variants and states (empty, error, disabled, loading where they apply).
- A changed component's story shows the change: a new prop, variant or state gets a story or control, and a removed or renamed one leaves no story behind.
- A token change (color, type, spacing, radius, icon) shows in **Foundations / Overview**. Add a new token or icon there.
- A change to accent rules or accent math keeps **Foundations / Overview / Accent tryout** correct.
- The README is the Storybook **Introduction** page, so a change to the catalog, rules or recipes updates `README.md` too.
- Check the story in both themes and with each brand from the toolbar, and clear new problems in the Accessibility panel.
- Run `pnpm storybook:build` before you push. CI runs it, and a broken story stops the deploy.

## Work log and tests

- Write tests red-first. Add or change the Vitest tests, run `pnpm test` and see them fail for the right reason before you implement. Record that failing run in the `red` phase. Do not write tests alongside the code and then waive `red`.
- Log each phase live, with `start_phase` and `complete_phase`, as you reach it. Do not log them in one burst at the end of the session.
- Complete or validly waive every required phase before you open or merge the pull request. A ticket must not close with phases still owed.
- Waive a phase only when it truly does not apply (for example, a docs-only change has no red tests), and say why.
