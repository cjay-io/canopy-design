import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const config: StorybookConfig = {
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  core: { disableTelemetry: true },
  // Use one source instance of the provider across workspace packages.
  viteFinal: (config) => mergeConfig(config, {
    resolve: { alias: { '@canopy-design/react': fileURLToPath(new URL('../src/index.ts', import.meta.url)) } },
  }),
};

export default config;
