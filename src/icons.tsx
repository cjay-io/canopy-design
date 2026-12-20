import type { SVGProps } from 'react';

// Canopy icons: 24px grid, round caps, drawn with currentColor.
const PATHS = {
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  bell: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 21h4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17" />
    </>
  ),
  comment: <path d="M4 5h16v11H9l-5 4z" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="19" cy="12" r="1.2" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
      <circle cx="16" cy="7" r="2" />
      <circle cx="10" cy="17" r="2" />
    </>
  ),
  chevronRight: <path d="M9 6l6 6-6 6" />,
  arrowRight: <path d="M4 12h15M13 6l6 6-6 6" />,
  chevronUpDown: <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="12" r="4" />
      <path d="M12 12h9M18 12v3M21 12v2" />
    </>
  ),
  signOut: <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h11" />,
  upload: <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  download: <path d="M12 4v12M7 11l5 5 5-5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  send: <path d="M4 12l16-8-6 16-2.5-6.5z" />,
  sparkle: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" />
    </>
  ),
  copy: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  stop: <rect x="6.5" y="6.5" width="11" height="11" rx="2" />,
  refresh: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  tool: <path d="M10.5 13.5L4.5 19.5M14 4.2a5 5 0 1 0 5.8 5.8H16.5L14 7.5z" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  arrowLeft: <path d="M20 12H5M11 6l-6 6 6 6" />,
  chevronDown: <path d="M6 9l6 6 6-6" />,
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  home: <path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />,
  inbox: <path d="M4 13l2.5-8h11L20 13v6H4zM4 13h5l1 2h4l1-2h5" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  filter: <path d="M4 5h16l-6 7.5V19l-4-2v-4.5z" />,
  star: <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />,
  user: (
    <>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.2" />
    </>
  ),
  warning: (
    <>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4.5M12 17.3v.2" />
    </>
  ),
  danger: (
    <>
      <path d="M8.5 3.5h7l5 5v7l-5 5h-7l-5-5v-7z" />
      <path d="M12 8.2v4.6M12 16v.2" />
    </>
  ),
  // Text formatting, for RichTextField's bar.
  bold: <path d="M7 5h5.5a3.5 3.5 0 0 1 0 7H7zM7 12h6.5a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M11 5h7M6 19h7M14.5 5l-5 14" />,
  strike: <path d="M4 12h16M16.5 7.5C16 6 14.4 5 12 5 9.4 5 7.5 6.3 7.5 8.3c0 1.4.9 2.4 2.6 3M7.5 16.2C8 17.9 9.7 19 12 19c2.7 0 4.5-1.3 4.5-3.3 0-.8-.3-1.5-.8-2" />,
  code: <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />,
  heading: <path d="M6 5v14M16 5v14M6 12h10" />,
  listBullet: (
    <>
      <path d="M10 7h10M10 12h10M10 17h10" />
      <circle cx="5.5" cy="7" r="1.2" />
      <circle cx="5.5" cy="12" r="1.2" />
      <circle cx="5.5" cy="17" r="1.2" />
    </>
  ),
  listNumbered: <path d="M10 7h10M10 12h10M10 17h10M4.5 5.5L6 4.5v5M4.2 14.2a1.4 1.4 0 0 1 2.7.4c0 1-2.7 1.8-2.7 3.2h2.8" />,
  listCheck: (
    <>
      <path d="M11 7h9M11 17h9" />
      <rect x="3.5" y="4.5" width="5" height="5" rx="1.2" />
      <path d="M3.8 16.8l1.6 1.6 3-3.2" />
    </>
  ),
  quote: <path d="M5 7h5v5H7.5c0 2.3-.8 3.8-2.5 5M14 7h5v5h-2.5c0 2.3-.8 3.8-2.5 5" />,
  codeBlock: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <path d="M10 9.5L7.5 12l2.5 2.5M14 9.5l2.5 2.5-2.5 2.5" />
    </>
  ),
  divider: <path d="M4 12h16M8 7h8M8 17h8" />,
  table: (
    <>
      <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
      <path d="M3.5 10h17M3.5 14.5h17M10 5v14" />
    </>
  ),
  rowAdd: (
    <>
      <rect x="3.5" y="4" width="17" height="7" rx="2" />
      <path d="M12 14v7M8.5 17.5h7" />
    </>
  ),
  columnAdd: (
    <>
      <rect x="4" y="3.5" width="7" height="17" rx="2" />
      <path d="M14 12h7M17.5 8.5v7" />
    </>
  ),
  rowRemove: (
    <>
      <rect x="3.5" y="4" width="17" height="7" rx="2" />
      <path d="M9.5 15l5 5M14.5 15l-5 5" />
    </>
  ),
  columnRemove: (
    <>
      <rect x="4" y="3.5" width="7" height="17" rx="2" />
      <path d="M15 9.5l5 5M20 9.5l-5 5" />
    </>
  ),
  tableRemove: (
    <>
      <path d="M20.5 11V7.5A2.5 2.5 0 0 0 18 5H6a2.5 2.5 0 0 0-2.5 2.5v9A2.5 2.5 0 0 0 6 19h5M3.5 10h17M10 5v14" />
      <path d="M15 15l5 5M20 15l-5 5" />
    </>
  ),
  paperclip: <path d="M19.5 11.5l-7.6 7.6a4.8 4.8 0 0 1-6.8-6.8l8.3-8.3a3.2 3.2 0 0 1 4.5 4.5l-8.3 8.3a1.6 1.6 0 0 1-2.3-2.3l7.6-7.6" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M20.5 15.5l-5-5-9 9" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;
export const iconNames = Object.keys(PATHS) as IconName[];

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
  /** Stroke width; Canopy uses 1.8 for chrome and 3+ inside small filled tiles. */
  weight?: number;
  /** Accessible name. Without one the icon is decoration and hidden from screen readers. */
  label?: string;
}

export function Icon({ name, size = 16, weight = 1.8, label, ...rest }: IconProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...a11y}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
