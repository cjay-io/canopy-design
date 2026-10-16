import type { AppBrand } from '../src/index.js';

// Sample brands for the Storybook toolbar. Bracketed names stand in for apps that do not exist yet.
export const BRANDS: Record<string, AppBrand> = {
  resumate: { name: 'resumate', accent: '#1F64B5', glyph: 'R' },
  tickoff: { name: 'tickoff', accent: '#1A7F53' },
  notes: { name: '[Notes app]', accent: '#5B3BE0', glyph: 'N' },
  budget: { name: '[Budget app]', accent: '#C2531A', glyph: 'B' },
};
