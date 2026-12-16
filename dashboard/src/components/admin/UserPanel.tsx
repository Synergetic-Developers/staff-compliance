"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, LogOut, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Department, Division } from "@/api/org";
import { queryKeys } from "@/api/query-keys";
import {
  createAdminUser,
  removeUserSessions,
  setAdminUserPassword,
  toggleForcePasswordReset,
  updateAdminUser,
  type AdminUserItem,
} from "@/api/users";
import { RoleChip, ScopeChip } from "@/components/admin/scope-chip";
import { APP_ROLES, ROLE_LABELS, validateRolesScope, type AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";

/** Roles that apply to chosen divisions or departments rather than everything. */
const SCOPED: Partial<Record<AppRole, string>> = { division_lead: "Divisions", department_lead: "Departments" };

const PILL =
  "flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const LABEL = "text-[11px] font-medium uppercase tracking-[0.66px] text-placeholder";
const INPUT =
  "h-10 rounded-lg border border-line-input bg-surface px-3 text-[14px] outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-avatar-bg font-medium text-avatar-fg",
        size === "sm" ? "size-7 text-[11px]" : "size-9 text-[13px]",
      )}
    >
      {initials}
    </span>
  );
}

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
const toggle = <T extends string>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

interface UserPanelProps {
  /** The user to manage, or null for the new-user form. */
  user: AdminUserItem | null;
  divisions: Division[];
  departments: Department[];
  isSelf: boolean;
  onClose: () => void;
}

/** Access for one user: which roles they hold, where those roles apply, and their account state. */
export function UserPanel({ user, divisions, departments, isSelf, onClose }: UserPanelProps) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<AppRole[]>(user?.roles ?? []);
  const [divisionIds, setDivisionIds] = useState<string[]>(user?.divisions.map((d) => d.id) ?? []);
  const [departmentIds, setDepartmentIds] = useState<string[]>(user?.departments.map((d) => d.id) ?? []);
  const [confirming, setConfirming] = useState(false);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const closePassword = () => {
    setNewPassword(null);
    setCurrentPassword("");
  };

  const mutation = useMutation({
    mutationFn: (fn: () => Promise<unknown>) => fn(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
  });
  const busy = mutation.isPending;
  /** Runs a write, refreshes the list, and reports the outcome. */
  const write = (fn: () => Promise<unknown>, success: string, after?: () => void) =>
    mutation.mutate(fn, {
      onSuccess: () => {
        toast.success(success);
        after?.();
      },
      onError: (e) => toast.error(e.message),
    });

  // Scope only applies to the roles that use it; drop it from the payload otherwise.
  const scope = {
    roles,
    divisionIds: roles.includes("division_lead") ? divisionIds : [],
    departmentIds: roles.includes("department_lead") ? departmentIds : [],
  };
  const scopeError = validateRolesScope(scope.roles, scope.divisionIds, scope.departmentIds);
  const dirty = user
    ? !sameSet(roles, user.roles) ||
      !sameSet(scope.divisionIds, user.divisions.map((d) => d.id)) ||
      !sameSet(scope.departmentIds, user.departments.map((d) => d.id))
    : !!name.trim() && !!email.trim();

  const save = () =>
    user
      ? write(() => updateAdminUser(user.id, scope), "Access updated. They will be signed out to apply it.", onClose)
      : write(
          () => createAdminUser({ ...scope, name: name.trim(), email: email.trim(), mustResetPassword: true }),
          "User created",
          onClose,
        );

  const deactivated = user?.status === "deactivated";
  const mustReset = !!user?.mustResetPassword;
  const setStatus = (u: AdminUserItem) =>
    write(
      () =>
        updateAdminUser(u.id, {
          roles: u.roles,
          divisionIds: u.divisions.map((d) => d.id),
          departmentIds: u.departments.map((d) => d.id),
          status: deactivated ? "active" : "deactivated",
        }),
      deactivated ? "Account reactivated" : "Account deactivated and signed out",
    );

  return (
    <aside aria-label={user ? "User access" : "New user"} className="flex min-w-0 flex-col self-start">
      <header className="flex items-center justify-between gap-3 border-b border-line px-1 py-4 lg:px-6">
        {user ? (
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={user.name} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-[16px] font-semibold leading-[1.3]">{user.name}</span>
              <span className="truncate text-[13px] text-ink-muted">{user.email}</span>
            </div>
          </div>
        ) : (
          <h2 className="text-[16px] font-semibold leading-[1.4]">New user</h2>
        )}
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-muted hover:bg-field hover:text-ink"
        >
          <X className="size-[18px]" />
        </button>
      </header>

      <div className="flex flex-col gap-6 px-1 py-5 lg:px-6">
        {user ? (
          <p className="text-[13px] text-ink-muted">
            Member since {new Date(user.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}. Last sign-in:{" "}
            {user.lastLoginAt
              ? new Date(user.lastLoginAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
              : "never"}
            .
          </p>
        ) : (
          <section className="flex flex-col gap-3" aria-label="Details">
            <span className={LABEL}>Details</span>
            <div className="grid gap-3 sm:grid-cols-2">
              <input aria-label="Full name" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} className={INPUT} />
              <input aria-label="Email" type="email" placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} className={INPUT} />
            </div>
            <p className="rounded-lg bg-subtle px-3 py-2 text-[13px] text-ink-muted">
              They get the default temporary password and must choose a new one at first sign-in.
            </p>
          </section>
        )}

        <section className="flex flex-col gap-3" aria-label="Permissions">
          <span className={LABEL}>Roles</span>
          <div className="flex flex-wrap gap-2">
            {APP_ROLES.map((role) => {
              const on = roles.includes(role);
              const toggleRole = () => setRoles((cur) => toggle(cur, role));
              const scoped = SCOPED[role];
              if (!scoped) return <RoleChip key={role} name={ROLE_LABELS[role]} on={on} onClick={toggleRole} />;
              const division = role === "division_lead";
              const [ids, setIds] = division ? [divisionIds, setDivisionIds] : [departmentIds, setDepartmentIds];
              return (
                <ScopeChip
                  key={role}
                  name={ROLE_LABELS[role]}
                  noun={scoped}
                  options={division ? divisions : departments}
                  selected={ids}
                  on={on}
                  onToggleRole={toggleRole}
                  onToggleScope={(id) => {
                    setIds((cur) => toggle(cur, id));
                    setRoles((cur) => (cur.includes(role) ? cur : [...cur, role]));
                  }}
                  onRemove={() => setRoles((cur) => cur.filter((r) => r !== role))}
                />
              );
            })}
          </div>
          <p className="text-[13px] text-ink-muted">Hover a lead role to choose its divisions or departments.</p>
          {dirty && scopeError && <p className="text-[13px] text-danger-fg">{scopeError}</p>}
        </section>

        {user && (
          <section className="flex flex-col gap-3" aria-label="Access">
            <span className={LABEL}>Access</span>
            <div className="flex flex-wrap gap-2">
              {confirming ? (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-primary w-auto !py-1.5 !text-[14px]"
                    onClick={() => write(() => removeUserSessions(user.id), "Signed out everywhere", () => setConfirming(false))}
                  >
                    {busy && <LoaderCircle className="size-3.5 animate-spin" />}
                    Sign out
                  </button>
                  <button type="button" className="btn-secondary w-auto !py-1.5 !text-[14px]" onClick={() => setConfirming(false)}>
                    Cancel
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setConfirming(true)} className={cn(PILL, "bg-field hover:bg-line")}>
                  <LogOut className="size-3.5" aria-hidden />
                  Remove sessions
                </button>
              )}
              <button
                type="button"
                disabled={isSelf || busy}
                title={isSelf ? "You cannot force a reset on your own account" : "Signs them out and asks for a new password at next sign-in"}
                onClick={() =>
                  write(
                    () => toggleForcePasswordReset(user.id, !mustReset),
                    mustReset ? "Password reset no longer required" : "They must set a new password at next sign-in",
                  )
                }
                className={cn(PILL, mustReset ? "bg-warning-bg text-warning-fg" : "bg-field hover:bg-line")}
              >
                {mustReset ? "Reset required" : "Force password reset"}
              </button>
              {(newPassword === null ? (
                  <button type="button" onClick={() => setNewPassword("")} className={cn(PILL, "bg-field hover:bg-line")}>
                    Change password
                  </button>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {isSelf && (
                      <input
                        type="password"
                        autoComplete="current-password"
                        aria-label="Current password"
                        placeholder="Current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="h-8 rounded-full bg-field px-3 text-[13px]"
                      />
                    )}
                    <input
                      type={isSelf ? "password" : "text"}
                      autoComplete={isSelf ? "new-password" : "off"}
                      aria-label="New password"
                      placeholder="New password (8+ characters)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-8 rounded-full bg-field px-3 text-[13px]"
                    />
                    <button
                      type="button"
                      disabled={newPassword.length < 8 || (isSelf && !currentPassword) || busy}
                      className="btn-primary w-auto !py-1.5 !text-[14px]"
                      onClick={() =>
                        write(
                          () => setAdminUserPassword(user.id, newPassword, isSelf ? currentPassword : undefined),
                          isSelf ? "Password changed" : "Password changed. They must set a new one at next sign-in",
                          closePassword,
                        )
                      }
                    >
                      {busy && <LoaderCircle className="size-3.5 animate-spin" />}
                      Save
                    </button>
                    <button type="button" className="btn-secondary w-auto !py-1.5 !text-[14px]" onClick={closePassword}>
                      Cancel
                    </button>
                  </div>
                ))}
              <button
                type="button"
                disabled={isSelf || busy}
                title={isSelf ? "You cannot deactivate your own account" : undefined}
                onClick={() => setStatus(user)}
                className={cn(PILL, deactivated ? "bg-success-bg text-success-fg" : "bg-danger-bg text-danger-fg")}
              >
                {deactivated ? "Reactivate" : "Deactivate"}
              </button>
            </div>
          </section>
        )}
      </div>

      <footer className="flex justify-end gap-3 px-1 py-4 lg:px-6">
        <button type="button" onClick={onClose} className="btn-secondary w-auto">
          {user ? "Close" : "Cancel"}
        </button>
        <button type="button" disabled={!dirty || !!scopeError || busy} onClick={save} className="btn-primary w-auto">
          {busy && <LoaderCircle className="size-4 animate-spin" />}
          {user ? "Save changes" : "Create user"}
        </button>
      </footer>
    </aside>
  );
}
