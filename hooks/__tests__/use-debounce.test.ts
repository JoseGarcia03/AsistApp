import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useDebounce } from "../use-debounce";

describe("useDebounce", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns initial value immediately", () => {
    const { result } = renderHook(() => useDebounce("hello", 500));
    expect(result.current).toBe("hello");
  });

  it("updates after delay elapses", async () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value, delay }: { value: string; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: "hello", delay: 500 } },
    );

    expect(result.current).toBe("hello");

    rerender({ value: "world", delay: 500 });

    // Before full delay, value should still be "hello"
    vi.advanceTimersByTime(200);
    expect(result.current).toBe("hello");

    // Fire the remaining time — React will process the state update
    vi.advanceTimersByTime(300);

    // Need to flush promises/microtasks for React to commit the state
    await vi.waitFor(() => {
      expect(result.current).toBe("world");
    });
  });

  it("resets timer on rapid changes", async () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value, delay }: { value: string; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: "a", delay: 500 } },
    );

    rerender({ value: "ab", delay: 500 });
    vi.advanceTimersByTime(200);

    rerender({ value: "abc", delay: 500 });
    vi.advanceTimersByTime(200);

    // Should NOT have updated to "ab" since timer was reset
    expect(result.current).toBe("a");

    // Advance remaining time
    vi.advanceTimersByTime(300);

    await vi.waitFor(() => {
      expect(result.current).toBe("abc");
    });
  });

  it("works with numeric values", async () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value, delay }: { value: number; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: 0, delay: 300 } },
    );

    rerender({ value: 42, delay: 300 });
    vi.advanceTimersByTime(300);

    await vi.waitFor(() => {
      expect(result.current).toBe(42);
    });
  });

  it("handles delay of 0", async () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(
      ({ value, delay }: { value: string; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: "first", delay: 0 } },
    );

    rerender({ value: "second", delay: 0 });
    vi.advanceTimersByTime(0);

    await vi.waitFor(() => {
      expect(result.current).toBe("second");
    });
  });

  it("cleans up timer on unmount", () => {
    vi.useFakeTimers();
    const clearTimeoutSpy = vi.spyOn(globalThis, "clearTimeout");

    const { unmount } = renderHook(
      ({ value, delay }: { value: string; delay: number }) =>
        useDebounce(value, delay),
      { initialProps: { value: "hello", delay: 500 } },
    );

    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
    clearTimeoutSpy.mockRestore();
  });
});
