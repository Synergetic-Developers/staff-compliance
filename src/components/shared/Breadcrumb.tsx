import Link from "next/link";
import { ChevronRightSm } from "@/components/icons/figma";

export interface Crumb {
  label: string;
  href?: string; // omit for the current page
}

interface BreadcrumbProps {
  items: Crumb[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-[13px] leading-[normal]">
        {items.map((crumb, i) => (
          <li key={crumb.label} className="flex items-center gap-2">
            {i > 0 && <ChevronRightSm className="text-[#b4b3ae] dark:text-[#6b6a65]" />}
            {crumb.href ? (
              <Link href={crumb.href} className="text-ink-muted hover:text-ink">
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-ink">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
