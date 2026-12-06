import type { ReactElement } from "react";

const paths = {
  check: "M20 6 9 17l-5-5",
  minus: "M5 12h14",
  plus: "M12 5v14M5 12h14",
  x: "M18 6 6 18M6 6l12 12",
  lock: "M7 11h10a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1ZM8 11V7a4 4 0 0 1 8 0v4",
  xCircle: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM15 9l-6 6M9 9l6 6",
  alert:
    "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  eyeOff:
    "M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6C3.7 8.5 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3",
  upload: "M12 15V3M7 8l5-5 5 5M5 21h14",
  file: "M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4ZM14 3v4h4",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  refresh: "M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5",
  pipette: "M14 6l4 4M17.5 3.5a2.1 2.1 0 0 1 3 3L9 18l-4 1 1-4Z",
  chevronDown: "m6 9 6 6 6-6",
  calendar:
    "M7 3v4M17 3v4M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2",
  globe:
    "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  chevronRight: "m9 18 6-6-6-6",
  chevronLeft: "m15 18-6-6 6-6",
  chevronUp: "m18 15-6-6-6 6",
  moreHorizontal: "M5 12h.01M12 12h.01M19 12h.01",
  menu: "M4 6h16M4 12h16M4 18h16",
  panelLeft: "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM9 4v16",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 16v-4M12 8h.01",
  checkCircle: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM8 12l3 3 5-6",
  minusCircle: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM8 12h8",
  arrowUp: "M12 19V5M6 11l6-6 6 6",
  arrowDown: "M12 5v14M6 13l6 6 6-6",
  sortable: "M8 9l4-4 4 4M8 15l4 4 4-4",
  trendUp: "M7 17 17 7M8 7h9v9",
  trendDown: "M7 7l10 10M17 8v9H8",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  copy: "M9 9h11v11H9ZM5 15H4V4h11v1",
  filter: "M3 5h18M6 12h12M10 19h4",
  sparkle: "M12 3v4M12 17v4M3 12h4M17 12h4",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6Z",
  funnel: "M4 5h16l-6 7v6l-4 2v-8Z",
  pin: "M9 4h6l-1 6 3 3H7l3-3ZM12 13v7",
  pinStart: "M4 4v16M9 4h6l-1 6 3 3H7l3-3ZM12 13v7",
  pinEnd: "M20 4v16M9 4h6l-1 6 3 3H7l3-3ZM12 13v7",
  columns: "M4 4h16v16H4ZM10 4v16M15 4v16",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  group: "M4 5h16M8 10h12M8 15h12M4 5v15",
  width: "M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4",
  folder: "M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z",
  folderOpen: "M3 7a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v1H3ZM3 10h18l-2 9H5Z",
  command: "M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3Z",
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "ts-icon",
  strokeWidth = 2.25,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}): ReactElement {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
