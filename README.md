# Canopy

Canopy is the shared design system for cjay.io apps such as Tickoff and Resumate. Every app uses the same shell: a dark sidebar card, a white work panel, rounded-square checks, quiet row actions, chips, and Bricolage Grotesque with Figtree. Each app changes only three things: its accent color, the mark in the tilted tile, and its name. Every tint is worked out from the one accent.

The source design is the "Tickoff new looks" canvas, boards 7 (Canopy), 10 (Canopy in three apps) and the shared sidebar.

## Use it in an app

1. Point the `@cjaymartin` scope at GitHub Packages. Add this `.npmrc` to the app:

   ```
   @cjaymartin:registry=https://npm.pkg.github.com
   //npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
   ```

   Locally, set `NODE_AUTH_TOKEN` to a GitHub token with `read:packages`. In GitHub Actions, use `secrets.GITHUB_TOKEN` and give the app's repository read access under the package's **Manage Actions access** settings.

2. Install it: `pnpm add @cjaymartin/canopy`.

3. Load the fonts in `index.html`. The link is `font.googleFontsHref` in `tokens.json`.

4. Import the CSS once and wrap the app:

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
pnpm test
pnpm typecheck
pnpm build
```

## Release

Bump `version` in `package.json`, merge to `main`, then push a tag `vX.Y.Z` on `main`. The **Publish** workflow builds and publishes the package to GitHub Packages. Apps pick it up when they bump their dependency.

Breaking changes to a class name, a token name or a component prop need a major version.
