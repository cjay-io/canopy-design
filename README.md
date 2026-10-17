# Canopy

Canopy is the shared design system for cjay.io apps such as Tickoff and Resumate. Every app uses the same shell: a dark sidebar card, a white work panel, rounded-square checks, quiet row actions, chips, and Bricolage Grotesque with Figtree. Each app changes only three things: its accent color, the mark in the tilted tile, and its name. Every tint is worked out from the one accent.

The source design is the "Tickoff new looks" canvas, boards 7 (Canopy), 10 (Canopy in three apps) and the shared sidebar.

## Use it in an app

Canopy ships as TypeScript source from this repo, pinned to a release tag. Apps build it with their own Vite and TypeScript, so there is no package registry and no build step here.

1. Add it, pinned to a tag:

   ```
   pnpm add "@cjaymartin/canopy@git+https://github.com/cjay-io/canopy-design.git#v0.1.0"
   ```

   The repo is private. In GitHub Actions, give git a token that can read it before `pnpm install`:

   ```yaml
   - run: git config --global url."https://x-access-token:${{ secrets.CANOPY_READ_TOKEN }}@github.com/cjay-io/canopy-design".insteadOf "https://github.com/cjay-io/canopy-design"
   ```

   `CANOPY_READ_TOKEN` is a fine-grained token with read access to the contents of `cjay-io/canopy-design` only. Make it with **Resource owner** set to `cjay-io`; a token owned by a person cannot read an organization repo.

2. Load the fonts in `index.html`. The link is `font.googleFontsHref` in `tokens.json`.

3. Import the CSS once and wrap the app:

   ```tsx
   import '@cjaymartin/canopy/canopy.css';
   import { AppShell, Canopy, NavGroup, NavItem, Sidebar } from '@cjaymartin/canopy';

   const brand = { name: 'resumate', accent: '#1F64B5', glyph: 'R' };

   export function App() {
     return (
       <Canopy brand={brand}>
         <AppShell nav={<Sidebar><NavGroup><NavItem href="/" current glyph="M">Master resume</NavItem></NavGroup></Sidebar>}>
           …
         </AppShell>
       </Canopy>
     );
   }
   ```

Pick an accent that passes `checkAccent(accent)`. It checks that white text on the accent and accent ink on its soft tint both reach 4.5:1.

## What is in it

- `styles/tokens.css`: CSS custom properties, light and dark. `tokens.json` holds the same values for code that is not CSS, such as PDF themes.
- `styles/canopy.css`: the component classes (`cn-*`). It imports the tokens.
- React components: `Canopy`, `AppShell`, `SplitScreen`, `PageHeader`, `Sidebar`, `NavGroup`, `NavItem`, `Mark`, `Avatar`, `Button`, `IconButton`, `Chip`, `Chips`, `Tag`, `Badge`, `Check`, `List`, `Row`, `Panel`, `Tiles`, `Tile`, `Notice`, `Divider`, `ProgressRing`, `TextField`, `TextAreaField`, `Dialog`, `Icon`.
- Color helpers: `mix`, `contrast`, `deriveAccent`, `checkAccent`.

Theme follows the system setting. Set `data-theme="light"` or `"dark"` on `<html>`, or pass `theme` to `<Canopy>`, to force one.

## Work on it

```
pnpm install
pnpm demo        # every component, with a brand switcher and ?theme=dark, ?screen=signin
pnpm storybook   # every component as stories, with brand and theme in the toolbar
pnpm test
pnpm typecheck
pnpm build       # type-checks the published source on its own
```

## Live samples

Storybook is published at https://canopy-design.cjay.io on every push to `develop`. Only cjay.martin@gmail.com can open it: Cloudflare Access asks for that address and emails a one-time code.

Stories live in `stories/`. Each component should have one. The toolbar switches the brand (accent, mark and name) and the theme, and the Accessibility panel flags contrast and labelling problems.

It runs as a Worker serving static files (`wrangler.jsonc`), reachable only on its custom domain. `.github/workflows/storybook.yml` builds it, makes sure the Access app and allow policy exist (`scripts/cloudflare-access.mjs ensure`), deploys, and then checks that an anonymous visitor is sent to sign in (`verify`). To allow more people, add their address to `ALLOWED_EMAILS` in that script.

One-time setup:

1. Cloudflare Zero Trust is turned on for the account that holds `cjay.io` (any plan, including Free). One-time PIN sign-in is on by default.
2. An API token with Account › Workers Scripts › Edit, Account › Access: Apps and Policies › Edit, and for the `cjay.io` zone: Workers Routes › Edit, DNS › Edit and Zone › Read.
3. Repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

## Release

Bump `version` in `package.json` on `develop`, open a pull request from `develop` to `main`, merge it, and tag the merge commit `vX.Y.Z`. Apps move to the new version by changing the tag in their dependency.

Breaking changes to a class name, a token name or a component prop need a major version.
