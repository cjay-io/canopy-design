import type { AppBrand } from '../src/index.js';

// Sample brands for the Storybook toolbar. Bracketed names stand in for apps that do not exist yet.
// Tailorleaf's mark: a leaf with a running stitch for a midrib, the stitches cut out (even-odd) so it stays one color.
const stitchedLeaf = (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M5.2 22.6 C 4.2 13.2, 10.6 5.6, 23.4 4.6 C 23.8 16.6, 16.4 23.6, 5.2 22.6 Z M8.6 19.6 l2.4 -2.4 l1.2 1.2 l-2.4 2.4 Z M12.4 15.8 l2.4 -2.4 l1.2 1.2 l-2.4 2.4 Z M16.2 12 l2.4 -2.4 l1.2 1.2 l-2.4 2.4 Z"
    />
    <path d="M5 23 L 2.4 25.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
// A drawn mark: a speech bubble with a crenellated top, in currentColor so the tile paints it.
const bubble = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path fillRule="evenodd" d="M3 4h4v3h3V4h4v3h3V4h4v10.5a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4h-.5A2.5 2.5 0 0 1 3 14.5ZM6.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM14.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0Z" />
  </svg>
);

// A hexagon tile (shape: 'hexagon') with a drawn mark: a thumbprint whorl in straight strokes.
const whorl = (
  <svg viewBox="0.8 1.4 26.4 26.4" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="7.59,19.00 7.59,10.20 14.00,5.80 20.41,10.20 20.41,19.00 14.00,23.40" />
      <polyline points="9.76,11.55 14.00,8.50 18.24,11.55 18.24,17.65 14.00,20.70 9.76,17.65" />
      <polyline points="14.00,18.00 11.92,16.30 11.92,12.90 14.00,11.20 16.08,12.90 16.08,16.30" />
      <polyline points="13.40,14.40 14.60,15.20" />
    </g>
  </svg>
);

export const BRANDS: Record<string, AppBrand> = {
  tailorleaf: { name: 'tailorleaf', accent: '#4E7D1E', glyph: stitchedLeaf },
  tickoff: { name: 'tickoff', accent: '#1A7F53' },
  supportress: { name: 'supportress', accent: '#7A2E8E', glyph: bubble, tilt: false },
  agentthumbs: { name: 'Agent Thumbs', accent: '#1F5BD6', glyph: whorl, shape: 'hexagon' },
  notes: { name: '[Notes app]', accent: '#5B3BE0', glyph: 'N' },
  budget: { name: '[Budget app]', accent: '#C2531A', glyph: 'B' },
};
