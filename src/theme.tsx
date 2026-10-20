import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { cx } from './cx.js';

/** What an app changes about Canopy: its accent color, its mark and its name. */
export interface AppBrand {
  name: string;
  accent: string;
  /**
   * What sits on the mark tile: a letter or short glyph, or an inline SVG drawn
   * in currentColor on a square viewBox, which the tile sizes. Leave it out for
   * the check mark.
   */
  glyph?: ReactNode;
}

const BrandContext = createContext<AppBrand>({ name: 'App', accent: '#1A7F53' });

export function useBrand(): AppBrand {
  return useContext(BrandContext);
}

export interface CanopyProps {
  brand: AppBrand;
  /** Forces a theme for this subtree. Leave it out to follow the system setting. */
  theme?: 'light' | 'dark';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Root of every Canopy screen. Sets the accent once; every tint follows from it. */
export function Canopy({ brand, theme, className, style, children }: CanopyProps) {
  return (
    <BrandContext.Provider value={brand}>
      <div
        className={cx('cn-root', className)}
        data-theme={theme}
        style={{ '--cn-accent': brand.accent, ...style } as CSSProperties}
      >
        {children}
      </div>
    </BrandContext.Provider>
  );
}
