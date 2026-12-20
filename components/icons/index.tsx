import type { ReactNode, SVGProps } from "react";

export type IconProps = SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number };
type IconName =
  | "activity"
  | "alert-triangle"
  | "arrow-left"
  | "arrow-up-right"
  | "bar-chart"
  | "camera"
  | "check"
  | "check-circle-2"
  | "chevron-right"
  | "clipboard-list"
  | "download"
  | "file-down"
  | "file-text"
  | "inbox"
  | "layout-dashboard"
  | "leaf"
  | "loader-circle"
  | "map"
  | "map-pin"
  | "menu"
  | "mic"
  | "moon"
  | "plus"
  | "rotate-cw"
  | "scale"
  | "search"
  | "send"
  | "shield-check"
  | "sun"
  | "wind"
  | "x";

const paths: Record<IconName, ReactNode> = {
  activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /></>,
  "alert-triangle": <><path d="M10.3 3.9 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
  "arrow-left": <><path d="m12 19-7-7 7-7M5 12h14" /></>,
  "arrow-up-right": <><path d="M7 17 17 7M7 7h10v10" /></>,
  "bar-chart": <><path d="M4 20V10m6 10V4m6 16v-7m4 7H2" /></>,
  camera: <><path d="M14 5 16 7h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h4l2-2Z" /><circle cx="12" cy="13" r="3" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  "check-circle-2": <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  "chevron-right": <path d="m9 18 6-6-6-6" />,
  "clipboard-list": <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5h6V7H9zM9 11h6m-6 4h6" /></>,
  "file-down": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6m-8 3v7m-3-3 3 3 3-3" /></>,
  download: <><path d="M12 3v12m-4-4 4 4 4-4" /><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></>,
  "file-text": <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
  inbox: <><path d="M3 13h5l2 3h4l2-3h5" /><path d="M5 5h14l2 8v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6Z" /></>,
  "layout-dashboard": <><rect x="3" y="3" width="8" height="8" rx="1.5" /><rect x="13" y="3" width="8" height="5" rx="1.5" /><rect x="13" y="10" width="8" height="11" rx="1.5" /><rect x="3" y="13" width="8" height="8" rx="1.5" /></>,
  leaf: <><path d="M20 4c-8 0-14 4-14 11a5 5 0 0 0 5 5c7 0 11-6 9-16Z" /><path d="M4 21c3-5 7-8 12-11" /></>,
  "loader-circle": <><path d="M12 3a9 9 0 1 0 9 9" /></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15" /></>,
  "map-pin": <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  plus: <path d="M12 5v14m-7-7h14" />,
  "rotate-cw": <><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" /><path d="M21 3v5h-5" /></>,
  scale: <><path d="M12 3v18m-7 0h14M5 6h14M7 6l-4 7h8L7 6Zm10 0-4 7h8l-4-7Z" /></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
  "shield-check": <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4" /></>,
  wind: <><path d="M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h7a3 3 0 1 1-3 3" /></>,
  x: <path d="m18 6-12 12M6 6l12 12" />,
};

function makeIcon(name: IconName) {
  function Icon({ size = 18, strokeWidth = 1.6, ...props }: IconProps) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        {...props}
      >
        {paths[name]}
      </svg>
    );
  }
  Icon.displayName = name;
  return Icon;
}

export const Activity = makeIcon("activity");
export const AlertTriangle = makeIcon("alert-triangle");
export const ArrowLeft = makeIcon("arrow-left");
export const ArrowUpRight = makeIcon("arrow-up-right");
export const BarChart = makeIcon("bar-chart");
export const Camera = makeIcon("camera");
export const Check = makeIcon("check");
export const CheckCircle2 = makeIcon("check-circle-2");
export const ChevronRight = makeIcon("chevron-right");
export const ClipboardList = makeIcon("clipboard-list");
export const Download = makeIcon("download");
export const FileDown = makeIcon("file-down");
export const FileText = makeIcon("file-text");
export const Inbox = makeIcon("inbox");
export const LayoutDashboard = makeIcon("layout-dashboard");
export const Leaf = makeIcon("leaf");
export const LoaderCircle = makeIcon("loader-circle");
export const Map = makeIcon("map");
export const MapPin = makeIcon("map-pin");
export const Menu = makeIcon("menu");
export const Mic = makeIcon("mic");
export const Moon = makeIcon("moon");
export const Plus = makeIcon("plus");
export const RotateCw = makeIcon("rotate-cw");
export const Scale = makeIcon("scale");
export const Search = makeIcon("search");
export const Send = makeIcon("send");
export const ShieldCheck = makeIcon("shield-check");
export const Sun = makeIcon("sun");
export const Wind = makeIcon("wind");
export const X = makeIcon("x");

export function TraceMark({ size = 28, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...props}
    >
      <path d="M3 22.5h7.2l4.2-13 4.1 13 3.1-8h7.4" />
      <path d="M3 27h26" opacity=".45" />
      <circle cx="27.5" cy="14.5" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}
