// Public holidays that fall on weekdays. They are not working days, so they come off the expected hours.
// shortcut: a hand-kept Kenyan list (no holiday source exists yet), so add each new year here before it
// starts. Eid follows the moon and is gazetted late: check it against the official gazette notice.
export const HOLIDAYS: ReadonlySet<string> = new Set([
  // 2025
  "2025-01-01", // New Year
  "2025-03-31", // Eid ul-Fitr
  "2025-04-18", // Good Friday
  "2025-04-21", // Easter Monday
  "2025-05-01", // Labour Day
  "2025-06-02", // Madaraka Day (1 June is a Sunday, so the Monday is the holiday)
  "2025-10-10", // Utamaduzi Day
  "2025-10-20", // Mashujaa Day
  "2025-12-12", // Jamhuri Day
  "2025-12-25", // Christmas
  "2025-12-26", // Boxing Day
  // 2026 (10 Oct, 12 Dec and 26 Dec fall on a Saturday, so they cost no working day)
  "2026-01-01", // New Year
  "2026-03-20", // Eid ul-Fitr
  "2026-04-03", // Good Friday
  "2026-04-06", // Easter Monday
  "2026-05-01", // Labour Day
  "2026-06-01", // Madaraka Day
  "2026-10-20", // Mashujaa Day
  "2026-12-25", // Christmas
]);
