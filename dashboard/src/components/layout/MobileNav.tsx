"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, Moon, Plus, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { RoleGate } from "@/components/auth/RoleGate";
import { GlobalSearch } from "@/components/layout/GlobalSearch";
import { useOrgUnits } from "@/hooks/queries/use-org-units";
import { useSignOut } from "@/hooks/use-sign-out";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";
// Big type with a dashed rule under each row; the icon at the right says what the row does (arrow: opens a page, plus: expands).
const ROW =
  "flex min-h-[60px] items-center justify-between border-b border-dashed border-line text-[20px] font-medium leading-[1.25] tracking-[-0.3px] transition-colors duration-300 active:text-brand";
// Round icon buttons of the toolbar tray at the top.
const TOOL =
  "flex size-10 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-[background-color,color,transform] duration-300 active:scale-95 active:bg-surface active:text-ink";

type Group = "departments" | "divisions";

const initials = (name?: string | null) =>
  (name ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("") || "?";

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
        active && "text-brand",
      )}
    >
      {label}
      <ArrowUpRight className="size-[18px] text-ink-muted" strokeWidth={1.5} aria-hidden />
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
        <Plus
          className={cn("size-[18px] text-ink-muted transition-transform duration-500", EASE, group === kind && "rotate-45")}
          strokeWidth={1.5}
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
          "fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col justify-between overflow-y-auto overscroll-contain border-t border-line bg-surface px-5 pb-10 pt-5 transition-[opacity,visibility] duration-500 lg:hidden",
          EASE,
          open ? "visible opacity-100" : "invisible opacity-0",
        )}
      >
        <div>
          {/* One row: the identity pill takes the room; appearance and log out sit in a nested tray beside it. */}
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-12 min-w-0 flex-1 items-center justify-between rounded-full bg-brand pl-5 pr-1.5 text-[15px] font-medium text-white">
              <span className="truncate">{session?.user.name ?? session?.user.email}</span>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-[14px] font-semibold">
                {initials(session?.user.name)}
              </span>
            </div>
            <div className="flex items-center gap-0.5 rounded-full bg-field p-1 ring-1 ring-line">
              <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label="Switch appearance" className={TOOL}>
                <span className="theme-icon-window size-[18px]">
                  <Moon className="theme-icon theme-icon-moon size-[18px]" strokeWidth={1.5} />
                  <Sun className="theme-icon theme-icon-sun size-[18px]" strokeWidth={1.5} />
                </span>
              </button>
              <button type="button" onClick={() => signOut()} aria-label="Log out" className={TOOL}>
                <LogOut className="size-[18px]" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          <GlobalSearch mobile onNavigate={() => setOpenPath(null)} />
        </div>

        <nav aria-label="Main" className="mt-8 flex flex-col">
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
      </div>
    </>
  );
}
