import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Icon glyphs copied from the Figma file's assets (Time Tracking Dashboards). Paths and stroke
// widths are exact; colours are currentColor so they follow the theme. Each glyph is centred in
// the box Figma places it in.

interface IconProps {
  className?: string;
}

function Glyph({ box, w, h, className, children }: IconProps & { box: number; w: number; h: number; children: ReactNode }) {
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center", className)} style={{ width: box, height: box }}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" overflow="visible">
        {children}
      </svg>
    </span>
  );
}

const STROKE = { stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ChevronRightSm = ({ className }: IconProps) => (
  <Glyph box={12} w={12} h={12} className={className}>
    <path d="M4.5 3L7.5 6L4.5 9" strokeWidth="1.25" {...STROKE} />
  </Glyph>
);

export const ChevronsUpDownSm = ({ className }: IconProps) => (
  <Glyph box={14} w={6.75} h={9.375} className={className}>
    <path d="M0.75 3.375L3.375 0.75L6 3.375" strokeWidth="1.5" {...STROKE} />
    <path d="M0.75 6L3.375 8.625L6 6" strokeWidth="1.5" {...STROKE} />
  </Glyph>
);

export const ChevronsUpDown = ({ className }: IconProps) => (
  <Glyph box={16} w={7.5} h={10.5} className={className}>
    <path d="M0.75 3.75L3.75 0.75L6.75 3.75" strokeWidth="1.5" {...STROKE} />
    <path d="M0.75 6.75L3.75 9.75L6.75 6.75" strokeWidth="1.5" {...STROKE} />
  </Glyph>
);

export const Calendar = ({ className }: IconProps) => (
  <Glyph box={16} w={16} h={16} className={className}>
    <path d="M4.5 3H11.5C12.8807 3 14 4.11929 14 5.5V11.5C14 12.8807 12.8807 14 11.5 14H4.5C3.11929 14 2 12.8807 2 11.5V5.5C2 4.11929 3.11929 3 4.5 3Z" strokeWidth="1.25" stroke="currentColor" />
    <path d="M2 6.5H14M5.5 1.75V4.25M10.5 1.75V4.25" strokeWidth="1.25" strokeLinecap="round" stroke="currentColor" />
  </Glyph>
);

export const ChevronDown = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <path d="M3.5 5.5L7 9L10.5 5.5" strokeWidth="1.25" {...STROKE} />
  </Glyph>
);

export const ChevronLeft = ({ className }: IconProps) => (
  <Glyph box={16} w={16} h={16} className={className}>
    <path d="M10 4L6 8L10 12" strokeWidth="1.5" {...STROKE} />
  </Glyph>
);

export const ChevronRight = ({ className }: IconProps) => (
  <Glyph box={16} w={16} h={16} className={className}>
    <path d="M6 4L10 8L6 12" strokeWidth="1.5" {...STROKE} />
  </Glyph>
);

export const Building = ({ className }: IconProps) => (
  <Glyph box={26} w={24.6667} h={24.6667} className={className}>
    <g strokeWidth="3" {...STROKE}>
      <path d="M5.83333 23.1667V3.66667C5.83333 3.09203 6.06161 2.54093 6.46794 2.1346C6.87426 1.72827 7.42536 1.5 8 1.5H16.6667C17.2413 1.5 17.7924 1.72827 18.1987 2.1346C18.6051 2.54093 18.8333 3.09203 18.8333 3.66667V23.1667H5.83333Z" />
      <path d="M5.83333 12.3333H3.66667C3.09203 12.3333 2.54093 12.5616 2.1346 12.9679C1.72827 13.3743 1.5 13.9254 1.5 14.5V21C1.5 21.5746 1.72827 22.1257 2.1346 22.5321C2.54093 22.9384 3.09203 23.1667 3.66667 23.1667H5.83333" />
      <path d="M18.8333 9.08333H21C21.5746 9.08333 22.1257 9.31161 22.5321 9.71794C22.9384 10.1243 23.1667 10.6754 23.1667 11.25V21C23.1667 21.5746 22.9384 22.1257 22.5321 22.5321C22.1257 22.9384 21.5746 23.1667 21 23.1667H18.8333" />
      <path d="M10.1667 5.83333H14.5M10.1667 10.1667H14.5M10.1667 14.5H14.5M10.1667 18.8333H14.5" />
    </g>
  </Glyph>
);

export const Layers = ({ className }: IconProps) => (
  <Glyph box={26} w={24.685} h={24.6566} className={className}>
    <g strokeWidth="3" {...STROKE}>
      <path d="M13.2329 1.69539C12.9506 1.56663 12.644 1.5 12.3337 1.5C12.0234 1.5 11.7168 1.56663 11.4345 1.69539L2.15037 5.92039C1.95813 6.00515 1.79469 6.14399 1.67994 6.31998C1.5652 6.49598 1.50411 6.70154 1.50411 6.91164C1.50411 7.12173 1.5652 7.3273 1.67994 7.50329C1.79469 7.67929 1.95813 7.81812 2.15037 7.90289L11.4454 12.1387C11.7276 12.2675 12.0343 12.3341 12.3445 12.3341C12.6548 12.3341 12.9614 12.2675 13.2437 12.1387L22.5387 7.91372C22.7309 7.82896 22.8944 7.69012 23.0091 7.51413C23.1239 7.33813 23.185 7.13257 23.185 6.92247C23.185 6.71237 23.1239 6.50681 23.0091 6.33081C22.8944 6.15482 22.7309 6.01598 22.5387 5.93122L13.2329 1.69539Z" />
      <path d="M23.167 18.4546L13.2329 22.9612C12.9506 23.09 12.644 23.1566 12.3337 23.1566C12.0234 23.1566 11.7168 23.09 11.4345 22.9612L1.50037 18.4546" />
      <path d="M23.167 13.0379L13.2329 17.5446C12.9506 17.6733 12.644 17.7399 12.3337 17.7399C12.0234 17.7399 11.7168 17.6733 11.4345 17.5446L1.50037 13.0379" />
    </g>
  </Glyph>
);

export const UsersLarge = ({ className }: IconProps) => (
  <Glyph box={26} w={24.6667} h={22.5} className={className}>
    <g strokeWidth="3" {...STROKE}>
      <path d="M16.6667 21V18.8333C16.6667 17.6841 16.2101 16.5819 15.3975 15.7692C14.5848 14.9565 13.4826 14.5 12.3333 14.5H5.83333C4.68406 14.5 3.58186 14.9565 2.7692 15.7692C1.95655 16.5819 1.5 17.6841 1.5 18.8333V21" />
      <path d="M13.4167 5.83333C13.4167 8.22657 11.4766 10.1667 9.08333 10.1667C6.6901 10.1667 4.75 8.22657 4.75 5.83333C4.75 3.4401 6.6901 1.5 9.08333 1.5C11.4766 1.5 13.4167 3.4401 13.4167 5.83333Z" />
      <path d="M23.1667 21V18.8333C23.1659 17.8732 22.8464 16.9405 22.2581 16.1817C21.6699 15.4228 20.8463 14.8809 19.9167 14.6408" />
      <path d="M16.6667 1.64083C17.5988 1.87949 18.425 2.42159 19.0149 3.18167C19.6049 3.94175 19.9252 4.87657 19.9252 5.83875C19.9252 6.80093 19.6049 7.73575 19.0149 8.49583C18.425 9.25591 17.5988 9.79801 16.6667 10.0367" />
    </g>
  </Glyph>
);

export const UsersSmall = ({ className }: IconProps) => (
  <Glyph box={14} w={12.8333} h={11.6667} className={className}>
    <g strokeWidth="1.16667" {...STROKE}>
      <path d="M8.75 11.0833V9.91667C8.75 9.29783 8.50417 8.70434 8.06658 8.26675C7.629 7.82917 7.0355 7.58333 6.41667 7.58333H2.91667C2.29783 7.58333 1.70434 7.82917 1.26675 8.26675C0.829166 8.70434 0.583333 9.29783 0.583333 9.91667V11.0833" />
      <path d="M7 2.91667C7 4.20533 5.95533 5.25 4.66667 5.25C3.378 5.25 2.33333 4.20533 2.33333 2.91667C2.33333 1.628 3.378 0.583333 4.66667 0.583333C5.95533 0.583333 7 1.628 7 2.91667Z" />
      <path d="M12.25 11.0833V9.91667C12.2496 9.39967 12.0775 8.89745 11.7608 8.48885C11.4441 8.08025 11.0006 7.78841 10.5 7.65917" />
      <path d="M8.75 0.659167C9.25191 0.787676 9.69677 1.07958 10.0145 1.48885C10.3321 1.89812 10.5046 2.40148 10.5046 2.91958C10.5046 3.43768 10.3321 3.94105 10.0145 4.35032C9.69677 4.75959 9.25191 5.05149 8.75 5.18" />
    </g>
  </Glyph>
);

/** Outline folder drawn like UsersSmall, for section titles beside it. */
export const FolderOutline = ({ className }: IconProps) => (
  <Glyph box={14} w={12.8333} h={10.5} className={className}>
    <path
      d="M1.16667 0.583333H4.375L5.54167 1.75H11.6667C11.9883 1.75 12.25 2.01167 12.25 2.33333V9.33333C12.25 9.655 11.9883 9.91667 11.6667 9.91667H1.16667C0.845 9.91667 0.583333 9.655 0.583333 9.33333V1.16667C0.583333 0.845 0.845 0.583333 1.16667 0.583333Z"
      strokeWidth="1.16667"
      {...STROKE}
    />
  </Glyph>
);

export const BarChart = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <g fill="currentColor">
      <path d="M2.625 7H0.875C0.391751 7 0 7.39175 0 7.875V13.125C0 13.6082 0.391751 14 0.875 14H2.625C3.10825 14 3.5 13.6082 3.5 13.125V7.875C3.5 7.39175 3.10825 7 2.625 7Z" />
      <path d="M7.875 0H6.125C5.64175 0 5.25 0.391751 5.25 0.875V13.125C5.25 13.6082 5.64175 14 6.125 14H7.875C8.35825 14 8.75 13.6082 8.75 13.125V0.875C8.75 0.391751 8.35825 0 7.875 0Z" />
      <path d="M13.125 3.5H11.375C10.8918 3.5 10.5 3.89175 10.5 4.375V13.125C10.5 13.6082 10.8918 14 11.375 14H13.125C13.6082 14 14 13.6082 14 13.125V4.375C14 3.89175 13.6082 3.5 13.125 3.5Z" />
    </g>
  </Glyph>
);

export const ShieldCheck = ({ className }: IconProps) => (
  <Glyph box={14} w={11.6} h={14} className={className}>
    <path d="M5.40455 0.0787993C5.66818 -0.0262664 5.93182 -0.0262664 6.19546 0.0787993L10.9409 1.89118C11.3803 2.06629 11.6 2.39024 11.6 2.86304V6.22514C11.6 9.63978 9.35909 12.3977 6.24818 13.8949C5.94939 14.035 5.65061 14.035 5.35182 13.8949C2.24091 12.3977 0 9.63978 0 6.22514V2.86304C0 2.39024 0.219697 2.06629 0.659091 1.89118L5.40455 0.0787993ZM4.40273 8.82552C4.64879 9.07067 4.89485 9.07067 5.14091 8.82552L8.80546 5.17448C9.05152 4.92933 9.05152 4.68418 8.80546 4.43902L8.38364 4.01876C8.13758 3.77361 7.89152 3.77361 7.64545 4.01876L4.77182 6.8818L3.42727 5.54221C3.18121 5.29706 2.93515 5.29706 2.68909 5.54221L2.26727 5.96248C2.02121 6.20763 2.02121 6.45278 2.26727 6.69794L4.40273 8.82552Z" fillRule="evenodd" clipRule="evenodd" fill="currentColor" />
  </Glyph>
);

/** Section-title chip glyphs (Figma "trending-up" 14×9.7 and "folder" 14×10.5, in a 14px box). */
export const TrendingUp = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={9.7} className={className}>
    <path d="M0.375479 7.82431L4.13027 4.07293C4.63091 3.57274 5.13155 3.57274 5.63218 4.07293L7.56322 6.00221L11.4253 2.14365H9.17241C8.45722 2.14365 8.09962 1.78637 8.09962 1.07182C8.09962 0.357274 8.45722 0 9.17241 0H12.9272C13.6424 0 14 0.357274 14 1.07182V4.8232C14 5.53775 13.6424 5.89503 12.9272 5.89503C12.212 5.89503 11.8544 5.53775 11.8544 4.8232V3.6442L8.31418 7.18121C7.81354 7.6814 7.3129 7.6814 6.81226 7.18121L4.88123 5.25193L1.87739 9.32486C1.37676 9.82504 0.876117 9.82504 0.375479 9.32486C-0.12516 8.82468 -0.12516 8.32449 0.375479 7.82431Z" fill="currentColor" />
  </Glyph>
);

export const FolderSm = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={10.5} className={className}>
    <path d="M1.5 0H5C5.325 0 5.65 0.125 5.875 0.375L7 1.5H12.5C13.325 1.5 14 2.175 14 3V9C14 9.825 13.325 10.5 12.5 10.5H1.5C0.675 10.5 0 9.825 0 9V1.5C0 0.675 0.675 0 1.5 0Z" fill="currentColor" />
  </Glyph>
);

/** Projects page title icon (Figma "folder", 26×19.5 in a 32px box). Colour it with text-title-icon. */
export const Folder = ({ className }: IconProps) => (
  <Glyph box={32} w={26} h={19.5} className={className}>
    <path d="M2.78571 0H9.28571C9.88929 0 10.4929 0.232143 10.9107 0.696429L13 2.78571H23.2143C24.7464 2.78571 26 4.03929 26 5.57143V16.7143C26 18.2464 24.7464 19.5 23.2143 19.5H2.78571C1.25357 19.5 0 18.2464 0 16.7143V2.78571C0 1.25357 1.25357 0 2.78571 0Z" fill="currentColor" />
  </Glyph>
);

// Stat-cell glyphs: dark shape with a chip-coloured detail, as in Figma.
export const ClockGlyph = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <circle cx="7" cy="7" r="7" fill="currentColor" />
    <path d="M7 3.6V7L9.4 8.6" strokeWidth="1.4" stroke="var(--color-chip)" strokeLinecap="round" strokeLinejoin="round" />
  </Glyph>
);

export const TargetGlyph = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <circle cx="7" cy="7" r="7" fill="currentColor" />
    <circle cx="7" cy="7" r="3.1" strokeWidth="1.4" stroke="var(--color-chip)" />
  </Glyph>
);

export const PieGlyph = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <circle cx="7" cy="7" r="7" fill="currentColor" />
    <path d="M7 7V2.4A4.6 4.6 0 0 1 11.6 7H7Z" fill="var(--color-chip)" />
  </Glyph>
);

export const PeopleGlyph =({ className }: IconProps) => (
  <Glyph box={14} w={14} h={12} className={className}>
    <g fill="currentColor">
      <path d="M5 5.9C6.49117 5.9 7.7 4.69117 7.7 3.2C7.7 1.70883 6.49117 0.5 5 0.5C3.50883 0.5 2.3 1.70883 2.3 3.2C2.3 4.69117 3.50883 5.9 5 5.9Z" />
      <path d="M0 11.6C0 9.2 2.1 7.8 5 7.8C7.9 7.8 10 9.2 10 11.6V12H0V11.6Z" />
      <path d="M10.4 6C11.5598 6 12.5 5.0598 12.5 3.9C12.5 2.7402 11.5598 1.8 10.4 1.8C9.2402 1.8 8.3 2.7402 8.3 3.9C8.3 5.0598 9.2402 6 10.4 6Z" />
      <path d="M10.9 7.9C12.7 8.2 14 9.3 14 11V12H11.3V11.4C11.3 10 11.2 8.9 10.9 7.9Z" />
    </g>
  </Glyph>
);

export const FolderGlyph = ({ className }: IconProps) => (
  <Glyph box={14} w={14} h={10.5} className={className}>
    <path d="M1.5 0H5C5.325 0 5.65 0.125 5.875 0.375L7 1.5H12.5C13.325 1.5 14 2.175 14 3V9C14 9.825 13.325 10.5 12.5 10.5H1.5C0.675 10.5 0 9.825 0 9V1.5C0 0.675 0.675 0 1.5 0Z" fill="currentColor" />
  </Glyph>
);

/** Column-header sort arrows; the active direction is drawn dark, the other muted. */
export const SortArrows = ({ className, active }: IconProps & { active?: "asc" | "desc" }) => (
  <Glyph box={14} w={14} h={14} className={className}>
    <g strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 5.5L7 2L10.5 5.5" stroke={active === "asc" ? "currentColor" : "#A3A29D"} />
      <path d="M3.5 8.5L7 12L10.5 8.5" stroke={active === "desc" ? "currentColor" : "#A3A29D"} />
    </g>
  </Glyph>
);

export const DeltaArrow =({ className }: IconProps) => (
  <Glyph box={8} w={8} h={8} className={className}>
    <path d="M4 0L8 7H0L4 0Z" fill="currentColor" />
  </Glyph>
);

