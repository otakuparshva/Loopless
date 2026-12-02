import type { Metadata } from "next";
import Link from "next/link";

import { Brand } from "@/components/brand";

export const metadata: Metadata = { title: "Privacy notice" };

// Factual description of what this version of Loopless does with data.
// It has not had legal review (security.md section 16) and must be reviewed before launch.
export default function PrivacyPage() {
  return (
    <main id="main" className="main" style={{ margin: "0 auto", maxWidth: 720 }}>
      <Brand />
      <h1 style={{ marginTop: "var(--space-6)" }}>Privacy notice</h1>
      <p className="notice notice-warning">This notice describes the current software. It has not yet been reviewed by a lawyer.</p>

      <h2>What Loopless stores</h2>
      <ul>
        <li>Your email address and a securely hashed password, managed by Supabase Auth.</li>
        <li>Your settings: display name, theme and whether optional memory is on.</li>
        <li>Files you upload, stored privately in your own workspace.</li>
        <li>Tasks you create, their plans, results and activity history.</li>
        <li>Notes you choose to save in optional memory.</li>
        <li>Security records such as sign-ins and approvals, without passwords or file contents.</li>
      </ul>

      <h2>What Loopless does not do</h2>
      <ul>
        <li>It does not use advertising trackers, analytics or session recording.</li>
        <li>It does not load fonts or scripts from third-party services.</li>
        <li>It does not send your data to an AI provider. No AI provider is connected.</li>
        <li>It does not share your workspace with other users.</li>
      </ul>

      <h2>Cookies</h2>
      <p>Loopless uses only essential cookies: one to keep you signed in and one to remember your theme.</p>

      <h2>Your choices</h2>
      <p>
        You can change your settings, delete your files and clear your optional memory at any time from{" "}
        <Link href="/settings">Settings</Link>. Turning memory off does not delete your task history.
      </p>
    </main>
  );
}
