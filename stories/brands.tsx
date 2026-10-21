import type { AppBrand } from '../src/index.js';

// Sample brands for the Storybook toolbar. Bracketed names stand in for apps that do not exist yet.
// A drawn mark: a speech bubble with a crenellated top, in currentColor so the tile paints it.
const bubble = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path fillRule="evenodd" d="M3 4h4v3h3V4h4v3h3V4h4v10.5a2.5 2.5 0 0 1-2.5 2.5H11l-5 4v-4h-.5A2.5 2.5 0 0 1 3 14.5ZM6.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM10.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM14.5 12a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0Z" />
  </svg>
);

export const BRANDS: Record<string, AppBrand> = {
  resumate: { name: 'resumate', accent: '#1F64B5', glyph: 'R' },
  tickoff: { name: 'tickoff', accent: '#1A7F53' },
  supportress: { name: 'supportress', accent: '#7A2E8E', glyph: bubble, tilt: false },
  notes: { name: '[Notes app]', accent: '#5B3BE0', glyph: 'N' },
  budget: { name: '[Budget app]', accent: '#C2531A', glyph: 'B' },
};
