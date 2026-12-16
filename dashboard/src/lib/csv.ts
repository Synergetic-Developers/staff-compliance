export type CsvCell = string | number | null;

const BOM = "﻿"; // makes Excel read the file as UTF-8, so names with accents survive

/** One cell, quoted when needed. Text a spreadsheet would run as a formula (=, +, -, @) gets a leading ' so it stays text. */
function cell(value: CsvCell): string {
  if (value === null) return "";
  const text = typeof value === "number" ? String(value) : /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows to CSV text (CRLF lines, leading BOM), the header row first. */
export const toCsv = (header: string[], rows: CsvCell[][]) =>
  BOM + [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");

/** Hands the text to the browser as a file download. */
export function downloadCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: filename });
  link.click();
  URL.revokeObjectURL(url);
}
