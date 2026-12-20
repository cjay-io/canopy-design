# Canopy charter

This charter says what Canopy is for people outside cjay.io, before it is open-sourced. It is Phase 0 of the roadmap ("Canopy: roadmap to a complete, open-source design system", CANDES-20). Lines marked **Decided** were signed off by CJay on 2026-11-02, and no decision is still open. Everything else describes how Canopy already works.

## What Canopy is

Canopy is a React design system: design tokens, one CSS file and accessible components that share one look. Any React 19 app can install it and get a finished-looking product shell, forms, overlays and data views without writing CSS.

It started as the shared system for cjay.io apps (Tickoff and Tailorleaf Resume), and those apps stay its first users. Every change ships to them first.

## Goals

- **Complete for product apps.** Cover what a typical web app needs (layout, navigation, forms, overlays, feedback, data display) so an app rarely needs another UI kit.
- **Accessible as drawn.** Real buttons, links and inputs, labels on icon-only buttons, 4.5:1 text contrast, full keyboard use, and screen-reader names that match what is on screen.
- **Themeable without forking.** A brand changes the look through tokens and a theme object, never by overriding component CSS.
- **Works anywhere React runs.** Plain ES modules with types, no build step required by the app, safe to render on the server.
- **Small to adopt.** One provider, one CSS import, components with predictable props.

## Non-goals

- Not a CSS framework or utility-class system. Apps style their own layout; Canopy styles its components.
- Not framework-specific. No Next.js, Remix or Vite plugin is required.
- No React Native, Vue or web-component ports.
- Not a page builder. Marketing blocks and app recipes live in a separate package (CANDES-22) and stay optional.

## Package name and scope

**Decided:** publish as `@canopy-design/react` on the public npm registry, with sibling packages `@canopy-design/rich-text`, `@canopy-design/blocks` and `@canopy-design/icons`.

Checked on 2026-11-02 against registry.npmjs.org:

| Name | Status |
| --- | --- |
| `canopy` (unscoped) | Taken |
| `canopy-ui` (unscoped) | Taken |
| `@canopy` scope | Taken (an org exists) |
| `@canopy-ui` scope | Taken (an empty org exists) |
| `@canopy-design` scope | Free |
| `canopy-design` (unscoped) | Free |

Why a scope: "Canopy" is a common word, so a scope keeps every package under one owner and leaves room for `rich-text`, `blocks` and `icons`. The `@canopy-design` org must be created on npmjs.com by a person before the first publish. A trademark search on "Canopy" for software is also a person's job and should happen before the announcement.

The `@canopy-design` org exists on npm (CANDES-23), and from 0.5.0 the packages publish there publicly with npm trusted publishing from `publish.yml` (CANDES-69). The earlier private names (`@cjay-io/canopy` on GitHub Packages, `@cjaymartin/canopy` from git) are retired.

## License

**Decided:** MIT. It is the license used by MUI, Radix, Chakra, Mantine and React Aria, so companies can adopt Canopy without a legal review. The fonts (Bricolage Grotesque and Figtree) are under the SIL Open Font License and are loaded from Google Fonts, not bundled, so they add no terms.

`LICENSE` holds the MIT text and `package.json` says `"license": "MIT"`. The packages are published publicly on npm under the `@canopy-design` scope.

## Theming

**Decided:** open theming to every token, and keep today's brand (accent, mark glyph, tilt, name, label) as the default preset.

- **For outside users:** a theme can change fonts, the neutral palette, status colors, radius, spacing density, shadows and motion, through a layered token set (primitive ramps, semantic roles, component tokens) and a `createTheme()` helper.
- **For cjay.io apps:** the rule in `CLAUDE.md` still holds. An app changes only its accent, mark and name, so Tickoff and Tailorleaf keep looking like one family.
- Every accent tint still derives from one accent color by default; a theme may set tints directly.

This is Phase 2 of the roadmap.

## Behavior primitives

**Decided:** build the hard interactive pieces (combobox, date picker, menus, popover positioning, focus management) on React Aria's hooks (`react-aria`), not by hand. They are unstyled, so Canopy's look stays its own, and they bring tested keyboard and screen-reader behavior across browsers. Simple components (Button, Card, Badge) stay plain React. Existing hand-written overlays move over one at a time when they are touched.

## Support policy

- **React:** 19 and later. Older majors are not supported.
- **Browsers:** the last two versions of Chrome, Edge, Firefox and Safari, plus Safari on iOS. CSS features used must be in Baseline "widely available".
- **Node (for server rendering):** active LTS releases, 22 and later.
- **TypeScript:** types are tested under `moduleResolution` `Bundler` and `NodeNext`. JavaScript users need nothing extra.
- **Server rendering:** every module starts with `'use client'`, and rendering on the server must not touch `window` or `document`. `pnpm check:pack` renders the packed package with plain Node in CI.

## Versioning

- Semantic versioning from 1.0.0. Before 1.0, a minor version may break things, and the changelog says how to move.
- A removal or breaking prop change is deprecated first: one minor release with a console warning in development and a note in the changelog, then removed in the next major.
- Every pull request that changes the published package records a changeset; the changelog is generated from them (Phase 1).

## Who decides

Until there are outside maintainers, CJay decides scope and accepts changes. New components start as a short proposal (what it is for, its props, its keyboard behavior) before code. Contribution, conduct and security policies are written in Phase 5, before the repository goes public.
