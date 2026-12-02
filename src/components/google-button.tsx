"use client";

import { useFormStatus } from "react-dom";

import { signInWithGoogle } from "../app/(auth)/actions";

function GoogleMark() {
  // Google "G" mark, decorative.
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.5 17.6 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.6 10.7l7.8-6z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.8-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4-13.6-9.7l-7.8 6C6.6 42.6 14.6 48 24 48z" />
    </svg>
  );
}

function Button() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn" style={{ width: "100%" }} disabled={pending}>
      <GoogleMark />
      {pending ? "Opening Google…" : "Continue with Google"}
    </button>
  );
}

/** "Continue with Google". After signing in, the user returns to `next`. */
export function GoogleButton({ next = "/tasks/new" }: { next?: string }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next} />
      <Button />
    </form>
  );
}
