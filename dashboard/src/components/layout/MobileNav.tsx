"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { RoleGate } from "@/components/auth/RoleGate";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useOrgUnits } from "@/hooks/queries/use-org-units";
import { useSignOut } from "@/hooks/use-sign-out";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";
const ROW =
  "flex min-h-12 items-center justify-between rounded-xl px-4 text-[17px] font-medium leading-[1.3] tracking-[-0.2px] transition-colors duration-300 active:bg-field";

type Group = "departments" | "divisions";

/** Below `lg` the top bar keeps only the logo and this button. It opens a full-height sheet holding everything the desktop bar spreads across. */
export function MobileNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const { divisions, departments } = useOrgUnits();
  const { mutate: signOut } = useSignOut();
  // Open for one route only: following a link changes the pathname, which closes the sheet without an effect.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;
  const [group, setGroup] = useState<Group | null>(null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const item = (href: string, label: string, active: boolean, i: number) => (
    <Link
      key={href}
      href={href}
      style={{ transitionDelay: open ? `${80 + i * 45}ms` : "0ms" }}
      className={cn(
        ROW,
        "translate-y-0 transition-[opacity,transform,background-color] duration-500",
        EASE,
        !open && "translate-y-6 opacity-0",
        active && "bg-field",
      )}
    >
      {label}
      <ArrowUpRight className="size-4 text-ink-muted" strokeWidth={1.75} aria-hidden />
    </Link>
  );

  const sub = (kind: Group, label: string, base: string, units: { id: string; name: string }[]) => (
    <div key={kind}>
      <button
        type="button"
        onClick={() => setGroup(group === kind ? null : kind)}
        aria-expanded={group === kind}
        className={cn(ROW, "w-full cursor-pointer")}
      >
        {label}
        <ChevronDown
          className={cn("size-4 text-ink-muted transition-transform duration-500", EASE, group === kind && "rotate-180")}
          strokeWidth={1.75}
          aria-hidden
        />
      </button>
      {group === kind && (
        <ul className="mb-1 ml-4 flex flex-col border-l border-line pl-2">
          {units.map((unit) => (
            <li key={unit.id}>
              <Link
                href={`${base}/${encodeURIComponent(unit.id)}`}
                className={cn(
                  "flex min-h-11 items-center rounded-lg px-3 text-[15px] active:bg-field",
                  pathname === `${base}/${encodeURIComponent(unit.id)}` && "bg-field font-medium",
                )}
              >
                <span className="truncate">{unit.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenPath(open ? null : pathname)}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-full active:bg-field lg:hidden"
      >
        <span className={cn("absolute h-[1.5px] w-5 rounded-full bg-ink transition-transform duration-500", EASE, open ? "rotate-45" : "-translate-y-[3.5px]")} />
        <span className={cn("absolute h-[1.5px] w-5 rounded-full bg-ink transition-transform duration-500", EASE, open ? "-rotate-45" : "translate-y-[3.5px]")} />
      </button>

      <div
        aria-hidden={!open}
        className={cn(
          "fixed inset-x-0 bottom-0 top-14 z-40 overflow-y-auto overscroll-contain border-t border-line bg-surface px-4 pb-10 pt-5 transition-[opacity,visibility] duration-500 lg:hidden",
          EASE,
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <GlobalSearch mobile onNavigate={() => setOpenPath(null)} />

        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {item("/dashboard", "Dashboard", pathname === "/dashboard", 0)}
          {item("/overview", "All staff", pathname === "/overview", 1)}
          {sub("departments", "Departments", "/overview/departments", departments)}
          {sub("divisions", "Divisions", "/overview/divisions", divisions)}
          {item("/projects", "Projects", pathname.startsWith("/projects"), 4)}
          {item("/workload", "Workload", pathname.startsWith("/workload"), 5)}
          <RoleGate roles={["admin"]}>
            {item("/admin", "Admin", pathname.startsWith("/admin"), 6)}
          </RoleGate>
        </nav>

        <div className="mt-8 border-t border-line pt-5">
          <p className="truncate px-4 pb-2 text-[13px] text-ink-muted">{session?.user.email}</p>
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className={cn(ROW, "w-full cursor-pointer")}
          >
            Appearance
            <span className="theme-icon-window size-[18px]">
              <Moon className="theme-icon theme-icon-moon size-[18px]" />
              <Sun className="theme-icon theme-icon-sun size-[18px]" />
            </span>
          </button>
          <button type="button" onClick={() => signOut()} className={cn(ROW, "w-full cursor-pointer text-ink-muted")}>
            Log out
          </button>
        </div>
      </div>
    </>
  );
}
