import type { ReactNode } from "react";

import { toggleThemeAction } from "@/app/theme-actions";
import { Brand } from "./brand";
import { Icon } from "./icons";
import { AppStatus, Crumb } from "./pwa";
import { Sprite } from "./sprites";

export type Theme = "dark" | "ashes";

/** Switches world. Used in the top bar and on the sidebar world card. */
export function ThemeToggle({ theme, variant = "top" }: { theme: Theme; variant?: "top" | "card" }) {
  const toAshes = theme === "dark";
  const label = variant === "card" ? (toAshes ? "Transform to Ashes" : "Return to Halloween") : toAshes ? "Ashes World" : "Halloween World";
  return (
    <form action={toggleThemeAction}>
      <button type="submit" className={variant === "card" ? "btn btn-sm btn-block" : "btn btn-sm"} aria-label={toAshes ? "Switch to the light Ashes World theme" : "Switch to the dark Halloween World theme"}>
        <Icon name={toAshes ? "sun" : "moon"} size={15} />
        {label}
      </button>
    </form>
  );
}

function WorldCard({ theme }: { theme: Theme }) {
  const dark = theme === "dark";
  return (
    <div className="world-card">
      <div className="world-art">
        <span className="moon" aria-hidden="true" />
        <Sprite name={dark ? "frank" : "human"} size={84} />
      </div>
      <div className="world-body">
        <div>
          <strong>{dark ? "Living Halloween World" : "Ashes World"}</strong>
          <p>{dark ? "Frankenstein orchestrates your tasks" : "Your human guide emerges from the ashes"}</p>
        </div>
        <ThemeToggle theme={theme} variant="card" />
      </div>
    </div>
  );
}

/**
 * The application frame shared by the signed-in workspace and the guest workspace:
 * sidebar with navigation, a top bar with page name, connection status and actions.
 */
export function Shell({
  theme,
  brandHref,
  nav,
  footer,
  topActions,
  children,
}: {
  theme: Theme;
  brandHref: string;
  nav: ReactNode;
  footer: ReactNode;
  topActions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Sidebar">
        <Brand href={brandHref} />
        {nav}
        <div className="sidebar-foot">
          <WorldCard theme={theme} />
          {footer}
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <details className="mobile-bar">
          <summary>
            <Brand href={brandHref} />
            <span className="btn btn-sm">
              <Icon name="menu" size={16} /> Menu
            </span>
          </summary>
          <div style={{ display: "grid", gap: "var(--space-4)", paddingBottom: "var(--space-4)" }}>
            {nav}
            {footer}
          </div>
        </details>
        <header className="topbar">
          <Crumb />
          <div className="topbar-actions">
            <AppStatus />
            <ThemeToggle theme={theme} />
            {topActions}
          </div>
        </header>
        <main id="main" className="main">
          {children}
        </main>
      </div>
    </div>
  );
}
