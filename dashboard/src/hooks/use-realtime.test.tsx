import { act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRealtime } from "./use-realtime";

class MockEventSource {
  static instances: MockEventSource[] = [];
  onopen: (() => void) | null = null;
  closed = false;
  listeners: Record<string, () => void> = {};
  constructor(public url: string) {
    MockEventSource.instances.push(this);
  }
  addEventListener(type: string, fn: () => void) {
    this.listeners[type] = fn;
  }
  close() {
    this.closed = true;
  }
}

function setup() {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(() => useRealtime(), { wrapper });
  return { invalidate, view };
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { value: state, configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("useRealtime", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    MockEventSource.instances = [];
    vi.stubGlobal("EventSource", MockEventSource);
    setVisibility("visible");
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("refetches once for a burst of timesheet events, only for timesheet queries", () => {
    const { invalidate } = setup();
    const source = MockEventSource.instances[0];
    expect(source.url).toMatch(/\/events$/);

    act(() => {
      source.listeners.timesheet();
      source.listeners.timesheet();
      vi.advanceTimersByTime(2000);
    });

    expect(invalidate).toHaveBeenCalledTimes(1);
    const predicate = (invalidate.mock.calls[0][0] as { predicate: (q: unknown) => boolean }).predicate;
    expect(predicate({ queryKey: ["overview", {}] })).toBe(true);
    expect(predicate({ queryKey: ["users"] })).toBe(false);
  });

  it("closes while hidden, reopens when visible and refreshes, and closes on unmount", () => {
    const { invalidate, view } = setup();
    const first = MockEventSource.instances[0];
    act(() => first.onopen?.());
    expect(invalidate).not.toHaveBeenCalled();

    act(() => setVisibility("hidden"));
    expect(first.closed).toBe(true);

    act(() => setVisibility("visible"));
    const second = MockEventSource.instances[1];
    act(() => {
      second.onopen?.();
      vi.advanceTimersByTime(2000);
    });
    expect(invalidate).toHaveBeenCalledTimes(1);

    view.unmount();
    expect(second.closed).toBe(true);
  });
});
