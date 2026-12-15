-- Kimai timesheet export view, with staff details from `staff` (matched by email, case-insensitive).
-- Single source: applied by kimai-db init (kimai-db/init/02-v_timesheet_export.sh) and by the Knex
-- migration src/db/kimai-migrations/20261216000002_create_v_timesheet_export.ts. No DEFINER: the creating user owns it.
CREATE OR REPLACE
    ALGORITHM=UNDEFINED SQL SECURITY DEFINER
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
  LEFT JOIN `staff` `s`
    ON lower(trim(`s`.`Email`)) COLLATE utf8mb4_unicode_ci = lower(trim(`u`.`email`));
