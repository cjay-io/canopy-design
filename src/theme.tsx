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
 * The hexagon tile's outline on a 28 x 28 viewBox, straight (the tile tilts it): a pointy-top hexagon
 * with its points at y 0.8 and 27.2 and its sides at x 3.95 and 24.05, each corner rounded over 2.2
 * units of its edges. It is deliberately about 12% narrower than a regular hexagon: that is the
 * outline chosen for the first hexagon brand, and it sits closer around a drawn glyph. Draw an app icon
 * for a hexagon brand from this path so it matches the Mark: fill it with the accent, rotate it by
 * the mark tilt around (14 14), and put the glyph on it.
 */
export const MARK_HEXAGON_PATH =
  'M12.16 2.01 Q14.00 0.80 15.84 2.01 L22.21 6.19 Q24.05 7.40 24.05 9.60 L24.05 18.40 Q24.05 20.60 22.21 21.81 L15.84 25.99 Q14.00 27.20 12.16 25.99 L5.79 21.81 Q3.95 20.60 3.95 18.40 L3.95 9.60 Q3.95 7.40 5.79 6.19 Z';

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

export type Density = 'comfortable' | 'compact';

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
  /** Sets density for this subtree. Omit to inherit the surrounding density. */
  density?: Density;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Root of every Canopy screen. Sets the accent once; every tint follows from it. A brand with tilt false also zeroes the mark tilt. */
export function Canopy({ brand, theme, density, confirmStyle = 'hold', className, style, children }: CanopyProps) {
  return (
    <BrandContext.Provider value={brand}>
      <ConfirmStyleContext.Provider value={confirmStyle}>
        <div
          className={cx('cn-root', className)}
          data-theme={theme}
          data-density={density}
          style={{ '--cn-accent': brand.accent, ...(brand.tilt === false ? { '--cn-mark-tilt': '0deg' } : {}), ...style } as CSSProperties}
        >
          {children}
        </div>
      </ConfirmStyleContext.Provider>
    </BrandContext.Provider>
  );
}
