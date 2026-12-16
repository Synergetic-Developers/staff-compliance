"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Plus, Search, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { getDepartments, getDivisions } from "@/api/org";
import { queryKeys } from "@/api/query-keys";
import { getAdminUsers, type AdminUserItem } from "@/api/users";
import { hasRoleDetail, RolePopover } from "@/components/admin/role-popover";
import { Avatar, UserPanel } from "@/components/admin/UserPanel";
import { Alert } from "@/components/auth/auth-ui";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { PAGE_TITLE } from "@/components/shared/page-title";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { Dropdown } from "@/components/ui/dropdown";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth-client";
import { APP_ROLES, ROLE_LABELS, type AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

const USERS_PER_PAGE = 10;
const ROLE_OPTIONS = [{ id: "", name: "All roles" }, ...APP_ROLES.map((r) => ({ id: r as string, name: ROLE_LABELS[r] }))];
const STATUS_OPTIONS = [
  { id: "", name: "Any status" },
  { id: "active", name: "Active" },
  { id: "deactivated", name: "Deactivated" },
];
const ROLE_STYLE: Record<AppRole, string> = {
  admin: "bg-info-bg text-info-fg",
  exco: "bg-success-bg text-success-fg",
  division_lead: "bg-warning-bg text-warning-fg",
  department_lead: "bg-subtle text-ink-muted",
};
const GRID = "grid grid-cols-[minmax(0,1.6fr)_150px_minmax(0,1fr)_110px_120px_16px] items-center gap-4 px-4";
const HEAD = "text-[11px] font-medium uppercase leading-[1.3] tracking-[0.66px] text-placeholder";

/** The first role as a badge, plus how many more the user holds. */
function RoleBadges({ user }: { user: AdminUserItem }) {
  if (user.roles.length === 0) return <span className="text-[13px] text-placeholder">No role</span>;
  const badges = (
    <>
      <span className={cn("rounded-full px-2.5 py-0.5 text-[13px] font-medium", ROLE_STYLE[user.roles[0]!])}>{ROLE_LABELS[user.roles[0]!]}</span>
      {user.roles.length > 1 && <span className="rounded-full bg-subtle px-2 py-0.5 text-[13px] font-medium text-ink-muted">+{user.roles.length - 1}</span>}
    </>
  );
  return hasRoleDetail(user) ? (
    <RolePopover user={user} className="flex flex-col items-start gap-1">{badges}</RolePopover>
  ) : (
    <span className="flex flex-col items-start gap-1">{badges}</span>
  );
}

const scopeNames = (u: AdminUserItem) => [...u.departments, ...u.divisions].map((x) => x.name).join(", ");

function AdminContent() {
  const { data: session } = useSession();
  const divisions = useQuery({ queryKey: queryKeys.divisions.all, queryFn: getDivisions });
  const departments = useQuery({ queryKey: queryKeys.departments.all, queryFn: getDepartments });
  const users = useQuery({ queryKey: queryKeys.users.all, queryFn: getAdminUsers });

  // The search applies on submit or blur, not on every keystroke; `draft` is what is typed.
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  // A user id opens their panel, "new" the create form, null just the list.
  const [open, setOpen] = useState<string | "new" | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users.data ?? []).filter(
      (u) =>
        (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
        (!role || u.roles.includes(role as AppRole)) &&
        (!status || u.status === status),
    );
  }, [users.data, search, role, status]);

  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / USERS_PER_PAGE)));
  const rows = filtered.slice((current - 1) * USERS_PER_PAGE, current * USERS_PER_PAGE);
  const selected = open && open !== "new" ? users.data?.find((u) => u.id === open) ?? null : null;
  const panelOpen = open === "new" || !!selected;
  const refilter = (fn: () => void) => {
    fn();
    setPage(1);
  };

  const error = users.error ?? divisions.error ?? departments.error;
  const loading = users.isLoading || divisions.isLoading || departments.isLoading;

  return (
    <div className="flex flex-col gap-7">
      <header className={cn("flex items-end justify-between gap-3", panelOpen && "max-lg:hidden")}>
        <h1 className={PAGE_TITLE}>Admin</h1>
        <button type="button" onClick={() => setOpen("new")} className="btn-primary min-h-11 w-auto shrink-0">
          <Plus className="size-[18px]" strokeWidth={2.5} />
          New user
        </button>
      </header>

      <div className={cn("flex flex-wrap items-center gap-3", panelOpen && "max-lg:hidden")}>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            refilter(() => setSearch(draft.trim()));
          }}
          className="flex h-11 w-full min-w-0 items-center gap-2.5 rounded-full bg-field pl-3.5 pr-3 sm:h-9 sm:w-auto sm:min-w-[260px] sm:flex-1"
        >
          <Search className="size-[18px] shrink-0 text-ink-muted" aria-hidden />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => draft.trim() !== search && refilter(() => setSearch(draft.trim()))}
            placeholder="Search by name or email"
            aria-label="Search users"
            className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-[14px] placeholder:text-placeholder"
          />
        </form>
        <Dropdown label="Role:" align="right" selectedId={role} items={ROLE_OPTIONS} onSelect={(v) => refilter(() => setRole(v))} />
        <Dropdown label="Status:" align="right" selectedId={status} items={STATUS_OPTIONS} onSelect={(v) => refilter(() => setStatus(v))} />
      </div>

      {error ? (
        <div className="flex flex-col items-start gap-3">
          <Alert variant="error" title={error instanceof Error ? error.message : "Could not load users"} />
          <button type="button" className="btn-secondary w-auto" onClick={() => users.refetch()}>Try again</button>
        </div>
      ) : loading ? (
        <div aria-busy="true" aria-label="Loading users" className="flex flex-col gap-2">
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
        </div>
      ) : filtered.length === 0 && !panelOpen ? (
        <div className="flex flex-col items-center gap-3 py-24 text-center">
          <Users className="size-8 text-ink-muted" strokeWidth={1.5} aria-hidden />
          <p className="text-[15px] font-medium">No users match</p>
          <p className="text-[14px] text-ink-muted">Try a different search or clear the filters.</p>
        </div>
      ) : (
        <div className={cn("gap-6", panelOpen ? "grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-0" : "block")}>
          {panelOpen ? (
            // With a panel open the table shrinks to names, so the panel gets the room.
            <nav aria-label="Users" className="hidden min-w-0 flex-col self-stretch lg:flex lg:border-r lg:border-line lg:pr-6">
              {rows.map((u) => (
                <button key={u.id} type="button" onClick={() => setOpen(u.id)} aria-current={u.id === open} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-subtle", u.id === open && "bg-field")}>
                  <Avatar name={u.name} size="sm" />
                  <span className={cn("truncate text-[14px] leading-[1.4]", u.id === open ? "font-semibold" : "font-medium", u.status === "deactivated" && "text-ink-muted line-through")}>{u.name}</span>
                </button>
              ))}
              <Pagination compact page={current} perPage={USERS_PER_PAGE} total={filtered.length} label="users" onPageChange={setPage} />
            </nav>
          ) : (
            <div>
              {/* Phones get a stacked list; the table needs the width. */}
              <div className="flex flex-col md:hidden">
                {rows.map((u) => (
                  <button key={u.id} type="button" onClick={() => setOpen(u.id)} className="flex min-h-16 w-full cursor-pointer items-center gap-3 border-b border-line py-3 text-left active:bg-subtle">
                    <Avatar name={u.name} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className={cn("truncate text-[15px] font-medium leading-[1.4]", u.status === "deactivated" && "text-ink-muted line-through")}>{u.name}</span>
                      <span className="truncate text-[13px] text-ink-muted">{u.roles.map((r) => ROLE_LABELS[r]).join(", ") || "No role"}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-ink-muted" aria-hidden />
                  </button>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <div className="min-w-[820px]">
                  <div className={cn(GRID, HEAD, "border-b border-line pb-3")}>
                    <span>User</span><span>Role</span><span>Department / division</span><span>Status</span><span>Last sign-in</span><span />
                  </div>
                  {rows.map((u) => (
                    <button key={u.id} type="button" onClick={() => setOpen(u.id)} className={cn(GRID, "w-full cursor-pointer border-b border-line py-3 text-left transition-colors hover:bg-subtle")}>
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar name={u.name} />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-[14px] font-medium leading-[1.4]">{u.name}</span>
                          <span className="truncate text-[13px] text-ink-muted">{u.email}</span>
                        </span>
                      </span>
                      <RoleBadges user={u} />
                      <span className="truncate text-[14px]" title={scopeNames(u)}>{scopeNames(u) || <span className="text-placeholder">None</span>}</span>
                      <span className={cn("w-max rounded-full px-2.5 py-0.5 text-[13px] font-medium", u.status === "active" ? "bg-success-bg text-success-fg" : "bg-danger-bg text-danger-fg")}>{u.status === "active" ? "Active" : "Deactivated"}</span>
                      <span className="text-[13px] text-ink-muted">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString("en-GB", { dateStyle: "medium" }) : "Never"}</span>
                      <ChevronRight className="size-4 text-ink-muted" aria-hidden />
                    </button>
                  ))}
                </div>
              </div>
              <Pagination page={current} perPage={USERS_PER_PAGE} total={filtered.length} label="users" onPageChange={setPage} />
            </div>
          )}
          {panelOpen && (
            <div className="min-w-0 lg:pl-8">
              <UserPanel
                key={open}
                user={selected}
                divisions={divisions.data ?? []}
                departments={departments.data ?? []}
                isSelf={selected?.id === session?.user.id}
                onClose={() => setOpen(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute roles={["admin"]} showWhilePending fallback={<PageSkeleton label="Loading" heights={[360, 320]} />}>
      <AdminContent />
    </ProtectedRoute>
  );
}
