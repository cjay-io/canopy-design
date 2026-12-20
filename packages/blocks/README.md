# Canopy blocks

Optional public-site components for React 19 (`SitePage`, `SiteHeader`, `Hero`, `SiteShell`, `SiteSection`, `FeatureList` / `FeatureGrid`, `Feature`, `SiteShowcase`, `Screenshot`, `PlanCard`, `SiteFooter`, `ButtonLink`). Install this package alongside `@canopy-design/react` at the same version.

```tsx
import '@canopy-design/react/canopy.css';
import '@canopy-design/blocks/blocks.css';
```

Wrap components in the core `Canopy` provider. All components render on the server with no browser code.

## Migration notes

- All existing exports and props remain supported.
- `eyebrow` on `Hero`, `SiteSection`, and `SiteShowcase` is deprecated; move the plain heading into `title` or put real facts into `lead` or `note`.
- `FeatureGrid` (aliased as `FeatureList`) renders hairline-divided rows led by tilted Canopy tiles rather than boxed cards, and `SiteSection` renders flat bands so plans and screenshots never sit as cards inside cards.
- Pass `SiteShell` or `Screenshot` to `Hero`'s `visual` prop to show the dark sidebar card, white work panel, and tilted deck above the fold.

See the repository README for the full catalog, registry access, and migration steps.
