import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { cx } from './cx.js';

/** What an app changes about Canopy: its accent color, its mark, its name, whether the mark tilts, and the shape of its tile. */
export interface AppBrand {
  name: string;
  accent: string;
  /**
   * What sits on the mark tile: a letter or short glyph, or an inline SVG drawn
   * in currentColor on a square viewBox, which the tile sizes. Leave it out for
   * the check mark.
   */
  glyph?: ReactNode;
  /** Whether the mark tile leans at Canopy's tilt. Leave it out for the tilt; false sits it straight, for a more formal app. */
  tilt?: boolean;
  /**
   * The shape of the mark tile. Leave it out for Canopy's rounded square; 'hexagon' draws a
   * rounded, pointy-top hexagon (MARK_HEXAGON_PATH) that tilts the same way.
   */
  shape?: MarkShape;
  /**
   * A short stage label drawn as a small pill after the name in the sidebar and
   * the site header, such as "Early access" during a launch. Leave it out for none.
   */
  label?: string;
}

/** The mark tile's outline: Canopy's rounded square, or a rounded pointy-top hexagon. */
export type MarkShape = 'square' | 'hexagon';

/**
 * The hexagon tile's outline on a 28 x 28 viewBox, straight (the tile tilts it): a regular pointy-top
 * hexagon of radius 13.2 around (14 14), each corner rounded over 2.2 units of its edges. Draw an app icon
 * for a hexagon brand from this path so it matches the Mark: fill it with the accent, rotate it by
 * the mark tilt around (14 14), and put the glyph on it.
 */
export const MARK_HEXAGON_PATH =
  'M12.09 1.90 Q14.00 0.80 15.91 1.90 L23.53 6.30 Q25.43 7.40 25.43 9.60 L25.43 18.40 Q25.43 20.60 23.53 21.70 L15.91 26.10 Q14.00 27.20 12.09 26.10 L4.47 21.70 Q2.57 20.60 2.57 18.40 L2.57 9.60 Q2.57 7.40 4.47 6.30 Z';

const BrandContext = createContext<AppBrand>({ name: 'App', accent: '#1A7F53' });

export function useBrand(): AppBrand {
  return useContext(BrandContext);
}

/** How Canopy asks before a destructive action: a press-and-hold, or the classic "Are you sure?" dialog. */
export type ConfirmStyle = 'hold' | 'dialog';

const ConfirmStyleContext = createContext<ConfirmStyle>('hold');

/** The confirm style set on the nearest Canopy root: 'hold' unless the app or the person chose 'dialog'. */
export function useConfirmStyle(): ConfirmStyle {
  return useContext(ConfirmStyleContext);
}

export interface CanopyProps {
  brand: AppBrand;
  /**
   * How HoldButtons ask before acting. Leave it out for a press-and-hold. Pass 'dialog' to ask with
   * the classic "Are you sure?" dialog everywhere instead, for example when a person turns holding
   * off in their settings because it is hard for them.
   */
  confirmStyle?: ConfirmStyle;
  /** Forces a theme for this subtree. Leave it out to follow the system setting. */
  theme?: 'light' | 'dark';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Root of every Canopy screen. Sets the accent once; every tint follows from it. A brand with tilt false also zeroes the mark tilt. */
export function Canopy({ brand, theme, confirmStyle = 'hold', className, style, children }: CanopyProps) {
  return (
    <BrandContext.Provider value={brand}>
      <ConfirmStyleContext.Provider value={confirmStyle}>
        <div
          className={cx('cn-root', className)}
          data-theme={theme}
          style={{ '--cn-accent': brand.accent, ...(brand.tilt === false ? { '--cn-mark-tilt': '0deg' } : {}), ...style } as CSSProperties}
        >
          {children}
        </div>
      </ConfirmStyleContext.Provider>
    </BrandContext.Provider>
  );
}
