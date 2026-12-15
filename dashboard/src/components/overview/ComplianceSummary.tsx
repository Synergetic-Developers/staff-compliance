import { DeltaArrow, ShieldCheck } from "@/components/icons/figma";
import { SectionTitle } from "@/components/overview/SectionTitle";
import { PREVIOUS_LABEL, type PeriodMode } from "@/lib/period";

interface ComplianceSummaryProps {
  label: string; // "Division compliance"
  value: number | null;
  previous: number | null;
  mode: PeriodMode;
}

export function ComplianceSummary({ label, value, previous, mode }: ComplianceSummaryProps) {
  const delta = value !== null && previous !== null ? value - previous : null;
  return (
    <section className="space-y-4">
      <SectionTitle icon={ShieldCheck}>{label}</SectionTitle>
      <div className="flex items-baseline gap-3.5">
        <p className="text-[32px] font-light leading-[normal] tracking-[-1px] text-ink">
          {value === null ? "—" : `${value}%`}
        </p>
        {delta !== null && (
          <p
            className={`flex items-center gap-1.5 text-[13px] font-medium leading-[normal] ${delta < 0 ? "text-low" : "text-delta"}`}
          >
            {delta !== 0 && <DeltaArrow className={delta < 0 ? "rotate-180" : undefined} />}
            {delta === 0
              ? `No change vs ${PREVIOUS_LABEL[mode]}`
              : `${delta > 0 ? "+" : "−"}${Math.abs(delta)} pts vs ${PREVIOUS_LABEL[mode]}`}
          </p>
        )}
      </div>
    </section>
  );
}
