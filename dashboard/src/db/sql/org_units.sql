-- Distinct divisions and departments from the staff directory.
-- Run against the Kimai database (synerget_kimai9). Read-only.
--
-- Blank cells are treated as missing (nullif/trim), so "" and "  " never show up as a unit.

-- 1. Divisions
SELECT DISTINCT trim(`Division`) AS `Division`
FROM `staff`
WHERE nullif(trim(`Division`), '') IS NOT NULL
ORDER BY `Division`;

-- 2. Departments
SELECT DISTINCT trim(`Department`) AS `Department`
FROM `staff`
WHERE nullif(trim(`Department`), '') IS NOT NULL
ORDER BY `Department`;

-- 3. Departments with their division (a department can appear under more than one division)
SELECT DISTINCT trim(`Division`) AS `Division`, trim(`Department`) AS `Department`
FROM `staff`
WHERE nullif(trim(`Division`), '') IS NOT NULL
  AND nullif(trim(`Department`), '') IS NOT NULL
ORDER BY `Division`, `Department`;

-- Same thing from the view, which also covers Kimai users with no staff row (their Division is NULL,
-- so the filter drops them). Prefer `staff` above unless you need units that actually have timesheets:
--   SELECT DISTINCT `Division`, `Department` FROM `v_timesheet_export` WHERE `Division` IS NOT NULL;
