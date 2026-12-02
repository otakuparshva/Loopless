import type { Metadata } from "next";

import { Brand } from "@/components/brand";
import { Sprite } from "@/components/sprites";

export const metadata: Metadata = { title: "You are offline" };

// Static on purpose: the service worker stores this one page and shows it when a page
// cannot be loaded. It contains no personal data.
export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main id="main" className="auth-wrap">
      <div className="auth-card">
        <Brand />
        <div className="empty" style={{ padding: 0, textAlign: "left", justifyItems: "start" }}>
          <Sprite name="ghost" size={56} />
          <h1>You are offline</h1>
          <p>Loopless needs an internet connection to load your tasks, files and settings, to sign in, and to talk to Kiro on your computer.</p>
          <p>Nothing is lost. Reconnect, then try again.</p>
          {/* A full page load on purpose: it goes back through the network, not the client router. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="btn btn-primary" href="/tasks/new">
            Try again
          </a>
        </div>
      </div>
    </main>
  );
}
