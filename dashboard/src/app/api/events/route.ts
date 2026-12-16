import { timesheetWatcher } from "@/db/timesheet-watcher";
import { requireSession } from "@/lib/auth-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Under the 100s idle limit of Cloudflare and typical proxies.
const PING_MS = 25_000;

/**
 * Server-sent events: a bare `timesheet` event whenever Kimai's timesheet data changes.
 * It carries no data on purpose. The browser refetches through the role-scoped endpoints.
 */
export async function GET(request: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const unsubscribe = timesheetWatcher.subscribe(() => send("event: timesheet\ndata: {}\n\n"));
      const ping = setInterval(() => send(": ping\n\n"), PING_MS);
      cleanup = () => {
        clearInterval(ping);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed.
        }
      };
      request.signal.addEventListener("abort", cleanup, { once: true });
      send("retry: 5000\n\n");
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
