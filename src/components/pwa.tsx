"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Icon } from "./icons";

const PAGE_NAMES: Array<[string, string]> = [
  ["/tasks/new", "New Task"],
  ["/tasks/", "Task"],
  ["/tasks", "History"],
  ["/kiro/jobs/", "Kiro job"],
  ["/kiro", "Local Kiro"],
  ["/plugins", "Plugins"],
  ["/agents/new", "Create Agent"],
  ["/agents", "Agents"],
  ["/workflows", "Workflows"],
  ["/files", "Files"],
  ["/settings", "Settings"],
  ["/admin", "Administration"],
];

export function Crumb() {
  const pathname = usePathname();
  const name = pathname === "/" ? "New Task" : (PAGE_NAMES.find(([prefix]) => pathname === prefix || pathname.startsWith(prefix))?.[1] ?? "Workspace");
  return (
    <p className="crumb" style={{ margin: 0 }}>
      Loopless Workspace / <strong>{name}</strong>
    </p>
  );
}

type Connection = "online" | "offline" | "server_down";

/** Chromium's install prompt event. Not in the TypeScript DOM library. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

const HEALTH_INTERVAL_MS = 120_000;

/**
 * Connection indicator, install button and update prompt for the installable app.
 * Online/offline comes from the browser; "server unreachable" from /api/health.
 */
export function AppStatus() {
  const [connection, setConnection] = useState<Connection>("online");
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      if (!navigator.onLine) {
        setConnection("offline");
        return;
      }
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        if (!cancelled) setConnection(response.ok ? "online" : "server_down");
      } catch {
        if (!cancelled) setConnection(navigator.onLine ? "server_down" : "offline");
      }
    };
    const onOnline = () => void check();
    const onOffline = () => setConnection("offline");
    const onVisible = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void check();
    }, HEALTH_INTERVAL_MS);
    void check();
    return () => {
      cancelled = true;
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    // The service worker is only used in production builds. In development it would cache
    // build files that change on every edit.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let reloading = false;
    const onControllerChange = () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((registration) => {
        // A new version waits until the user chooses to reload, so a running task view is
        // never swapped out underneath them.
        if (registration.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting);
        registration.addEventListener("updatefound", () => {
          const incoming = registration.installing;
          incoming?.addEventListener("statechange", () => {
            if (incoming.state === "installed" && navigator.serviceWorker.controller) setWaiting(incoming);
          });
        });
      })
      .catch(() => {
        // Installation is optional. The site keeps working as a normal web page.
      });
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, []);

  const pill =
    connection === "online"
      ? { className: "pill pill-ok", label: "Online" }
      : connection === "offline"
        ? { className: "pill pill-bad", label: "Offline" }
        : { className: "pill pill-warn", label: "Server unreachable" };

  return (
    <>
      <span className={pill.className} role="status" title={connection === "offline" ? "You are offline. Tasks, files and sign-in need a connection." : undefined}>
        {pill.label}
      </span>
      {installEvent && (
        <button
          type="button"
          className="btn btn-sm"
          onClick={async () => {
            await installEvent.prompt();
            await installEvent.userChoice;
            setInstallEvent(null);
          }}
        >
          <Icon name="upload" size={15} /> Install app
        </button>
      )}
      {waiting && (
        <div className="banner" role="status">
          <span className="small">A new version of Loopless is ready.</span>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => waiting.postMessage({ type: "SKIP_WAITING" })}>
            Reload
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={() => setWaiting(null)}>
            Later
          </button>
        </div>
      )}
    </>
  );
}
