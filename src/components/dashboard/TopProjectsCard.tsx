import { FolderSm } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import type { ProjectRow } from "@/lib/projects";

const num = (n: number) => n.toLocaleString("en-US");

interface TopProjectsCardProps {
  projects: ProjectRow[];
}

/** Three rows are in view; the rest scroll, as in the Figma list. */
export function TopProjectsCard({ projects }: TopProjectsCardProps) {
  return (
    <section>
      <SectionTitle icon={FolderSm}>Top projects by hours logged</SectionTitle>

      {projects.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-ink-muted">No hours logged this week.</p>
      ) : (
        <ol className="mt-[34px] max-h-[330px] overflow-y-auto pr-3 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]">
          {projects.map((p) => (
            <li key={p.name} className="flex h-[110px] items-start justify-between gap-4 border-t border-line pt-[21px]">
              <div className="min-w-0">
                <p className="truncate text-[13px] leading-[normal] text-body" title={p.name}>
                  {p.name}
                </p>
                <p className="mt-[18px] flex items-baseline gap-1 whitespace-nowrap leading-[normal]">
                  <span className="text-[20px] text-ink">{num(p.hours)}</span>
                  <span className="text-[13px] text-body">hrs</span>
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[13px] font-medium leading-[normal] text-body">of all hours</p>
                <p className="mt-1 text-[40px] font-light leading-[normal] text-ink">{p.share}%</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
