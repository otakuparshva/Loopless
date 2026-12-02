import { SystemStatus } from "./system-status";

export default function HomePage() {
  return (
    <main>
      <h1>Loopless</h1>
      <p>
        This is the technical foundation of Loopless. The task workspace has not been
        built yet.
      </p>
      <h2>System status</h2>
      <SystemStatus />
    </main>
  );
}
