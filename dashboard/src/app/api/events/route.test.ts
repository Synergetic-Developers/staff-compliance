// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireSession, subscribe, unsubscribe } = vi.hoisted(() => ({
  requireSession: vi.fn(),
  subscribe: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/lib/auth-server", () => ({ requireSession }));
vi.mock("@/db/timesheet-watcher", () => ({ timesheetWatcher: { subscribe } }));

import { GET } from "./route";

describe("GET /api/events", () => {
  beforeEach(() => {
    requireSession.mockReset();
    subscribe.mockReset().mockReturnValue(unsubscribe);
    unsubscribe.mockReset();
  });

  it("refuses without a session and does not subscribe", async () => {
    requireSession.mockResolvedValue({
      session: null,
      error: Response.json({ message: "Unauthorized" }, { status: 401 }),
    });
    const res = await GET(new Request("http://x/api/events"));
    expect(res.status).toBe(401);
    expect(subscribe).not.toHaveBeenCalled();
  });

  it("streams a timesheet event on change and unsubscribes when the client leaves", async () => {
    requireSession.mockResolvedValue({ session: {}, error: null });
    const abort = new AbortController();
    const res = await GET(new Request("http://x/api/events", { signal: abort.signal }));

    expect(res.headers.get("Content-Type")).toBe("text/event-stream");
    expect(res.headers.get("Cache-Control")).toContain("no-transform");

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    expect(decoder.decode((await reader.read()).value)).toContain("retry:");

    subscribe.mock.calls[0][0]();
    expect(decoder.decode((await reader.read()).value)).toBe("event: timesheet\ndata: {}\n\n");

    abort.abort();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect((await reader.read()).done).toBe(true);
  });
});
