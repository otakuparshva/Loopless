import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { loadServerConfig } from "@/lib/env.server";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const configured = loadServerConfig().ok;
  return (
    <main id="main" className="auth-wrap">
      <div className="auth-card">
        <Brand />
        {configured ? (
          children
        ) : (
          <div className="notice notice-error" role="alert">
            <p>
              <strong>Loopless is not connected to its database yet.</strong>
            </p>
            <p className="small">
              Sign-in becomes available once the Supabase settings in <span className="mono">.env.local</span> are filled in.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
