-- Staff directory, joined by `v_timesheet_export` on Email (see v_timesheet_export.sql).
-- Run against the Kimai database (synerget_kimai9). Not managed by Knex: Kimai owns that schema.
-- Column names match the staff spreadsheet exactly, so a CSV import maps 1:1.
--
-- utf8mb4_unicode_ci matches Kimai's collation. It makes the unique keys case-insensitive
-- and ignores trailing spaces, but not leading ones; the view trims before joining.

CREATE TABLE IF NOT EXISTS `staff` (
  `SN`                  int unsigned  NOT NULL,
  `Staff_Number`        varchar(30)   NOT NULL,
  `Full Name`           varchar(180)  NOT NULL,
  `365 Display Name`    varchar(180)  DEFAULT NULL,
  `Email`               varchar(180)  NOT NULL,
  `Job Title`           varchar(150)  DEFAULT NULL,
  `Division`            varchar(150)  DEFAULT NULL,
  `Executing Division`  varchar(150)  DEFAULT NULL,
  `Department`          varchar(150)  DEFAULT NULL,
  `Duty Station`        varchar(150)  DEFAULT NULL,
  `Subsidiary`          varchar(150)  DEFAULT NULL,
  `Office 365 Accounts` varchar(255)  DEFAULT NULL,
  `TimeApprover`        varchar(180)  DEFAULT NULL,
  `Division Lead`       varchar(180)  DEFAULT NULL,
  PRIMARY KEY (`SN`),
  -- Email must be unique: a duplicate would duplicate every timesheet row in the view.
  UNIQUE KEY `uq_staff_email` (`Email`),
  UNIQUE KEY `uq_staff_staff_number` (`Staff_Number`),
  KEY `idx_staff_division` (`Division`),
  KEY `idx_staff_department` (`Department`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
