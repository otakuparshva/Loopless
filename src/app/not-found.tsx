import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This page does not exist.</p>
      <p>
        <Link href="/">Go to the start page</Link>
      </p>
    </main>
  );
}
