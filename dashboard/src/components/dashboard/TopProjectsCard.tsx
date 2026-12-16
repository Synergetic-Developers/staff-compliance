"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FolderSm } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import type { ProjectRow } from "@/lib/projects";

const num = (n: number) => n.toLocaleString("en-US");

interface TopProjectsCardProps {
  projects: ProjectRow[];
}

// Geometry from the Figma "Project list": nested boxes sharing the bottom-left corner, so they form
// a staircase. Each box's width and height are its share relative to the largest project's, which
// makes equal point gaps look equal. The list stretches with the card, never under what the rows need.

/** Lime that fades with rank: the first bar is the strongest. */
const tint = (rank: number) =>
  `color-mix(in srgb, var(--color-title-icon) ${Math.max(54 - rank * 11, 10)}%, var(--color-canvas))`;

/** White gap around each box (px): its border, in the card's colour. */
const GAP = 4;

/** Least height a box shows above the next one: 52px for the name and the hours (8px above and
 * below), plus its own top border and the next box's border, which both cover part of it. */
const STEP = 52 + 2 * GAP;

/** Spare list height (px) shared out by share on top of the STEP each row needs. */
const SPARE = 40;

/** Rows shown; the list always fits them, so it needs no scrollbar. */
const TOP_PROJECTS = 5;

export function TopProjectsCard({ projects: all }: TopProjectsCardProps) {
  const projects = all.slice(0, TOP_PROJECTS);
  // The project page opens on the same period as the dashboard.
  const period = useSearchParams().toString();
  const max = Math.max(...projects.map((p) => p.share), 1);
  // Each box owns STEP of the list for every box from it down to the smallest, so names and hours are
  // never covered; the list's spare height beyond that is shared out by share. This always fits, so the
  // list can be short (STEP per row plus SPARE) instead of growing until the shares are true to scale.
  const minHeight = projects.length * STEP + SPARE;
  const heights = projects.map(
    (p, i) => `calc(${(projects.length - i) * STEP}px + (100% - ${projects.length * STEP}px) * ${p.share / max})`,
  );
  return (
    <section className="flex flex-col">
      <div className="flex min-h-[30px] items-center">
        <SectionTitle icon={FolderSm}>Top projects by hours logged</SectionTitle>
      </div>

      {projects.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-ink-muted">No hours logged this week.</p>
      ) : (
        <div className="relative mt-10 flex-1" style={{ minHeight }}>
          {/* Pulled left by the white border so the lime sits as far from the divider as the breakdown bars do.
              Filling the box absolutely keeps its height definite when the row sizes to its content. */}
          <ol className="absolute inset-0" style={{ marginLeft: -GAP }}>
            {projects.map((p, i) => (
              <li
                key={p.name}
                className="absolute bottom-0 left-0 border-solid border-canvas"
                style={{
                  borderWidth: GAP,
                  height: heights[i],
                  width: `max(${(p.share / max) * 100}%, 120px)`,
                  background: tint(i),
                }}
              >
                <Link
                  href={`/projects/${encodeURIComponent(p.name)}${period ? `?${period}` : ""}`}
                  className="group absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <p className="absolute left-4 right-14 top-2 truncate text-[12px] leading-4 text-ink-muted group-hover:underline" title={p.name}>
                    {p.name}
                  </p>
                  <p className="absolute left-4 top-[26px] whitespace-nowrap leading-[normal]">
                    <span className="text-[15px] font-medium tracking-[-0.2px] text-ink">{num(p.hours)}</span>
                    <span className="text-[12px] text-body"> hrs</span>
                  </p>
                  <p className="absolute right-5 top-1.5 text-[15px] font-medium leading-[normal] tracking-[-0.2px] text-ink">
                    {p.share}%
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
