import type { Decorator, Preview } from '@storybook/react-vite';
import '../styles/canopy.css';
import '../packages/rich-text/styles/rich-text.css';
import '../packages/blocks/styles/blocks.css';
import { Canopy } from '../src/index.js';
import { BRANDS } from '../stories/brands.js';

// Every story renders inside <Canopy>, so the toolbar's brand, theme and density apply everywhere.
// Full-page stories set `parameters.page` to drop the padding.
const withCanopy: Decorator = (Story, { globals, parameters }) => {
  const brand = BRANDS[globals.brand as string] ?? BRANDS.tickoff!;
  const theme = globals.theme === 'light' || globals.theme === 'dark' ? globals.theme : undefined;
  const density = globals.density === 'compact' ? 'compact' : 'comfortable';
  const page = parameters.page === true;
  return (
    <Canopy brand={brand} theme={theme} density={density} style={{ minHeight: '100vh', padding: page ? 0 : 24 }}>
      <Story />
    </Canopy>
  );
};

const preview: Preview = {
  decorators: [withCanopy],
  parameters: {
    layout: 'fullscreen',
    controls: { matchers: { color: /(color|accent|ring|hue)$/i } },
    a11y: { test: 'error' },
  },
  globalTypes: {
    brand: {
      description: 'App brand: accent, mark and name',
      toolbar: {
        title: 'Brand',
        icon: 'paintbrush',
        items: Object.entries(BRANDS).map(([value, b]) => ({ value, title: b.name })),
        dynamicTitle: true,
      },
    },
    density: {
      description: 'Spacing for rows, navigation and controls',
      toolbar: {
        title: 'Density',
        icon: 'listunordered',
        items: [
          { value: 'comfortable', title: 'Comfortable' },
          { value: 'compact', title: 'Compact' },
        ],
        dynamicTitle: true,
      },
    },
    theme: {
      description: 'Light, dark or follow the system',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'auto', title: 'Theme: system' },
          { value: 'light', title: 'Theme: light' },
          { value: 'dark', title: 'Theme: dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { brand: 'tickoff', theme: 'auto', density: 'comfortable' },
  tags: ['autodocs'],
};

export default preview;
