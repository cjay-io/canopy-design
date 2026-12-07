import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { chromium } from 'playwright';
import { defineConfig } from 'vitest/config';

const alias = { '@canopy-design/react': fileURLToPath(new URL('./src/index.ts', import.meta.url)) };

function resolveChromiumPath(): string | undefined {
  if (existsSync(chromium.executablePath())) return undefined;
  for (const candidate of [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (candidate && existsSync(candidate)) return candidate;
  }
  return undefined;
}

const executablePath = resolveChromiumPath();

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: 'unit',
          include: ['test/**/*.test.{ts,tsx}', 'packages/*/test/**/*.test.{ts,tsx}'],
          exclude: ['**/*.browser.test.{ts,tsx}'],
        },
      },
      {
        plugins: [react()],
        resolve: { alias },
        optimizeDeps: {
          include: [
            '@internationalized/date',
            'react-aria/FocusScope',
            'react-aria/I18nProvider',
            'react-aria/Overlay',
            'react-aria/SSRProvider',
            'react-aria/mergeProps',
            'react-aria/useButton',
            'react-aria/useComboBox',
            'react-aria/useFilter',
            'react-aria/useListBox',
            'react-aria/useCalendar',
            'react-aria/useDateField',
            'react-aria/useDatePicker',
            'react-aria/useDialog',
            'react-aria/useFocusRing',
            'react-aria/useInteractOutside',
            'react-aria/useOverlayPosition',
            'react-aria/useOverlayTrigger',
            'react-aria/usePopover',
            'react-aria/useTooltipTrigger',
            'react-stately/Item',
            'react-stately/useComboBoxState',
            'react-stately/useCalendarState',
            'react-stately/useDateFieldState',
            'react-stately/useDatePickerState',
            'react-stately/useOverlayTriggerState',
            'react-stately/useTooltipTriggerState',
          ],
        },
        test: {
          name: 'browser',
          include: ['test/**/*.browser.test.{ts,tsx}'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(executablePath ? { launchOptions: { executablePath } } : undefined),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
