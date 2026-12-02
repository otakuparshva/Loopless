"use client";

// Route-level error boundary. It deliberately shows no error details.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main>
      <h1>Something went wrong</h1>
      <p>Loopless could not show this page. Nothing was changed.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
