"use client";

import { useEffect } from "react";

/**
 * Keeps the page colours in step with the saved theme after a refresh from the server
 * (for example after saving Settings), even if the <html> attribute itself was not updated.
 */
export function ThemeSync({ theme }: { theme: "dark" | "ashes" }) {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return null;
}
