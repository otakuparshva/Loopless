import type { Metadata } from "next";
import Link from "next/link";

import { getKiroConnection } from "@/modules/desktop-device/service.server";

export const metadata: Metadata = { title: "Plugins" };

const PLUGINS = [
  { name: "Google Workspace", examples: "Gmail, Google Drive, Docs, Sheets, Calendar" },
  { name: "Zoho", examples: "Zoho CRM, Books, Mail, Desk" },
  { name: "Microsoft 365", examples: "Outlook, OneDrive, Excel, Teams" },
  { name: "Slack", examples: "Channels and messages" },
  { name: "Notion", examples: "Pages and databases" },
  { name: "HubSpot", examples: "Contacts, deals and tickets" },
  { name: "Salesforce", examples: "Accounts, leads and opportunities" },
  { name: "QuickBooks and Xero", examples: "Invoices, bills and reports" },
];

export default async function PluginsPage() {
  const kiro = await getKiroConnection();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Plugins</h1>
          <p className="muted">Let your Kiro agents work with the business tools you already use.</p>
        </div>
        <span className={kiro.state === "ready" ? "pill pill-ok" : "pill"} role="status">
          Local Kiro: {kiro.label}
        </span>
      </div>

      <section className="panel" aria-labelledby="how-plugins">
        <h2 id="how-plugins">How plugins work</h2>
        <ol className="howto">
          <li>
            Plugins connect to <strong>your own Kiro</strong> on your computer, through Kiro&apos;s MCP support. You add each tool in Kiro and sign in to it there, so your Google, Zoho or other
            passwords never pass through Loopless.
          </li>
          <li>
            In a task, mention a Kiro agent, for example <span className="mono">@email-writer draft replies to today&apos;s unread Gmail</span>.
          </li>
          <li>
            Each time Kiro wants to use a plugin, the Loopless companion on your computer shows what it wants to do and asks you to allow or refuse that one action.
          </li>
        </ol>
        <p className="small muted" style={{ margin: "var(--space-3) 0 0" }}>
          How to add a tool to Kiro: <a href="https://kiro.dev/docs/mcp/">kiro.dev/docs/mcp</a>. Use the MCP server that the tool&apos;s provider offers or recommends.
        </p>
      </section>

      <h2>Tools you can connect this way</h2>
      <div className="card-grid">
        {PLUGINS.map((plugin) => (
          <article key={plugin.name} className="card">
            <h3>{plugin.name}</h3>
            <p className="small muted" style={{ margin: 0 }}>
              {plugin.examples}
            </p>
            <div className="card-foot">
              <span className="small">Set up in your Kiro</span>
            </div>
          </article>
        ))}
      </div>

      <div className="notice notice-info" role="note">
        <strong>Good to know.</strong> Loopless does not hold its own connection to these services. A direct connection run by Loopless needs an application registered with each provider and
        your approval, and is not set up. Plugins only work for Kiro jobs, while your computer and the companion are running. <Link href="/kiro">Set up Local Kiro</Link>
      </div>
    </>
  );
}
