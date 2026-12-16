import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("writes a BOM, the header, then one CRLF-separated line per row", () => {
    expect(toCsv(["Name", "Hours"], [["Ann", 12.5], ["Bo", 0]])).toBe("﻿Name,Hours\r\nAnn,12.5\r\nBo,0");
  });

  it("leaves null cells empty", () => {
    expect(toCsv(["A", "B"], [["x", null]])).toBe("﻿A,B\r\nx,");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv(["T"], [['Chief, "Ops"'], ["a\nb"]])).toBe('﻿T\r\n"Chief, ""Ops"""\r\n"a\nb"');
  });

  it("keeps formula-looking text from running in a spreadsheet, but not real numbers", () => {
    expect(toCsv(["T"], [["=SUM(A1)"], ["+1"], ["@x"], [-5]])).toBe("﻿T\r\n'=SUM(A1)\r\n'+1\r\n'@x\r\n-5");
  });
});
