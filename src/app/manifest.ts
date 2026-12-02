import type { MetadataRoute } from "next";

/** Web app manifest: lets supported browsers install Loopless as its own app window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Loopless",
    short_name: "Loopless",
    description: "Delegate business tasks to a team of agents, with your approval at every step.",
    // "/" shows the public workspace to visitors and sends signed-in users to their tasks,
    // so opening the installed app never lands a visitor on a sign-in redirect.
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "any",
    background_color: "#0b0d10",
    theme_color: "#0b0d10",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "New task", url: "/tasks/new" },
      { name: "Task history", url: "/tasks" },
      { name: "Local Kiro", url: "/kiro" },
    ],
  };
}
