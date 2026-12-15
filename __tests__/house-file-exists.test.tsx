// useFileExists: a missing file must not crash, and every effect must clean up
// (React Strict Mode runs each effect twice in development).
import { StrictMode } from "react";
import { act, render, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useFileExists } from "@/components/house/useFileExists";

afterEach(() => vi.unstubAllGlobals());

const strict = ({ children }: { children: React.ReactNode }) => <StrictMode>{children}</StrictMode>;

test("is true when the file answers 200", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
  const { result } = renderHook(() => useFileExists("/a.glb", true), { wrapper: strict });
  await waitFor(() => expect(result.current).toBe(true));
});

test("is false when the file is missing (404)", async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: false });
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useFileExists("/a.glb", true), { wrapper: strict });
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await act(async () => {});
  expect(result.current).toBe(false);
});

test("is false and does not throw when the request fails", async () => {
  const fetchMock = vi.fn().mockRejectedValue(new TypeError("network"));
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useFileExists("/a.glb", true), { wrapper: strict });
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await act(async () => {});
  expect(result.current).toBe(false);
});

test("does not call the server when disabled", () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  const { result } = renderHook(() => useFileExists("/a.glb", false));
  expect(fetchMock).not.toHaveBeenCalled();
  expect(result.current).toBe(false);
});

test("unmounting cancels the request", () => {
  const signals: AbortSignal[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, init: RequestInit) => {
      signals.push(init.signal as AbortSignal);
      return new Promise(() => {});
    }),
  );
  const { unmount } = renderHook(() => useFileExists("/a.glb", true));
  expect(signals).toHaveLength(1);
  expect(signals[0].aborted).toBe(false);
  unmount();
  expect(signals[0].aborted).toBe(true);
});

test("Strict Mode cancels the first request and keeps the second", () => {
  const signals: AbortSignal[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((_url: string, init: RequestInit) => {
      signals.push(init.signal as AbortSignal);
      return new Promise(() => {});
    }),
  );
  function Probe() {
    useFileExists("/a.glb", true);
    return null;
  }
  const { unmount } = render(
    <StrictMode>
      <Probe />
    </StrictMode>,
  );
  expect(signals).toHaveLength(2);
  expect(signals[0].aborted).toBe(true);
  expect(signals[1].aborted).toBe(false);
  unmount();
  expect(signals[1].aborted).toBe(true);
});
