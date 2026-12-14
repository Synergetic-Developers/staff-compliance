import { kimaiTable as table } from "./config";
import { db } from "./knex";
import { addDays, addWeeks, LOOKBACK_WEEKS, type KimaiStaff } from "@/lib/overview";
import type { ProjectDayRow } from "@/lib/project-detail";
import type { ProjectUsage } from "@/lib/projects";

/**
 * Seconds per project per user between two dates (`to` inclusive), plus the number of
 * projects that exist. Kimai holds many project rows with the same name, so projects are
 * keyed by name.
 */
export async function fetchProjectUsage(
  from: string,
  to: string,
): Promise<{ usage: ProjectUsage[]; projectCount: number }> {
  const [rows, [count]] = await Promise.all([
    db(table("kimai2_timesheet", "ts"))
      .join(table("kimai2_projects", "p"), "p.id", "ts.project_id")
      .where("ts.category", "work")
      .where("ts.date_tz", ">=", from)
      .where("ts.date_tz", "<", addDays(to, 1))
      .groupBy("p.name", "ts.user")
      .select<{ projectName: string; userId: number; seconds: string | number; billableSeconds: string | number }[]>(
        "p.name as projectName",
        "ts.user as userId",
        db.raw("sum(ts.duration) as seconds"),
        db.raw("sum(case when ts.billable = 1 then ts.duration else 0 end) as billableSeconds"),
      ),
    db(table("kimai2_projects", "p")).countDistinct<{ total: string | number }[]>("p.name as total"),
  ]);

  return {
    usage: rows.map((r) => ({
      projectName: r.projectName,
      userId: r.userId,
      seconds: Number(r.seconds) || 0,
      billableSeconds: Number(r.billableSeconds) || 0,
    })),
    projectCount: Number(count?.total) || 0,
  };
}

/** Active, non-system Kimai users with their team ids. */
export async function fetchKimaiStaff(): Promise<KimaiStaff[]> {
  const [users, memberships] = await Promise.all([
    db(table("kimai2_users", "u"))
      .where({ "u.enabled": 1, "u.system_account": 0 })
      .whereNot("u.roles", "like", "%ROLE_SUPER_ADMIN%")
      .select<
        {
          id: number;
          email: string;
          name: string;
          title: string | null;
          registeredOn: string | null;
        }[]
      >(
        "u.id",
        "u.email",
        db.raw("coalesce(nullif(u.alias, ''), u.username) as name"),
        db.raw("nullif(u.title, '') as title"),
        db.raw("date_format(u.registration_date, '%Y-%m-%d') as registeredOn"),
      ),
    db(table("kimai2_users_teams", "ut")).select<{ userId: number; teamId: number }[]>(
      "ut.user_id as userId",
      "ut.team_id as teamId",
    ),
  ]);

  const teamsByUser = new Map<number, number[]>();
  for (const m of memberships) {
    teamsByUser.set(m.userId, [...(teamsByUser.get(m.userId) ?? []), m.teamId]);
  }
  return users.map((u) => ({ ...u, teamIds: teamsByUser.get(u.id) ?? [] }));
}

/** Seconds of work logged per user between two dates (`to` inclusive). Running timers count as 0. */
export async function fetchSecondsBetween(from: string, to: string): Promise<Map<number, number>> {
  const rows = await db(table("kimai2_timesheet", "ts"))
    .where("ts.category", "work")
    .where("ts.date_tz", ">=", from)
    .where("ts.date_tz", "<", addDays(to, 1))
    .groupBy("ts.user")
    .select<{ userId: number; seconds: string | number }[]>(
      "ts.user as userId",
      db.raw("sum(ts.duration) as seconds"),
    );
  return new Map(rows.map((r) => [r.userId, Number(r.seconds) || 0]));
}

/**
 * Seconds of work logged per user per ISO week (keyed by Monday), for the
 * `weeks` weeks (default LOOKBACK_WEEKS) ending with `week`. Running timers (NULL duration) count as 0.
 */
export async function fetchWeeklySeconds(
  week: string,
  weeks = LOOKBACK_WEEKS,
): Promise<Map<number, Map<string, number>>> {
  const from = addWeeks(week, -(weeks - 1));
  const to = addWeeks(week, 1); // exclusive
  const rows = await db(table("kimai2_timesheet", "ts"))
    .where("ts.category", "work")
    .where("ts.date_tz", ">=", from)
    .where("ts.date_tz", "<", to)
    .groupBy("ts.user", "monday")
    .select<{ userId: number; monday: string; seconds: string | number }[]>(
      "ts.user as userId",
      db.raw(
        "date_format(date_sub(ts.date_tz, interval weekday(ts.date_tz) day), '%Y-%m-%d') as monday",
      ),
      db.raw("sum(ts.duration) as seconds"),
    );

  const byUser = new Map<number, Map<string, number>>();
  for (const r of rows) {
    const weeks = byUser.get(r.userId) ?? new Map<string, number>();
    weeks.set(r.monday, Number(r.seconds) || 0);
    byUser.set(r.userId, weeks);
  }
  return byUser;
}

/** Seconds one project logged per user per day between two dates (`to` inclusive), and whether the project exists. */
export async function fetchProjectSeries(
  name: string,
  from: string,
  to: string,
): Promise<{ exists: boolean; rows: ProjectDayRow[] }> {
  const [rows, found] = await Promise.all([
    db(table("kimai2_timesheet", "ts"))
      .join(table("kimai2_projects", "p"), "p.id", "ts.project_id")
      .where("p.name", name)
      .where("ts.category", "work")
      .where("ts.date_tz", ">=", from)
      .where("ts.date_tz", "<", addDays(to, 1))
      .groupBy("ts.user", "date")
      .select<{ userId: number; date: string; seconds: string | number; billableSeconds: string | number }[]>(
        "ts.user as userId",
        db.raw("date_format(ts.date_tz, '%Y-%m-%d') as date"),
        db.raw("sum(ts.duration) as seconds"),
        db.raw("sum(case when ts.billable = 1 then ts.duration else 0 end) as billableSeconds"),
      ),
    db(table("kimai2_projects", "p")).where("p.name", name).first("p.id"),
  ]);

  return {
    exists: Boolean(found),
    rows: rows.map((r) => ({
      userId: r.userId,
      date: r.date,
      seconds: Number(r.seconds) || 0,
      billableSeconds: Number(r.billableSeconds) || 0,
    })),
  };
}
