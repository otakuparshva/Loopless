"use client";

// Route-level error boundary. It deliberately shows no error details.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="auth-wrap">
      <div className="auth-card">
        <h1>Something went wrong</h1>
        <p className="muted">Loopless could not show this page just now. Nothing was changed, and you have not been signed out.</p>
        <div className="btn-row">
          <button type="button" className="btn btn-primary" onClick={reset}>
            Try again
          </button>
          {/* A full page load, so a temporary problem is retried from scratch. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="btn" href="/">
            Go to the home page
          </a>
        </div>
      </div>
    </main>
  );
}
