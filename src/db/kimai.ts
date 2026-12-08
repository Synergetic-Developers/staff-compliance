import { kimaiTable as table } from "./config";
import { db } from "./knex";
import { addWeeks, LOOKBACK_WEEKS, type KimaiStaff } from "@/lib/overview";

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

/**
 * Seconds of work logged per user per ISO week (keyed by Monday), for the
 * LOOKBACK_WEEKS weeks ending with `week`. Running timers (NULL duration) count as 0.
 */
export async function fetchWeeklySeconds(
  week: string,
): Promise<Map<number, Map<string, number>>> {
  const from = addWeeks(week, -(LOOKBACK_WEEKS - 1));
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
