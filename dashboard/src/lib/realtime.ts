type Listener = () => void;

/**
 * Polls `read` while anyone is subscribed and calls every listener when its value changes.
 * The first read only sets the baseline, so a new subscriber is not told about old changes.
 */
export function createWatcher(read: () => Promise<string>, intervalMs: number) {
  const listeners = new Set<Listener>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let last: string | undefined;

  async function tick() {
    timer = undefined;
    running = true;
    try {
      const next = await read();
      if (last !== undefined && next !== last) {
        for (const listener of listeners) {
          try {
            listener();
          } catch {
            // One dead connection must not stop the others from hearing about the change.
          }
        }
      }
      last = next;
    } catch (err) {
      console.error("[realtime] poll failed", err);
    }
    running = false;
    if (listeners.size > 0) timer = setTimeout(tick, intervalMs);
  }

  return {
    subscribe(listener: Listener): () => void {
      listeners.add(listener);
      if (!running && timer === undefined) void tick();
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          clearTimeout(timer);
          timer = undefined;
          last = undefined;
        }
      };
    },
  };
}
