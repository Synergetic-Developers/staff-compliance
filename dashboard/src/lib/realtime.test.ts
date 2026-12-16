// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWatcher } from "./realtime";

describe("createWatcher", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("stays quiet on the baseline read and tells listeners only when the value changes", async () => {
    let value = "a";
    const read = vi.fn(async () => value);
    const listener = vi.fn();
    createWatcher(read, 1000).subscribe(listener);

    await vi.advanceTimersByTimeAsync(0);
    expect(listener).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1000);
    expect(listener).not.toHaveBeenCalled();

    value = "b";
    await vi.advanceTimersByTimeAsync(1000);
    expect(listener).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("polls only while someone is subscribed, with one loop for all listeners", async () => {
    const read = vi.fn(async () => "a");
    const watcher = createWatcher(read, 1000);

    const stopA = watcher.subscribe(() => {});
    const stopB = watcher.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(2000);
    expect(read).toHaveBeenCalledTimes(3);

    stopA();
    await vi.advanceTimersByTimeAsync(1000);
    expect(read).toHaveBeenCalledTimes(4);

    stopB();
    await vi.advanceTimersByTimeAsync(5000);
    expect(read).toHaveBeenCalledTimes(4);

    watcher.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    expect(read).toHaveBeenCalledTimes(5);
  });

  it("keeps polling after a failed read and after a throwing listener", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const values = ["a", "boom", "b"];
    const read = vi.fn(async () => {
      const next = values.shift() ?? "b";
      if (next === "boom") throw new Error("db down");
      return next;
    });
    const healthy = vi.fn();
    const watcher = createWatcher(read, 1000);
    watcher.subscribe(() => {
      throw new Error("closed stream");
    });
    watcher.subscribe(healthy);

    await vi.advanceTimersByTimeAsync(2000);
    expect(healthy).toHaveBeenCalledTimes(1);
  });
});
