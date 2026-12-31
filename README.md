# Canopy

Canopy is the shared design system for cjay.io apps such as Tickoff and Tailorleaf Resume. Every app uses the same shell: a dark sidebar card, a white work panel, rounded-square checks, quiet row actions, chips, and Bricolage Grotesque with Figtree. Each app changes only five things: its accent color, the mark in the tile, whether that tile tilts, the tile's shape (a rounded square or a rounded hexagon), and its name. Every tint is worked out from the one accent.

This README is written for the people and agents building apps on Canopy. Read it top to bottom once; after that, the [component catalog](#component-catalog) and the [rules](#rules-for-building-on-canopy) are the parts you come back to. Every component also has a live story at https://canopy-design.cjay.io.

The source design is the "Tickoff new looks" canvas, boards 7 (Canopy), 10 (Canopy in three apps) and the shared sidebar.

## Contents

- [Use it in an app](#use-it-in-an-app)
- [Rules for building on Canopy](#rules-for-building-on-canopy)
- [Make Canopy yours: accent, mark and name](#make-canopy-yours-accent-mark-and-name)
- [Component catalog](#component-catalog)
- [Screen recipes](#screen-recipes)
- [Tokens](#tokens)
- [Work on Canopy itself](#work-on-canopy-itself)

## Use it in an app

Canopy ships as compiled ES modules with type declarations, published on the public npm registry as `@canopy-design/react`. It is MIT licensed. Any React 19 app can use it, with or without TypeScript or Vite. Every module starts with `'use client'`, so React Server Component frameworks such as the Next.js App Router treat Canopy as client code.

1. Add it. No `.npmrc`, token or registry setup is needed:

   ```
   pnpm add @canopy-design/react
   ```

   npm and yarn work the same way (`npm install @canopy-design/react`).

2. Add the optional packages only if the app uses them (see [Packages](#packages)):

   ```
   pnpm add @canopy-design/rich-text @canopy-design/blocks
   ```

3. Load the fonts in `index.html`. The link is `font.googleFontsHref` in `tokens.json`.

4. Import the CSS once, define the brand in one file, and wrap the app:

   ```tsx
   // src/brand.ts: the only place the app's look is decided
   import type { AppBrand } from '@canopy-design/react';
   export const BRAND: AppBrand = { name: 'tailorleaf', accent: '#4E7D1E', glyph: <StitchedLeaf /> };
   ```

   ```tsx
   import '@canopy-design/react/canopy.css';
   import { AppShell, Canopy, NavGroup, NavItem, PageHeader, Sidebar } from '@canopy-design/react';
   import { BRAND } from './brand';

   export function App() {
     return (
       <Canopy brand={BRAND}>
         <AppShell
           nav={
             <Sidebar brandHref="#/">
               <NavGroup>
                 <NavItem href="#/" current icon="file">Master resume</NavItem>
               </NavGroup>
             </Sidebar>
           }
         >
           <PageHeader title="Master resume" />
           …
         </AppShell>
       </Canopy>
     );
   }
   ```

5. Add a test that keeps the accent readable (see [Check it](#4-check-it)).

Theme follows the system setting. Set `data-theme="light"` or `"dark"` on `<html>`, or pass `theme` to `<Canopy>`, to force one.

### Packages

The pnpm workspace has three separately built and published packages. The repository root is core; the optional packages live under `packages/`.

| Package | What it provides | CSS import |
| --- | --- | --- |
| `@canopy-design/react` | Core components, icons, tokens and the brand provider; no Tiptap dependencies | `@canopy-design/react/canopy.css` |
| `@canopy-design/rich-text` | `RichTextField`, `RichText`, `AttachedFiles`, their types, `formatBytes`, `filesOf` and `safeImageUrl`; owns all seven Tiptap dependencies | `@canopy-design/rich-text/rich-text.css` |
| `@canopy-design/blocks` | All public-site components, including `Screenshot` and `SiteShowcase`, and their types | `@canopy-design/blocks/blocks.css` |

Install only the optional packages your app uses, alongside core at the same version. Load core CSS first, then each optional package's CSS. The optional packages share core's `Canopy` provider and theme; they do not bundle another copy of it.

```tsx
import '@canopy-design/react/canopy.css';
import '@canopy-design/rich-text/rich-text.css';
import '@canopy-design/blocks/blocks.css';
import { Canopy, Button } from '@canopy-design/react';
import { RichTextField, RichText, AttachedFiles, type InlineImage } from '@canopy-design/rich-text';
import { Hero, SiteHeader, SiteShowcase, Screenshot } from '@canopy-design/blocks';
```

**Moving from the private package.** Before 0.5.0, Canopy was installed from the private git repository (`@cjaymartin/canopy`) or from GitHub Packages (`@cjay-io/canopy`, `@cjay-io/canopy-rich-text`, `@cjay-io/canopy-blocks`), which needed a read token. To move:

1. Replace the old dependency with `pnpm remove @cjaymartin/canopy && pnpm add @canopy-design/react` (and the optional packages the app uses).
2. Change every import, including CSS and token imports, from `@cjaymartin/canopy` or `@cjay-io/canopy` to `@canopy-design/react`. Rich-text and public-site components now come from `@canopy-design/rich-text` and `@canopy-design/blocks`; their props are unchanged.
3. Remove the `@cjay-io` lines from `.npmrc`, any step that gives git or the registry a Canopy token, and the token secret itself.


## Rules for building on Canopy

These hold in every app. They are what keeps three apps looking like one family.

1. **Build screens from Canopy components first.** Look in the [catalog](#component-catalog) before writing markup. If two apps would need the same piece, it belongs in Canopy: add it here (with a story) rather than in the app.
2. **No inline layout styles.** Use `Stack`, `Inline`, `Grid` and `Section` for spacing and grouping. Their `gap` takes Canopy's spacing steps (1 to 8, 4px to 32px), so spacing stays on the scale.
3. **Colors come from tokens.** Use `var(--cn-…)` custom properties, never hex values, in app CSS. The only hex an app writes is its accent in `brand.ts`. Category colors for tags and nav tiles come from the tag palette (`--cn-tag-blue` and friends, or `tokens.color.tag`).
4. **Keep it accessible as drawn.** Real buttons, links and inputs. Every icon-only control gets a `label`. Text reads at 4.5:1 in both themes: the Storybook Accessibility panel flags problems, and Canopy's own tests check its tokens.
5. **Words are plain and specific.** Buttons say what they do ("Delete list", not "OK"). Confirmations name what goes and say whether it can be undone. Errors say what happened and what to do next.
6. **One primary action per view.** `variant="primary"` is for the one thing most people came to do. Everything else is `secondary`, `quiet` or a `Menu`.
7. **Confirm destructive actions by holding.** Use `HoldButton` instead of an "Are you sure?" dialog: press and hold to confirm, let go to cancel. Set `confirmStyle="dialog"` on `Canopy` (or `confirm="dialog"` on one button) to fall back to the classic dialog. An `UndoCard` comes after a confirmed action as a safety net, never instead of confirming.
8. **One way to say selected: tilt means chosen, done or yours.** Wherever a selected thing has a tile, the tile tilts like the mark (`--cn-tilt`): the current nav tile, checked boxes, a hovered or current row's `LeadTile`, the current step's number tile in `Steps`, a selected tab's count in `Tabs`, the `TriSwitch` thumb and a `CountTile`. Brief controls without a tile (`Chip`, `Segmented`) do not tilt: `Chip` keeps the solid ink pill. Do not tilt anything else, and do not set a tilt by hand: a brand with `tilt: false` straightens them all.
9. **Never use another product's name, logo, colors, illustrations or interface text**, in Canopy or in an app.

## Make Canopy yours: accent, mark and name

An app is allowed exactly five choices, plus an optional stage label. Everything else (surfaces, text colors, radii, type, spacing, the dark sidebar) is shared, and every tint you see is derived from the accent, so one well-chosen color is the whole job.

| Choice | Where | What it is |
| --- | --- | --- |
| `accent` | `brand.ts` | One `#RRGGBB` color. Canopy derives the soft tint, the ink on that tint, the on-dark tint for the sidebar, the active nav item and the avatar from it, in light and dark. |
| `glyph` | `brand.ts` | One letter or a short glyph for the mark tile, or an inline SVG mark. Leave it out to get a check mark. |
| `tilt` | `brand.ts` | Leave it out and the tile leans at Canopy's -7 degrees. Set `false` to sit it straight, for a more formal app. |
| `shape` | `brand.ts` | Leave it out for Canopy's rounded square tile. Set `'hexagon'` for a rounded, pointy-top hexagon that tilts the same way. Every `Mark` follows it. |
| `name` | `brand.ts` | The app's name as it appears next to the mark, usually lowercase. |
| `label` | `brand.ts` | Optional. A short stage label, such as "Early access", drawn as a small pill after the name in the sidebar and the site header. Leave it out for none, and take it off once the stage is over. |

### 1. Pick a hue that fits the app

Start from what the app is for, not from a color you like:

- **Calm, steady work** (planning, writing, money): blues, greens and teals.
- **Creative or personal** (notes, journals, hobbies): violets, magentas, warm reds.
- **Energetic or time-bound** (fitness, deadlines, events): oranges and deep ambers.

Then make it distinct from its siblings, so a person with two apps open can tell them apart at a glance. Today Tickoff is moss green (`#1A7F53`, hue 154°) and Tailorleaf is new-leaf green (`#4E7D1E`, hue 90°). Pick a hue at least about 40 degrees away from both on the color wheel.

Stay clear of the two hues Canopy already uses for meaning: the danger red (`--cn-danger`, `#B8252A`) and the focus ring orange (`--cn-focus`, `#B4541F`). An accent close to either makes errors and focus look like branding. And do not borrow a color that is strongly tied to another product.

### 2. Set the lightness

The accent carries white text (primary buttons, the checked check, the mark), so it must be a **mid-dark** color. In practice:

- HSL lightness around 30% to 45%, saturation 50% to 85%.
- Yellows, limes and light cyans almost never pass with white text. Use a deeper amber, olive or teal instead.
- Very dark, greyish accents pass but look flat in the dark sidebar. Add saturation before you add darkness.

You do not set dark-mode colors yourself. Canopy mixes the soft, ink, on-dark, active and avatar accent tints in **OKLCH** (`color-mix(in oklch, …)`) so soft washes and ink colors come out at uniform perceptual strength across brands, instead of shifting lightness by hue. Because `--cn-accent` itself is mid-dark (the default green reaches only ~3.5:1 on a dark surface), never use `--cn-accent` directly for text: Canopy mixes `--cn-accent-soft` toward the dark surface and `--cn-accent-ink` / `--cn-accent-on-dark` toward white so the same accent reads cleanly in both themes. The dark sidebar, top bar, tab bar and toast blend 26% accent into warm nav bases in sRGB to stay distinct from the page and work panel.

### 3. Try it out

Open **Foundations / Overview / Accent tryout** in Storybook. Type or pick a hex value and it shows the light and dark OKLCH tints, every light and dark contrast check with its ratio, and real components in light and dark side by side. Switch the brand in the toolbar to compare with the other apps.

In code, `deriveAccent(accent, theme)` returns the OKLCH tints for `'light'` (default) or `'dark'`, `deriveDarkNav(accent)` returns the tinted nav surfaces and their active and avatar tints, and `checkAccent(accent)` returns `{ ok, problems, pairs }` covering both themes.

### 4. Check it

Add this test to the app, so a later change to the accent cannot break contrast:

```ts
import { checkAccent } from '@canopy-design/react';
import { BRAND } from '../src/brand';

it('keeps the accent readable', () => {
  expect(checkAccent(BRAND.accent).problems).toEqual([]);
});
```

`checkAccent` verifies every accent text pair in **both** light and dark themes at 4.5:1 or better: white text on the accent and on the active nav item, accent ink on the soft tint and on the panel surface, and the on-dark accent on the sidebar and active nav item. It also checks nav text and muted labels on the dark tinted sidebar, including muted text on hovered items. If a light-theme check fails, darken the accent a few steps of lightness; if a dark-theme check fails, the accent is too dark — lighten it slightly or add saturation while keeping the hue.

### 5. Choose the mark and name

- The glyph is one character in Bricolage Grotesque at 800 weight on the accent tile. Use the app's initial or a simple symbol. Avoid letters that read as a different letter when tilted (such as `l` or `I`).
- An app with a drawn mark passes an inline `<svg>` instead: a square `viewBox`, shapes in `currentColor` (the tile paints it white), with `aria-hidden`. The tile sizes it, so one SVG serves the sidebar, the sign-in hero and the favicon. Keep it to one or two solid shapes; it is 20px in the sidebar.
- Keep the name short (one word fits the sidebar best). Lowercase matches the family, but it is the app's call.
- The app icon (favicon, home-screen icon) should be the mark: the glyph on the accent tile, tilted -7 degrees (or straight when `tilt` is `false`), with a 9/28 corner radius. For a `shape: 'hexagon'` brand, draw the tile from `MARK_HEXAGON_PATH` (a 28 x 28 viewBox) instead, rotated around (14 14), so the icon matches the `Mark` exactly.
- A hexagon tile is narrower than the square, so keep a drawn glyph a little smaller and centered. The solid-shapes rule still holds: if a glyph is drawn in strokes, make them at least 2.4 units wide on a 28-unit `viewBox`, or they drop below 1px on the small mark and the favicon.

### Slight tweaks that are allowed

Within the five choices, these adjustments are fine and need no change to Canopy:

- **Category colors.** Give lists, projects or labels colors from the tag palette (`<Tag color="var(--cn-tag-violet)">`, `<NavItem hue={tokens.color.tag.teal}>`). They are tuned to read on every surface. Do not invent new ones in the app.
- **Ring colors on checks.** `Check`'s `ring` prop takes a category or priority color.
- **Forced theme.** An app may start in dark or light with `theme` on `<Canopy>`, or follow the system (the default).
- **Density inside the app's own screens.** Pick smaller `gap` steps, `size="sm"` controls (`Button`, `TextField`, `SelectField`, `Select`, `SearchField`, `HoldButton`, `Segmented`, `ColorField`, `CopyField`) and `Section size="sm"` for dense views.
- **Copy.** Every component takes its words as props, so the app speaks in its own voice.

### Tweaks that are not allowed

- Overriding a `--cn-*` token other than `--cn-accent`, or adding per-app tokens.
- Restyling a `cn-*` class from the app (new radii, shadows, fonts, colors).
- Hard-coding a tint of the accent. Use `--cn-accent-soft`, `--cn-accent-ink`, `--cn-accent-on-dark`, `--cn-accent-active` or `--cn-accent-avatar`.

If an app genuinely needs one of these, change Canopy so every app gets it: open a pull request here with the token or component, a story, and a test.

## Component catalog

Core entries are exported from `@canopy-design/react`; rich text and public-site entries come from the optional packages named below. Props are typed and documented in the source, and each component's story shows it in use.

### Root and shell

| Component | Use it for |
| --- | --- |
| `Canopy` | The root of every screen. Takes `brand`, an optional `theme` and an optional `confirmStyle` (`hold`, the default, or `dialog`). Sets `--cn-accent`. |
| `AppShell` | The app frame: `nav` (a `Sidebar`) or `top` (a `TopBar`), the white work panel, and an optional `aside` details panel. |
| `SplitScreen` | A dark hero card beside a white panel, for sign-in and simple landing pages. |
| `SignInScreen` | The full sign-in screen on `SplitScreen`, with "Continue as" for a remembered account. Pair with `rememberedAccount`, `rememberAccount`, `forgetAccount`. |
| `PageHeader` | The page title with an optional badge and actions. One per page. |
| `Breadcrumbs` | Hierarchical trail above a `PageHeader`: a labelled `<nav>` landmark with ordered ancestor links (`<a href>`), hidden decorative chevron separators, and a non-interactive current page (`aria-current="page"`). Renders nothing when `items` is empty; disabled or unlinked ancestors render non-interactively without dead links; long paths wrap cleanly with 44px phone touch targets. Distinct from `Steps` (sequential workflow progress). |
| `Pagination` | Move through a known collection with controlled, 1-based page navigation. First and last pages stay available around a bounded window. Use the app to load results and announce updates. See [Pagination usage and focus rules](docs/pagination.md). |
| `Sidebar`, `NavGroup`, `NavList`, `NavItem`, `NavSearch` | The dark sidebar card: the mark and name, a search link, headed groups of places with counts. `collapsible` folds it to the mark, name and a menu button on phones; the menu floats over the page and closes on Escape, a tap outside or choosing an item. |
| `NavCallout` | A raised note for the sidebar footer: a state, one line about it and one action, such as a trial and an upgrade button. |
| `AccountMenu` | The account button in the sidebar foot, top bar or tab bar, with an optional sync state and a menu. Omit `sync` for apps without local sync (no ring or sync status is drawn). In the foot it is named by the name it shows, so voice control finds it. |
| `TopBar`, `TopBarItem`, `TopBarLabel` | A one-row dark bar for an app with a few top-level places: the mark and name as the home link, a `nav` of links (`current` sets `aria-current` and the accent tint) and an `actions` area on the right (buttons, a status link, `AccountMenu variant="bar"`). It never wraps. From 720px to 1100px the name hides and `TopBarLabel long="Ask the helper" short="Helper"` shows its short form. Under 720px use a `TabBar`. Buttons in `actions` are drawn quiet and bordered for the dark ground. |
| `TabBar`, `TabBarItem` | The phone's bottom bar of main places. Pair with a `Drawer` holding the `Sidebar`. |
| `Drawer` | A sheet from the left or right edge. `tone="dark"` holds the sidebar on a phone; light holds details. |
| `BottomSheet` | A modal for one short task (add an item, pick how to send). Docked to the bottom edge on a phone with a grab handle, centred like a dialog above 720px. `footer` stays put while the body scrolls. Closes on Close, Escape, a tap on the veil, or a drag down. |
| `StickyActionBar` | A page's main actions (one to three buttons) kept at the bottom of the screen while it scrolls, such as Download and Share under a document on a phone. Sits above a `TabBar` when one shows. |
| `SidePanel`, `SidePanelLayout` | A panel docked on the right of the page, beside its content, that is pulled out and pushed back (an assistant beside an editor). Not modal. Floats below 1100px, covers a phone screen, and leaves a pull tab while closed. Opening moves focus into it, closing puts it back on the tab, and Escape closes it. |
| `Disclosure` | A row that opens to show more under it. Several make an accordion: pass `open` and `onOpenChange` to keep one open. `size="sm"` for a dense list inside another. |

### Layout

| Component | Use it for |
| --- | --- |
| `Stack` | Children in a column. `gap` 1 to 8, `align`, and `as` to render a `form`, `ul` or `section`. |
| `Inline` | Children in a row that wraps. `justify="between"` for a title on the left and actions on the right. |
| `Grid` | Equal columns that drop to fewer on narrow screens. `min` sets the narrowest column (default 180px). Form fields, card galleries. |
| `Section` | A titled part of a page with an optional `count`, `description` and `action`. `size="sm"` for groups inside a list. |
| `Panel` | A white surface; `sunk` for a grey one inside the work panel. |
| `Card` | A bordered surface for one item, such as a board card. `interactive` lifts the border on hover. |
| `Divider` | A rule, optionally with words ("or"). |
| `EmptyState` | What a list shows before it has anything: an icon, a title, a line, and the action that starts it. |

### Actions

| Component | Use it for |
| --- | --- |
| `Button` | `primary` (one per view), `secondary` (default), `dark`, `quiet`, `danger`; `size="sm"`; `icon`; `block`. |
| `IconButton` | An icon-only button. `label` is required and becomes its accessible name and tooltip. |
| `Menu` | A button that opens a list of actions. `iconOnly` gives the "More" button for rows. |
| `ReorderButtons` | Up, down and optional delete for an item in an ordered list, without dragging. |
| `FileButton` | A button that opens the file picker and hands you `File[]`. |

### Forms

`RichTextField` and `AttachedFiles` come from `@canopy-design/rich-text`; the other entries come from core.

| Component | Use it for |
| --- | --- |
| `TextField`, `TextAreaField`, `SelectField` | Labelled fields with `hint` and `error`. `TextField` and `SelectField` take `size="sm"` (32px) to match compact toolbars. They forward refs. |
| `ColorField` | A color picked from a swatch or typed as a hex code, with `label`, `hint`, `error` and `size` like `TextField`. Both inputs show the same color; check the typed code with `isHex` before you use it. |
| `SearchField` | A search box with the magnifier, optional `size="sm"` and an optional clear button. |
| `Select` | A bare native select in the control shape, for toolbars (`size="sm"` for compact rows). Give it an `aria-label`. |
| `Switch` | An on/off setting that takes effect at once. |
| `TriSwitch` | A setting with a real middle choice (Off, Weekly, Daily). A radio group: the arrow keys move it, and the thumb tile tilts a little more at each step. |
| `Slider` | Labelled horizontal single-value slider (`min`, `max`, `step`, `value`/`defaultValue`, `onChange`, `onChangeEnd`, optional `formatValue`, `showValue`, `description`, `error`, `disabled`, `readOnly`). Built on React Aria slider hooks with a real native range input for assistive technology and raw numeric form submission (`FormData` submits the number independently of `formatValue`). Always a slider, never a scrub field. See [Slider proposal and behavior](docs/proposals/slider.md). |
| `Combobox` | Labelled single-select searchable field (`label`, `options` as `{ id, label, description?, disabled? }`, `value`/`defaultValue`/`onChange` with an option id or `null`, `inputValue`/`defaultInputValue`/`onInputChange(text, reason)`, `filter` `'contains'`/`'startsWith'`/`'none'`, app-owned `loading`, `loadError` with `onRetry`, `emptyMessage`, `noMatchesMessage`, `placeholder`, `description`, `error`, `required`, `disabled`, `readOnly`, `name`/`form` submitting the id). People type to narrow the list and choose one option; typed text is only a query, and leaving the field puts the chosen label back. Built on React Aria combobox and listbox hooks on the shared nonmodal `PopoverSurface`; focus stays in the input. For results loaded as people type, set `filter="none"`, load on `onInputChange(text, 'type')` and drop stale responses. Use `Select` for a short fixed list, `CommandMenu` to jump to commands or places, and `TextField` for free text. See [Combobox proposal and behavior](docs/proposals/combobox.md). |
| `DatePicker` | Labelled single calendar date field (`label`, `value`/`defaultValue` and `onChange` as `YYYY-MM-DD` strings or `null`, `min`, `max`, `required`, `disabled`, `readOnly`, `locale`, `description`, `error`, `name`, `form`, `defaultOpen`, `onOpenChange`). People type into real day, month and year segments in the locale's order, or pick from an optional calendar popup on the shared modal `PopoverSurface`. Built on React Aria date picker hooks. The value is date-only, so it never shifts across time zones; `toIsoDate(date)` and `fromIsoDate(value)` convert local `Date` objects without going through UTC. Use it for one known day (a due date, a birthday); use `TextField` for free text and `Select` for a short fixed list of dates. Never natural-language parsing or a scrub field. See [DatePicker proposal and behavior](docs/proposals/date-picker.md). |
| `CheckboxField` | A check with a visible label, for forms and settings. |
| `Check` | The bare rounded-square check, for rows where the title is the label. |
| `RadioGroup` | Two or more choices in a form, with optional hints per option. |
| `Segmented` | Two to four short choices that switch how a view looks (List, Board, Calendar); takes `size="sm"`. |
| `Chips`, `Chip` | Filter toggles above a list. Selected chips keep the solid ink pill (no tilt). |
| `CopyField` | A read-only value with a Copy button (`size="sm"` for compact rows): invite links, tokens shown once. |
| `RichTextField` | Formatted text for people who never write Markdown: a formatting bar (bold, italic, strikethrough, code, heading, lists, checklist, quote, code block, divider, tables), Markdown shortcuts as you type, links from what is pasted. `value` and `onChange` are Markdown. With `onFiles`, pasted, dropped and picked files reach the app, and pictures it returns land inline; `onFilesError` hears when `onFiles` fails. `resolveImage` turns a picture's `src` into an address to show. For a chat's message box: `tools="basic"` (bold, italic, code, lists), `rows` and `maxRows` (height in lines), `onSubmit` (Enter sends, Shift+Enter breaks the line, Enter in a list still adds an item), `onPasteText` (return true to keep a long paste out, such as to attach it as a file) and `hideLabel`. |
| `AttachedFiles` | Files waiting to go with a message, each with its size and a remove button. |
| `SaveStatus` | "Saving…", "Saved" or "Not saved" next to a title, for pages that save as you type. |

### Content

`RichText` comes from `@canopy-design/rich-text`; the other entries come from core.

| Component | Use it for |
| --- | --- |
| `List`, `Row` | Dense rows with a lead (often a `Check`), title, meta line, hover actions and a trail. |
| `LeadTile` | A colored tile with one or two letters or an icon, for a row's lead. It tilts when the row is hovered, focused or current. |
| `CountTile` | A tilted accent tile with a count, for a `PageHeader` badge. Give it a `label` such as "5 projects". |
| `Tag` | A category label, colored from the tag palette. |
| `Badge` | A count or status pill: `accent` (default), `neutral`, `info`, `success`, `warning` or `danger`. Status tones include a matching icon by default (`icon={false}` hides it when words alone carry the status). |
| `Avatar`, `Mark` | Initials on the accent; the app's mark on its tile. |
| `Tabs` | Switch between panels of one place, such as settings sections. Tabs that do not fit scroll sideways, and the chosen one stays in sight; a selected tab's count tile tilts. |
| `Table` | Plain data with Canopy's hairlines. Mark number cells with `data-numeric`. |
| `SortableTable`, `sortRows` | A data table people sort from labelled column headers (React Aria table hooks). Give it `columns` (`key`, `label`, `value`, optional `sortable`, `numeric`, `render`, `compare`), `rows` and a stable `getRowKey`. The table sorts a copy itself (`sorting="local"`, the default): text naturally for the locale, numbers by size, dates by time, ties in their original order, empty values last. With `sorting="manual"` it never re-sorts, so server-sorted rows are not sorted twice: handle `onSortChange` and pass the new rows. `sortDescriptor` + `onSortChange` control the sort; `defaultSortDescriptor` starts an uncontrolled one. One Tab stop: arrows move between headers and cells, Enter, Space or a click sorts a sortable header. `empty`, `loading` + `loadingLabel` and `error` cover the data states. Keep the plain `Table` for data nobody sorts. See [the proposal](docs/proposals/sortable-table.md). |
| `Tiles`, `Tile`, `Stat` | Small label and value tiles; `Stat` is the headline-number version for KPIs. |
| `Meter` | A flat accent bar for an amount of a known total. |
| `ProgressRing` | The compact round version, for sidebars and rows. |
| `BarChart` | Accent columns for a short series, with the numbers in a hidden table for screen readers. |
| `Steps` | Where someone is in a short series of steps. The current step's number tile tilts. Use `Breadcrumbs` for hierarchical location. |
| `FlowDiagram` | Draws a directed flow of steps as selectable `<button>` cards joined by labelled arrows: left-to-right layers from `start`, routed loops/back-edges, unreachable nodes in a separate band, optional badges and problem summaries, and internal scrolling on narrow screens. |
| `Conversation`, `Bubble` | A chat log and its messages. |
| `ChatPanel` | An agent conversation: optional `header`, a transcript that stays pinned to the newest words while streaming unless the person scrolls up ("Jump to latest" brings them back), an `empty` state and a `composer`. A screen reader hears each assistant message once it is complete, never every streamed word. With `working`, Escape anywhere in the panel calls `onInterrupt` (and a `SidePanel` around it stays open). `layout="docked"` for a narrow column beside a page. Give it a height. |
| `ChatMessage` | One turn: `from` `person`, `assistant` or `system` (a quiet notice), `author`, `time` (written in `en-US` and `UTC` unless you pass `locale`, `timeZone` or your own `formatTime`, so server and browser agree), `streaming` (a caret, and the announcement waits), `copyText` for a Copy button, and `error` with `onRetry`. Pass `RichText` as children for an assistant's Markdown. |
| `ToolCallCard` | One tool call the agent made: `name`, a `summary` of its arguments, `status` (`running`, `done`, `failed`, `approval`) and the result folded inside. With `approval`, `onApprove` and `onReject` add buttons named for the action. |
| `ChatComposer` | The message box: Enter sends, Shift+Enter breaks the line, `attachments` above, `tools` below, and Send becomes Stop (`onInterrupt`) while `working`; the person can keep typing and `onSend` still runs, so the app queues or interrupts. `renderField={(f) => <RichTextField {...f} tools="basic" />}` uses the rich-text field. `dictation` adds the microphone. |
| `SuggestedPrompts` | A row of starting prompts as buttons, for an empty chat or after a reply. |
| `useDictation`, `DictationButton`, `DictationStatusText`, `webSpeechDictation` | Dictation: the Web Speech API where the browser has it, or your own `DictationAdapter` (`isSupported`, `start(handlers)` returning `{ stop }`) for server transcription. Shows the words heard so far, and says what to do when the microphone is blocked or the browser cannot dictate. |
| `RichText` | Markdown drawn as `RichTextField` draws it, read-only: messages, notes, descriptions. Raw HTML is never drawn as HTML; `resolveImage` decides which pictures load, and only a safe address (`safeImageUrl`) is ever loaded or linked. |
| `Suggestion` | A proposed change someone accepts or turns down, from an assistant or an import. |
| `Kbd` | A key cap, such as the K in ⌘K. |
| `AttributionLink` | A small, quiet, app-neutral attribution link for widgets, footers and server-rendered pages. Consumers pass `href` and `label` (or `children`); `external` opens a new tab with `rel="noopener noreferrer"`. Uses `--cn-text-muted` / `--cn-text` so contrast stays >= 4.5:1 across light, dark and custom accents. |
| `Icon` | Canopy's line icons. `iconNames` lists them; `label` makes one meaningful to screen readers. |

### Feedback and overlays

`Tooltip` adds brief optional text to an already named control. It uses React Aria
hooks and React Stately (core runtime dependencies, compatible with React 19).

```tsx
<Tooltip content="Keeps a copy on this device." placement="top"
  trigger={(props, ref) => <Button {...props} ref={ref}>Save a copy</Button>} />
```

Spread the supplied props and attach the ref to the actual focusable control.
Compose overlapping handlers (for example with React Aria's `mergeProps`); retain
the control's own visible name or accessible label. If the control already has
descriptions, pass their space-separated IDs as `aria-describedby` on `Tooltip`
and spread the resulting props onto the control. The existing descriptions stay
attached when help opens and closes. For links, specify
`Tooltip<HTMLAnchorElement>` and return a native link. Focus opens immediately;
Escape closes without moving focus and pressing dismisses. Hover uses `delay`
(1500ms) and `closeDelay` (500ms), including shared warm-up between controls and
pointer travel into the help. `placement` flips at viewport edges; scrolling the
anchor's container dismisses help. Portals retain Canopy theme/brand tokens and
stay within a native dialog's top layer when the trigger is inside one.

Use `defaultOpen` for initial uncontrolled visibility or `open` + `onOpenChange`
for controlled visibility; the parent must accept dismissal requests. `disabled`
disables help only. Empty/whitespace `content` produces no popup. Content is plain
text, with no focusable controls: use Popover for interactive help. Native disabled
controls cannot open help reliably, and touch does not open help. Keep required
instructions, disabled reasons, loading and errors visible beside the control.
The caller owns the trigger's hit area: keep it at least 44px on touch screens,
as the Tooltip stories demonstrate, with room for its outward focus ring.
Storybook's **Feedback / Tooltip** documents all eight state rows and data-state
applicability. See [the proposal](docs/proposals/tooltip.md) for the full contract.

`Popover` opens an anchored interactive modal dialog panel from a button trigger
(using React Aria's `usePopover`, `useDialog`, `useOverlayTrigger`, and `FocusScope`).
Use it for compact forms, filters, links, or secondary actions; use `Tooltip` for
noninteractive help, `Menu` for action lists, and `Dialog` or `Drawer` for longer tasks.

```tsx
<Popover title="Filter items" placement="bottom start"
  trigger={(props, ref) => <Button {...props} ref={ref}>Filters</Button>}>
  {(close) => (
    <Stack gap={4}>
      <TextField label="Keyword" />
      <Button variant="primary" onClick={close}>Apply</Button>
    </Stack>
  )}
</Popover>
```

Provide either `title` (visible heading + close button) or `aria-label` (compact
panel without a heading). `Enter` or `Space` opens the panel; `Tab`/`Shift+Tab`
stay contained inside; `Escape` or an outside press closes it and restores focus
to the trigger. Nested popovers dismiss top-first, and popovers inside a native
`<Dialog>` portal into that dialog's top layer so `Escape` closes the popover
before the dialog. Use `defaultOpen` for uncontrolled state or `open` +
`onOpenChange` for controlled state.

`PopoverSurface` exposes the underlying anchored portal surface for widgets that
bring their own trigger, role, and focus rules: `modal={false}` (with optional
`matchTriggerWidth`) keeps focus on a combobox input while closing on ancestor
scroll and outside press; `modal={true}` contains and restores focus without
forcing initial focus, so a date calendar can focus its own date cell. Both
preserve live Canopy theme, brand, and density tokens across portals. Storybook's
**Feedback / Popover** covers the eight-state applicability matrix and data states.
See [the proposal](docs/proposals/popover.md) for the full contract.

| Component | Use it for |
| --- | --- |
| `Notice` | An inline message: `neutral`, `accent` (tips and progress), `info`, `success`, `warning` or `danger` (errors, announced at once). Status tones include a matching icon by default. |
| `Banner` | Persistent page/section feedback with `info`, `success`, `warning` or `danger`, a heading/body, named action and controlled dismissal. Static by default; opt into dynamic announcements. See [Banner guidance](docs/banner.md). |
| `Tooltip` | Brief optional, noninteractive text for a named focusable control; opens on keyboard focus or delayed hover. |
| `Popover`, `PopoverSurface` | Anchored interactive modal dialog panel (`Popover`) and reusable modal/nonmodal portal positioning surface (`PopoverSurface`) for combobox listboxes and date calendars. |
| `Toast`, `ToastRegion` | What just happened, with optional `tone` (`neutral`, `info`, `success`, `warning`, `danger`) and Undo. Status tones include a matching icon by default. Keep one `ToastRegion` mounted near the root. |
| `Dialog` | A modal with a title, body and footer. `size="lg"` for two-column forms. |
| `HoldButton` | A destructive action confirmed by pressing and holding (Space and Enter hold it too); takes `size="sm"`. Falls back to a `ConfirmDialog` with `confirm="dialog"` or `Canopy confirmStyle="dialog"`. |
| `UndoCard` | What just happened, with Undo while a tilted tile drains (7 seconds by default). Pauses while pointed at or focused. Put it in a `ToastRegion`. |
| `ConfirmDialog` | Asks before an action. Focus starts on Cancel. `tone="danger"` for what cannot be undone. |
| `CommandMenu` | The ⌘K list of actions and places, filtered as you type. The app decides the shortcut. |
| `Spinner`, `Skeleton` | Waiting: a spinner for a moment, skeleton shapes for a slow load. |

Use Banner when the message must stay in the page until resolved or dismissed;
use Notice for a short inline hint and Toast for a recent event. Banner takes
`heading` and body `children`, plus an optional `action` containing a named Button
or link. To dismiss, supply all of `onDismiss`, `dismissLabel` and
`dismissFocusRef` (a surviving enabled element outside the banner). The app removes
the banner; focus inside it moves to that target, and focus elsewhere stays put.
Static banners have no live role, including danger messages. For dynamic messages,
mount an empty Banner with `announcement="polite"` first, then update its body;
use `"assertive"` only for urgent interruptions. Keep the live instance mounted and
avoid announcing the same event through another live region. Place actions outside
the message body with `action`. See **Feedback / Banner** for the complete state
matrix, data examples and keyboard demonstrations.

### Public site (`@canopy-design/blocks`)

For an app's own marketing pages. They use no browser code, so a static site generator can render them at build time (wrap the page in one `<Canopy>` so the brand reaches every piece).

| Component | Use it for |
| --- | --- |
| `SitePage` | The frame: `header`, full-width bands in `main` (centered on a 1200px column) and `footer`. |
| `SiteHeader` | The mark and name linking home, a few `links` (in a row on wide screens, behind a no-script Menu button on a phone) and `actions` such as Sign in and Start. |
| `Hero` | The opening band on the page ground with the page's one `h1`: `title`, `lead`, `actions`, `note`, and a `visual` (such as `SiteShell` or `Screenshot`) beside the words on wide screens. |
| `SiteShell` | Canopy's real app shell composed for a hero: the floating dark sidebar card (with the active brand's tilted mark and tilted current nav tile) beside the white work panel and its peeking tilted deck card. Server-rendered with no focus traps. |
| `SiteSection` | A flat titled band across the surface ladder with an `id` to link to: `title`, `lead`; `tone="sunk"` shifts the band onto the inset surface without nesting cards; `align="center"` centres the heading. |
| `FeatureList`, `FeatureGrid`, `Feature` | Features as hairline-divided Canopy rows led by tilted tiles: an `icon`, optional `color` from `--cn-tag-*`, a `title`, an optional `tag` (such as the plan that has it) and a short description. `FeatureList` is the preferred alias for `FeatureGrid`; both export the same component. |
| `SiteShowcase` | Words beside a picture of the product: an h3 `title`, a line or two, `points` with checks, and a `visual`. `reverse` puts the picture on the left, to alternate down a page; on a phone the words come first. Stack several in a `SiteSection` to tell a story. |
| `Screenshot` | A real screenshot, framed with a crisp hairline edge: `src`, required `alt`, `width` and `height`, an optional `darkSrc` shown when the visitor's system is dark, a `caption`, and `loading` (`eager` for the hero's, which sets `fetchPriority="high"`). |
| `PlanCard` | One plan on a single containment layer: `name`, `price`, `period`, `alt` price, `description`, `features` and an `action`. `featured` adds the accent edge, tilted deck peek and `badge`. Put plans in a `Grid` inside a `SiteSection`. |
| `SiteFooter` | The mark and a `note`, then `groups` of links. |
| `ButtonLink` | A link that looks like a `Button`, for actions that go to another page. Marketing buttons stand 44px tall; `size="lg"` stands 48px tall for heroes. |

**Migration notes (`@canopy-design/blocks`):**
- Every existing export and prop continues to work without breaking changes.
- `eyebrow` on `Hero`, `SiteSection` and `SiteShowcase` is **deprecated**: Canopy avoids announcing labels above headings. Existing callers still render cleanly; when updating a page, fold the plain label into `title` or put any real fact in `lead` or `note`.
- `FeatureGrid` now renders horizontal Canopy rows led by tilted tiles instead of equal bordered cards (avoiding nested cards inside `SiteSection`). You can keep importing `FeatureGrid` or switch to the `FeatureList` alias.
- Pass `<SiteShell>` (or a `<Screenshot>`) to `Hero`'s `visual` prop so the hero shows the real workspace shell with its dark sidebar card and tilted deck above the fold.

### Helpers

`formatBytes`, `filesOf` and `safeImageUrl` come from `@canopy-design/rich-text`; the other entries come from core.

| Export | Use it for |
| --- | --- |
| `useBrand()` | Read the app's brand inside a component. |
| `checkAccent`, `deriveAccent`, `deriveDarkNav`, `mix`, `contrast`, `isHex` | Accent and dark-nav math for tests, PDF themes and emails. |
| `initialsOf`, `maskEmail`, `nameFromEmail` | Small helpers for account screens. |
| `attributionLinkHtml` | Renders an escaped `<a class="cn-attribution">` string for non-React server HTML and outgoing HTML emails (`inlineStyles: true` or `'dark'`). |
| `layoutFlow` | Pure deterministic left-to-right layered layout helper behind `FlowDiagram`, returning positioned cards and routed SVG connector paths without browser globals. |
| `formatBytes`, `filesOf`, `safeImageUrl` | "3.1 MB" for a file size; the files in a paste or drop; a picture address if it is safe to load and link (web, object URL, raster `data:`, same site), else null. |
| `cx` | Joins class names, skipping falsy ones. |

## Screen recipes

### A list page

```tsx
<PageHeader title="Inbox" badge={<Badge>{open.length} open</Badge>} actions={<Button variant="primary" icon="plus">Add</Button>} />
<Inline justify="between">
  <Chips label="Filter">…</Chips>
  <Segmented label="Layout" value={layout} options={layouts} onChange={setLayout} />
</Inline>
{open.length === 0 ? (
  <EmptyState icon="inbox" title="Nothing here yet" action={<Button variant="primary">Add the first one</Button>}>New items land here.</EmptyState>
) : (
  <Section title="Today" count={today.length} size="sm">
    <List label="Today">
      {today.map((t) => (
        <Row key={t.id} lead={<Check label={`Complete ${t.title}`} />} title={t.title} meta={<Tag color="var(--cn-tag-blue)">Work</Tag>} actions={<Menu label={`More for ${t.title}`} iconOnly items={…} />} />
      ))}
    </List>
  </Section>
)}
```

### A settings page

```tsx
<PageHeader title="Settings" actions={<SaveStatus state={save} />} />
<Tabs label="Settings" value={tab} onChange={setTab} tabs={[
  { value: 'general', label: 'General', content: (
    <Stack gap={6}>
      <Switch label="Start the week on Monday" checked={monday} onChange={…} />
      <RadioGroup label="Paper size" value={size} onChange={setSize} options={…} direction="row" />
    </Stack>
  ) },
  { value: 'account', label: 'Account', content: <Grid><TextField label="Name" … /><TextField label="Email" … /></Grid> },
]} />
```

### An assistant conversation

```tsx
<Conversation>
  {messages.map((m) => (
    <Stack key={m.id} gap={3}>
      <Bubble from={m.mine ? 'mine' : 'theirs'} initials={m.mine ? 'Y' : typeof brand.glyph === 'string' ? brand.glyph : 'A'} author={m.mine ? 'You' : 'Assistant'}>{m.text}</Bubble>
      {m.proposals.map((p) => (
        <Suggestion key={p.id} indent title={p.summary} detail={p.detail} outcome={p.answered ? 'Added' : undefined}
          actions={<><Button size="sm" variant="primary" icon="check">Add it</Button><Button size="sm">No thanks</Button></>} />
      ))}
    </Stack>
  ))}
</Conversation>
```

### An agent chat

```tsx
<ChatPanel
  label="Conversation with the assistant"
  working={working}
  onInterrupt={stop}
  empty={<SuggestedPrompts prompts={prompts} onPick={send} />}
  composer={
    <ChatComposer value={draft} onChange={setDraft} onSend={() => send(draft)} working={working} onInterrupt={stop} dictation
      renderField={(f) => <RichTextField {...f} tools="basic" rows={1} maxRows={8} />} />
  }
>
  {turns.map((t) =>
    t.kind === 'tool' ? (
      <ToolCallCard key={t.id} name={t.name} summary={t.summary} status={t.status} onApprove={() => approve(t.id)} onReject={() => reject(t.id)}>{t.result}</ToolCallCard>
    ) : (
      <ChatMessage key={t.id} from={t.from} author={t.from === 'person' ? 'You' : 'Assistant'} time={t.time} streaming={t.streaming} copyText={t.text}>
        {t.from === 'assistant' ? <RichText value={t.text} /> : t.text}
      </ChatMessage>
    ),
  )}
</ChatPanel>
```

### On a phone

`AppShell` stacks the sidebar above the work panel below 720px. For a phone-first app, hide the sidebar there, put the main places in a `TabBar`, and open the full `Sidebar` in `<Drawer tone="dark" hideTitle title="Navigation">`. Short tasks open in a `BottomSheet` rather than a `Dialog`, and a page's main actions go in a `StickyActionBar`. Row actions show without hover on touch screens. Below 720px and on touch screens every control under 44px (40px and 32px buttons, hold buttons, icon buttons, chips, checks, switches, segments, tabs, nav items) keeps a 44 x 44px hit area without growing on screen. Buttons in a `StickyActionBar` are drawn 44px tall there, and fields render at 16px on coarse pointers so mobile browsers do not zoom on focus.

## Tokens

- `styles/tokens.css`: CSS custom properties, light and dark. `tokens.json` holds the same values for code that is not CSS, such as PDF themes.
- `styles/canopy.css`: core component classes (`cn-*`). It imports the tokens. Optional styles live in `packages/rich-text/styles/rich-text.css` and `packages/blocks/styles/blocks.css`.

Text classes: `cn-display` with `cn-h1` or `cn-h2` for titles, `cn-h3` for section headings, `cn-soft` and `cn-muted` for quieter colors, `cn-eyebrow` for quiet 12px sentence-case labels, and `cn-small` (13px) for hints and notes beside fields. Use `cn-small` in place of an inline `font-size`, and add `cn-muted` to quiet it.

The tokens an app reads most:

| Token | Meaning |
| --- | --- |
| `--cn-ground` | The page behind the panels. |
| `--cn-surface`, `--cn-surface-sunk`, `--cn-surface-hover` | Panels, grey insets, hover. |
| `--cn-surface-raised` | Menus, dialogs, sheets and drawers. The same as the surface in light; lighter than it in dark, so raised things read as raised without heavy black shadows. |
| `--cn-text`, `--cn-text-soft`, `--cn-text-muted`, `--cn-text-faint` | Body text, secondary text, quiet labels, finished items, warmed to share the ground's stone hue. All reach 4.5:1 on every surface. |
| `--cn-nav`, `--cn-nav-raised`, `--cn-nav-text`, `--cn-nav-muted` | The floating dark sidebar card, top bar, tab bar and toast. Warm charcoal in light mode; tinted 26% with `--cn-accent` in dark mode so the card stays distinct from ground and work panel. |
| `--cn-border`, `--cn-line` | Card borders and dividers; hairlines between rows. |
| `--cn-edge`, `--cn-track-off` | Control edges (inputs, selects, checks, radios, color swatches) and switch off tracks. All reach 3:1 on every surface. |
| `--cn-accent` and its tints | `-soft`, `-ink`, `-on-dark`, `-active`, `-avatar`, all derived in OKLCH. |
| `--cn-success`, `--cn-warning`, `--cn-info`, `--cn-danger` | Status colors in both themes, each with derived `-soft` fill and `-ink` text meeting 4.5:1. Never rely on status color alone: pair with an icon or words. |
| `--cn-focus` | The warm focus ring. |
| `--cn-tag-*` | The category palette: blue, amber, violet, rose, teal, orange. |
| `--cn-text-xs` to `--cn-text-4xl` | The type steps: xs 12, sm 13, md 14 (body), lg 16, xl 18, 2xl 23, 3xl 28, 4xl 36px. `--cn-text-hero` (36 to 58px with the window) is kept for the sign-in tagline alone. |
| `--cn-space-1` to `--cn-space-8` | 4, 6, 8, 10, 12, 16, 24, 32px. Larger insets add two steps, as in `calc(var(--cn-space-8) + var(--cn-space-5))`. |
| `--cn-control-h`, `--cn-control-h-sm` | The two shared control heights: 40px comfortable and 32px compact or `size="sm"`, shared by buttons, text fields, selects, search fields, hold buttons, segmented controls, color fields and copy fields so mixed rows line up. |
| `--cn-radius-xs` to `--cn-radius-xl`, `--cn-radius-pill` | The corner steps: xs 7, sm 10, md 12, lg 14, xl 18, and the pill. An inner corner is its container's step minus the inset between them, as in `calc(var(--cn-radius-lg) - var(--cn-space-1))`. The role names `shell`, `panel`, `control`, `nav` and `check` stay as aliases of xl, lg, md, sm and xs. |
| `--cn-shadow-sm`, `-md`, `-lg` | Elevation: sm lifts a knob or picked segment, md floats a menu, toast or bar, lg holds a dialog, sheet or drawer. In dark they add a hairline edge instead of more black. |
| `--cn-layer-*` | Stacking, lowest first: `sticky` 20 (action bar), `float` 30 (menus, tab bar), `bar` 35 (top bar, open phone nav), `overlay` 40 (side panel over the page), `toast` 50. |
| `--cn-duration-fast`, `-base`, `-slow` | 120ms for hover and color changes, 180ms for panels arriving, 240ms for tiles settling. |
| `--cn-nav-strong`, `--cn-thumb`, `--cn-shade`, `--cn-scrim` | Fixed colors: the strongest text on the dark nav, toast and hero; a switch knob; what a pressed fill darkens toward; the veil behind a dialog. |
| `--cn-tilt` | The tilt for what is chosen, done or yours. Follows `--cn-mark-tilt` (-7deg), so `tilt: false` straightens it. |
| `--cn-ease-snap`, `--cn-hold-duration`, `--cn-undo-duration` | Motion for the signature moments: a springy settle, kept for tilt; 1200ms to hold; 7000ms to undo. |

Components take every size from these scales; `test/scales.test.ts` checks it. The raw values left are deliberate:

- Spacing: 1px and 2px optical nudges, such as the 1px gap between nav rows.
- Corners: `0`, `50%` for circles, and details of 4px or less (a tab's underline, a bar's foot, a speech bubble's tail).
- Layers: small local numbers (-1 to 3) inside a component that isolates its own stacking.
- Motion: the looping spinner and skeleton shimmer keep their own periods.
- Color: the select chevron's grey sits inside its data URL.

### Comfortable and compact density

Canopy defaults to comfortable density. Choose compact density on a provider or a document root.

```tsx
<Canopy brand={brand} density="compact">
  <App />
</Canopy>
```

```html
<html data-density="compact">
```

The nearest explicit setting wins. A nested provider inherits density when omitted, and `density="comfortable"` restores comfortable spacing for its subtree. Compact density reduces list and table padding and tightens sidebar links, top-bar links and tabs. Standard controls use the existing 32px height in compact mode. Explicit `size="sm"` controls keep their small styling in either mode. Controls and navigation retain 44px touch targets on coarse pointers.

Use the **Density** toolbar on Storybook's **Foundations / Overview / Density** story to compare the two modes with any theme and brand.

## Work on Canopy itself

Read `CLAUDE.md` first. In short: keep components app-neutral, update Storybook in the same change as anything you add or change (a story for every component, Foundations for tokens, this README for the catalog), keep `tokens.json` and `styles/tokens.css` in step, and branch from `develop` (git-flow, `docs/branching.md`).

```
pnpm install
pnpm demo        # every component, with a brand switcher and ?theme=dark, ?screen=signin
pnpm storybook   # every component as stories, with brand, theme and density in the toolbar
pnpm test
pnpm typecheck
pnpm build       # builds core, then both optional packages to their own dist/
pnpm check:pack  # installs tarballs outside the workspace; checks core alone and both siblings
```

Each package publishes only its own `dist/`, README and license. Stories, tests and the demo import source directly, so you never need to build while you work. `scripts/build.mjs` runs `tsc`, adds `'use client'` and copies each package's CSS (plus the core tokens). `pnpm --filter @canopy-design/rich-text build` or `pnpm --filter @canopy-design/blocks build` builds one sibling after core has been built. Each package also rebuilds itself on pack.

`scripts/pack-check.mjs` installs the core tarball alone and rejects any Tiptap in its installed dependency tree, then installs all three tarballs together. It checks server rendering, shared branding, CSS exports, and types under both `NodeNext` and `Bundler`.

### Live samples

Storybook is published at https://canopy-design.cjay.io on every push to `develop`. Only cjay.martin@gmail.com can open it: Cloudflare Access asks for that address and emails a one-time code.

Stories live in `stories/`. Each component has one, and every change to a component, token or rule updates its story in the same pull request (see "Keep Storybook current" in `CLAUDE.md`). The toolbar switches the brand (accent, mark and name) plus theme and density, and the Accessibility panel flags contrast and labelling problems.

It runs as a Worker serving static files (`wrangler.jsonc`), reachable only on its custom domain. `.github/workflows/storybook.yml` builds it, makes sure the Access app and allow policy exist (`scripts/cloudflare-access.mjs ensure`), deploys, and then checks that an anonymous visitor is sent to sign in (`verify`). To allow more people, add their address to `ALLOWED_EMAILS` in that script.

One-time setup:

1. Cloudflare Zero Trust is turned on for the account that holds `cjay.io` (any plan, including Free). One-time PIN sign-in is on by default.
2. An API token with Account › Workers Scripts › Edit, Account › Access: Apps and Policies › Edit, and for the `cjay.io` zone: Workers Routes › Edit, DNS › Edit and Zone › Read.
3. Repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

### Release

Bump `version` in all three package manifests together on `develop`, then merge `develop` to `main`. That is the whole release: the push to `main` runs `.github/workflows/publish.yml`, which publishes the new version to npm, tags the commit `vX.Y.Z` (unless an `X.Y.Z` or `vX.Y.Z` tag already exists) and opens a GitHub release with generated notes. A push to `main` whose version is already on npm stops after a quick check, so nothing is published twice. Pushing a tag by hand still works too:

```
git fetch origin && git tag 0.5.0 origin/main && git push origin 0.5.0
```

The workflow (`scripts/npm-publish.mjs`) checks that a tag matches `version`, preflights GitHub Actions OIDC trusted-publisher token exchange across all three packages before running the full test/build suite (so any npmjs.com trust mismatch surfaces directly instead of being masked behind `npm publish`'s generic `ENEEDAUTH`), runs the checks, and publishes core and both optional packages to npm (skipping any package version already on npm if a run is retried). It holds no npm token: each package names this workflow and the `npm-publish` environment as its trusted publisher, and npm checks the workflow's OIDC identity instead (so `actions/setup-node` must not set `registry-url`, whose placeholder auth token would suppress OIDC). npm accepts that only from GitHub-hosted runners, so the publish job runs on `ubuntu-latest`. The jobs that request an OIDC token run in the `npm-publish` GitHub environment, which admits only `main`, `release/*` and release tags (`v*`, `[0-9]*`), and repository rulesets let only admins and the Aidelix release app push those refs and `develop`. A run on any other ref, pushed or by hand, fails at that job before it can get a token. To rerun a release by hand, use `gh workflow run publish.yml -R cjay-io/canopy-design --ref main` (or `--ref release/X.Y.Z` for the staged preflight and dry run). A version can be published only once. Apps move to the new version by changing the version in their dependency.

Breaking changes to a class name, a token name or a component prop need a major version.
