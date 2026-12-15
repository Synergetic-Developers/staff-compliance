import { DeltaArrow, ShieldCheck } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import type { DashboardResponse } from "@/lib/dashboard";
import { COMPLIANT_PERCENT } from "@/lib/overview";
import { PREVIOUS_LABEL } from "@/lib/period";

const num = (n: number) => n.toLocaleString("en-US");

function Stat({ value, children }: { value: string; children: string }) {
  return (
    <p className="flex gap-1 text-[12px] leading-[normal] text-white/85">
      <span className="font-medium">{value}</span>
      <span>{children}</span>
    </p>
  );
}

interface OrgComplianceCardProps {
  data: DashboardResponse;
}

export function OrgComplianceCard({ data: d }: OrgComplianceCardProps) {
  const delta = d.compliance !== null && d.previousCompliance !== null ? d.compliance - d.previousCompliance : null;
  return (
    <section className="relative isolate flex min-h-[240px] flex-col justify-between gap-6 overflow-hidden rounded-xl border border-line bg-brand p-[19px] text-white">
      {/* Photo, then the green scrim that keeps the white text legible over it. */}
      <div aria-hidden className="absolute -inset-[25px] -z-20 bg-[url('/org-compliance-bg.png')] bg-cover bg-center" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-[#005b23b8] via-[#005b23cc] to-[#005b23eb]" />

      <SectionTitle icon={ShieldCheck} className="font-semibold text-white [&>span]:text-ink">
        Organisation compliance
      </SectionTitle>

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="flex flex-col gap-1">
          <Stat value={num(d.staff)}>{`staff across ${d.divisionCount} ${d.divisionCount === 1 ? "division" : "divisions"}`}</Stat>
          <Stat value={num(d.hours)}>{`of ${num(d.expectedHours)} expected hours`}</Stat>
          <Stat value={`${d.divisionsBelow} of ${d.divisionCount}`}>{`${d.divisionCount === 1 ? "division" : "divisions"} below ${COMPLIANT_PERCENT}%`}</Stat>
        </div>

        <div className="flex flex-col">
          <p className="text-[64px] font-light leading-[normal] tracking-[-1.5px] text-white">
            {d.compliance === null ? "—" : `${d.compliance}%`}
          </p>
          {delta !== null && (
            <p
              className={`flex items-center gap-1.5 text-[13px] font-medium leading-[normal] ${delta < 0 ? "text-[#f5b5b3]" : "text-[#b7e4c8]"}`}
            >
              {delta !== 0 && <DeltaArrow className={delta < 0 ? "rotate-180" : undefined} />}
              {delta === 0
                ? `No change vs ${PREVIOUS_LABEL[d.period.mode]}`
                : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} pts vs ${PREVIOUS_LABEL[d.period.mode]}`}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
