-- Kimai timesheet export, with staff details taken from `synerget_kimai9`.`staff`.
-- Run against the Kimai database. Not managed by Knex: Kimai owns that schema.
--
-- Kimai users are matched to staff by email (case-insensitive). A Kimai user with
-- no staff row is kept: staff columns are NULL, Name / Staff number fall back to Kimai's.
--
-- `staff`.`Email` must be unique, or timesheet rows are duplicated. Check first:
--   SELECT `Email`, COUNT(*) FROM `staff` GROUP BY `Email` HAVING COUNT(*) > 1;
--
-- The first 23 columns keep their original names and order; staff columns are appended.

CREATE OR REPLACE
  ALGORITHM=UNDEFINED DEFINER=`synerget_kimai9`@`localhost` SQL SECURITY DEFINER
  VIEW `v_timesheet_export` AS
SELECT
  cast(`t`.`start_time` as date) AS `Date`,
  time_format(`t`.`start_time`,'%k:%i') AS `From`,
  time_format(`t`.`end_time`,'%k:%i') AS `To`,
  time_format(sec_to_time(`t`.`duration`),'%H:%i') AS `Duration`,
  `t`.`rate` AS `Price`,
  `t`.`internal_rate` AS `Internal price`,
  coalesce(nullif(`s`.`Full Name`,''), nullif(`u`.`alias`,''), `u`.`username`) AS `Name`,
  `u`.`username` AS `User`,
  coalesce(nullif(`s`.`Staff_Number`,''), `u`.`account`) AS `Staff number`,
  `c`.`name` AS `Customer`,
  `p`.`name` AS `Project`,
  `a`.`name` AS `Activity`,
  `t`.`description` AS `Description`,
  if(`t`.`exported`,'Yes','No') AS `Exported`,
  if(`t`.`billable`,'Yes','No') AS `Billable`,
  (select group_concat(`g`.`name` order by `g`.`name` ASC separator ', ')
     from (`kimai2_timesheet_tags` `tt` join `kimai2_tags` `g` on(`g`.`id` = `tt`.`tag_id`))
     where `tt`.`timesheet_id` = `t`.`id`) AS `Tags`,
  `t`.`hourly_rate` AS `Hourly price`,
  `t`.`fixed_rate` AS `Fixed price`,
  'timesheet' AS `Type`,
  `t`.`category` AS `category`,
  `c`.`number` AS `Account`,
  `c`.`vat_id` AS `VAT-ID`,
  `p`.`order_number` AS `Order number`,
  -- from the staff table
  `s`.`Email` AS `Email`,
  `s`.`Job Title` AS `Job Title`,
  `s`.`Division` AS `Division`,
  `s`.`Executing Division` AS `Executing Division`,
  `s`.`Department` AS `Department`,
  `s`.`Duty Station` AS `Duty Station`,
  `s`.`Subsidiary` AS `Subsidiary`,
  `s`.`TimeApprover` AS `Time Approver`,
  `s`.`Division Lead` AS `Division Lead`
FROM `kimai2_timesheet` `t`
  JOIN `kimai2_users` `u` ON `u`.`id` = `t`.`user`
  JOIN `kimai2_activities` `a` ON `a`.`id` = `t`.`activity_id`
  JOIN `kimai2_projects` `p` ON `p`.`id` = `t`.`project_id`
  JOIN `kimai2_customers` `c` ON `c`.`id` = `p`.`customer_id`
  -- COLLATE: the staff table may be imported with a different collation than Kimai's
  LEFT JOIN `staff` `s`
    ON lower(trim(`s`.`Email`)) COLLATE utf8mb4_unicode_ci = lower(trim(`u`.`email`));
