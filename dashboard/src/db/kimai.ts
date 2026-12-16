import { kimaiDb as db } from "./kimai-knex";
import { addDays, addWeeks, LOOKBACK_WEEKS, type KimaiStaff } from "@/lib/overview";
import type { ProjectDayRow } from "@/lib/project-detail";
import type { ProjectUsage } from "@/lib/projects";
import type { WorkloadPerson } from "@/lib/workload";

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
    db("kimai2_timesheet as ts")
      .join("kimai2_projects as p", "p.id", "ts.project_id")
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
    db("kimai2_projects as p").countDistinct<{ total: string | number }[]>("p.name as total"),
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

/** Active, non-system Kimai users with their division and department from the staff table. */
export async function fetchKimaiStaff(): Promise<KimaiStaff[]> {
  return staffQuery();
}

/** fetchKimaiStaff plus the staff-table columns the Workload page groups and labels by. */
export async function fetchWorkloadStaff(): Promise<WorkloadPerson[]> {
  return staffQuery().select(
    db.raw("nullif(trim(s.`Job Title`), '') as jobTitle"),
    db.raw("nullif(trim(s.`Executing Division`), '') as executingDivision"),
    db.raw("nullif(trim(s.`Duty Station`), '') as dutyStation"),
    db.raw("nullif(trim(s.Subsidiary), '') as subsidiary"),
    db.raw("nullif(trim(s.TimeApprover), '') as timeApprover"),
    db.raw("nullif(trim(s.`Division Lead`), '') as divisionLead"),
  ) as unknown as Promise<WorkloadPerson[]>;
}

function staffQuery() {
  return db("kimai2_users as u")
    // COLLATE: the staff table may be imported with a different collation than Kimai's
    .leftJoin("staff as s", db.raw("lower(trim(s.Email)) COLLATE utf8mb4_unicode_ci = lower(trim(u.email))"))
    .where({ "u.enabled": 1, "u.system_account": 0 })
    .whereNot("u.roles", "like", "%ROLE_SUPER_ADMIN%")
    .select<KimaiStaff[]>(
      "u.id",
      "u.email",
      db.raw("coalesce(nullif(u.alias, ''), u.username) as name"),
      db.raw("nullif(u.title, '') as title"),
      db.raw("date_format(u.registration_date, '%Y-%m-%d') as registeredOn"),
      db.raw("nullif(trim(s.Division), '') as division"),
      db.raw("nullif(trim(s.Department), '') as department"),
    );
}

/** Seconds of work logged per user between two dates (`to` inclusive). Running timers count as 0. */
export async function fetchSecondsBetween(from: string, to: string): Promise<Map<number, number>> {
  const rows = await db("kimai2_timesheet as ts")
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
 * Change marker for the timesheet table: a counter the triggers in migration
 * 20261216000003 bump on every insert, update and delete. One-row read, so it costs the same
 * however much history Kimai holds. The realtime poller compares successive values.
 */
export async function fetchTimesheetFingerprint(): Promise<string> {
  const row = await db("timesheet_change").where({ id: 1 }).first<{ version: string | number }>("version");
  if (!row) throw new Error("timesheet_change is empty: run `bun run migrate:kimai:latest`");
  return String(row.version);
}

/** Seconds of work logged per user per day (keyed "YYYY-MM-DD") between two dates, `to` inclusive. */
export async function fetchDailySeconds(
  from: string,
  to: string,
): Promise<Map<number, Map<string, number>>> {
  const rows = await db("kimai2_timesheet as ts")
    .where("ts.category", "work")
    .where("ts.date_tz", ">=", from)
    .where("ts.date_tz", "<", addDays(to, 1))
    .groupBy("ts.user", "day")
    .select<{ userId: number; day: string; seconds: string | number }[]>(
      "ts.user as userId",
      db.raw("date_format(ts.date_tz, '%Y-%m-%d') as day"),
      db.raw("sum(ts.duration) as seconds"),
    );

  const byUser = new Map<number, Map<string, number>>();
  for (const r of rows) {
    const days = byUser.get(r.userId) ?? new Map<string, number>();
    days.set(r.day, Number(r.seconds) || 0);
    byUser.set(r.userId, days);
  }
  return byUser;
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
  const rows = await db("kimai2_timesheet as ts")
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
    db("kimai2_timesheet as ts")
      .join("kimai2_projects as p", "p.id", "ts.project_id")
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
    db("kimai2_projects as p").where("p.name", name).first("p.id"),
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

/**
 * Distinct project names containing `term`. With `userIds`, only projects one of those users has
 * logged time on, so a lead can't discover projects outside their units. Capped, as the caller ranks and trims.
 */
export async function searchProjectNames(term: string, userIds: number[] | null): Promise<string[]> {
  const rows = await db("kimai2_projects as p")
    .whereRaw("p.name like ?", [`%${term.replace(/[\\%_]/g, "\\$&")}%`])
    .modify((qb) => {
      if (userIds) {
        qb.whereExists(db("kimai2_timesheet as ts").whereRaw("ts.project_id = p.id").whereIn("ts.user", userIds));
      }
    })
    .distinct<{ name: string }[]>("p.name")
    .orderBy("p.name")
    .limit(50);
  return rows.map((r) => r.name);
}
