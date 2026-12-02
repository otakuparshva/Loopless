"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setThemeAction } from "@/app/theme-actions";
import { Icon } from "./icons";

export type Theme = "dark" | "ashes";

/**
 * Switches world. The colours change at once in the browser; the choice is then saved
 * and the page refreshed so the characters and labels follow.
 */
export function ThemeToggle({ theme, variant = "top" }: { theme: Theme; variant?: "top" | "card" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const toAshes = theme === "dark";
  const target: Theme = toAshes ? "ashes" : "dark";
  const label = variant === "card" ? (toAshes ? "Transform to Ashes" : "Return to Halloween") : toAshes ? "Ashes World" : "Halloween World";

  return (
    <button
      type="button"
      className={variant === "card" ? "btn btn-sm btn-block" : "btn btn-sm"}
      aria-label={toAshes ? "Switch to the light Ashes World theme" : "Switch to the dark Halloween World theme"}
      disabled={pending}
      onClick={() => {
        document.documentElement.dataset.theme = target;
        start(async () => {
          await setThemeAction(target);
          router.refresh();
        });
      }}
    >
      <Icon name={toAshes ? "sun" : "moon"} size={15} />
      {label}
    </button>
  );
}
