"use client";

import { useEffect, useState } from "react";

// Asks the server "does this file exist?" with a HEAD request (no body is sent
// back). Used before loading an optional file, so a missing file never throws.
// The effect returns a cleanup that cancels the request, which keeps React
// Strict Mode happy (it runs every effect, cleans it up, and runs it again).
export function useFileExists(url: string, enabled: boolean): boolean {
  const [exists, setExists] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    fetch(url, { method: "HEAD", signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setExists(response.ok);
      })
      .catch(() => {
        if (!controller.signal.aborted) setExists(false);
      });
    return () => controller.abort();
  }, [url, enabled]);

  return enabled && exists;
}
