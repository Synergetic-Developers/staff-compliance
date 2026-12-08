"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ChevronDown, ChevronRight, Layers, List, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { RoleGate } from "@/components/auth/RoleGate";
import { MobileNav } from "@/components/layout/MobileNav";
import { useOrgUnits } from "@/hooks/queries/use-org-units";
import { useSignOut } from "@/hooks/use-sign-out";
import { useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const LINK =
  "flex h-9 whitespace-nowrap items-center gap-1.5 rounded-md px-3.5 text-[14px] font-medium leading-[1.4]";
const ACTIVE = "bg-field text-ink";
const IDLE = "text-ink-muted hover:bg-field/60";
const ROW =
  "group/item flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-subtle focus-visible:bg-subtle";
const TILE =
  "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-300 group-hover/item:bg-brand group-hover/item:text-white group-focus-visible/item:bg-brand group-focus-visible/item:text-white";
const PANEL =
  "rounded-2xl border border-line bg-surface p-2 shadow-[0_8px_30px_rgba(17,17,17,0.08)]";

const initials = (name?: string | null) =>
  (name ?? "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";

/** Sticky top bar. Hover-menus are CSS-only (group-hover / focus-within) so they work by keyboard too. */
export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const { divisions, departments } = useOrgUnits();
  const { mutate: signOut, isPending } = useSignOut();
  const inOverview = pathname.startsWith("/overview");

  const link = (href: string, label: string, active: boolean) => (
    <Link href={href} className={cn(LINK, active ? ACTIVE : IDLE)}>
      {label}
    </Link>
  );

  const kinds = [
    { label: "Departments", base: "/overview/departments", icon: Layers, units: departments },
    { label: "Divisions", base: "/overview/divisions", icon: Building2, units: divisions },
  ];

  return (
    <header className="sticky top-0 z-50 flex h-[72px] items-center gap-2 border-b border-line bg-surface px-4 sm:px-6 lg:gap-4 lg:px-8">
      <Link href="/dashboard" aria-label="Synergetic Development Group home" className="shrink-0">
        <Image src="/synergetic-logo.png" alt="Synergetic" width={106} height={45} priority />
      </Link>

      <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
        {link("/dashboard", "Dashboard", pathname === "/dashboard")}

        <div className="group relative">
          <Link
            href="/overview"
            className={cn(LINK, inOverview ? ACTIVE : "text-ink-muted group-hover:bg-field/60")}
          >
            Overview
            <ChevronDown className="size-3.5 transition-transform duration-300 group-hover:rotate-180 group-has-[:focus-visible]:rotate-180" />
          </Link>
          {/* pt-2 bridges the gap so the pointer can travel from the tab to the panel */}
          <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition-opacity duration-200 group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-hover:visible group-hover:opacity-100">
            <div className={cn("w-[280px]", PANEL)}>
              <Link href="/overview" className={cn(ROW, pathname === "/overview" && "bg-subtle")}>
                <span className={cn(TILE, "bg-field text-ink")}>
                  <List className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-[14px] font-medium leading-[1.4]">All staff</span>
              </Link>
              <div className="mx-3 my-1.5 h-px bg-line" />
              {kinds.map(({ label, base, icon: KindIcon, units }) => (
                // Secondary menu: hovering (or focusing) a kind opens its list to the right.
                <div key={label} className="group/sub relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    className={cn(
                      ROW,
                      "w-full cursor-default text-left group-hover/sub:bg-subtle group-has-[:focus-visible]/sub:bg-subtle",
                      pathname.startsWith(base) && "bg-subtle",
                    )}
                  >
                    <span className={cn(TILE, "bg-field text-ink group-hover/sub:bg-brand group-hover/sub:text-white")}>
                      <KindIcon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 text-[14px] font-medium leading-[1.4]">{label}</span>
                    <ChevronRight className="size-4 shrink-0" aria-hidden />
                  </button>
                  {/* pl-2 bridges the gap so the pointer can travel into the submenu */}
                  <div className="invisible absolute left-full top-[-9px] z-50 pl-2 opacity-0 transition-opacity duration-200 group-hover/sub:visible group-hover/sub:opacity-100 group-has-[:focus-visible]/sub:visible group-has-[:focus-visible]/sub:opacity-100">
                    <ul className={cn("max-h-[460px] w-[300px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", PANEL)}>
                      {units.length === 0 && (
                        <li className="px-3 py-2 text-[14px] text-ink-muted">None found</li>
                      )}
                      {units.map((unit) => {
                        const href = `${base}/${unit.id}`;
                        return (
                          <li key={unit.id}>
                            <Link href={href} className={cn(ROW, "py-2", pathname === href && "bg-subtle")}>
                              <span className={cn(TILE, "size-8 bg-field text-ink")}>
                                <KindIcon className="size-4" aria-hidden />
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[14px] font-medium leading-[1.4]">
                                {unit.name}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <RoleGate roles={["admin"]}>{link("/admin/users", "Users & Org", pathname.startsWith("/admin"))}</RoleGate>
      </nav>

      <div className="flex-1" />

      <button
        type="button"
        onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        aria-label="Toggle dark mode"
        title="Toggle dark mode"
        className="hidden size-9 cursor-pointer items-center justify-center rounded-full hover:bg-field lg:flex"
      >
        <span className="theme-icon-window size-[18px]">
          <Moon className="theme-icon theme-icon-moon size-[18px]" />
          <Sun className="theme-icon theme-icon-sun size-[18px]" />
        </span>
      </button>

      <div className="group relative hidden lg:block">
        <button
          type="button"
          className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-avatar-bg text-[13px] font-semibold text-avatar-fg"
          aria-label="Account menu"
        >
          {initials(session?.user.name)}
        </button>
        <div className="invisible absolute right-0 top-full z-50 pt-2 opacity-0 transition-opacity group-has-[:focus-visible]:visible group-has-[:focus-visible]:opacity-100 group-hover:visible group-hover:opacity-100">
          <div className="w-56 rounded-xl border border-line bg-surface p-2 shadow-[0_8px_30px_rgba(17,17,17,0.1)]">
            <p className="truncate px-3 py-2 text-[13px] text-ink-muted">{session?.user.email}</p>
            <button
              type="button"
              disabled={isPending}
              className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-[14px] font-medium hover:bg-field/60 disabled:opacity-60"
              onClick={() => signOut()}
            >
              Log out
            </button>
          </div>
        </div>
      </div>

      <MobileNav />
    </header>
  );
}
