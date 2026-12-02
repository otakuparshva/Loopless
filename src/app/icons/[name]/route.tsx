import { ImageResponse } from "next/og";

// App icons generated at build time from the Frankenstein mark, so no binary image files
// need to be kept in the repository.

const ICONS = {
  "icon-192.png": { size: 192, padding: 0.12 },
  "icon-512.png": { size: 512, padding: 0.12 },
  "apple-touch-icon.png": { size: 180, padding: 0.12 },
  // Maskable icons need the artwork inside the central safe zone (80%).
  "maskable-512.png": { size: 512, padding: 0.24 },
} as const;

type IconName = keyof typeof ICONS;

const FACE = [
  "...hhhhhhhh...",
  "..hhhhhhhhhh..",
  "..hghhghhghh..",
  "..gggggggggg..",
  ".bgkkggggkkgb.",
  ".bgkwggggwkgb.",
  "..gggggGgggg..",
  "..gGkkkkkkGg..",
  "..gggggggggg..",
  "...gggggggg...",
  "..ssssrrssss..",
  ".sSssssssssSs.",
  ".sSssssssssSs.",
  ".sSssssssssSs.",
];
const COLOURS: Record<string, string> = { k: "#15171a", h: "#23262b", g: "#7fae62", G: "#5d8a47", b: "#a4abb3", s: "#3b4250", S: "#2c323d", w: "#f2f1ec", r: "#c2410c" };

export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(ICONS).map((name) => ({ name }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const spec = ICONS[name as IconName];
  if (spec === undefined) return new Response("Not found", { status: 404 });

  const art = Math.round(spec.size * (1 - spec.padding * 2));
  const pixel = art / 14;
  const cells = FACE.flatMap((row, y) =>
    [...row].map((char, x) => {
      const fill = COLOURS[char];
      return fill === undefined ? null : (
        <div key={`${x}-${y}`} style={{ position: "absolute", left: x * pixel, top: y * pixel, width: pixel + 0.5, height: pixel + 0.5, background: fill }} />
      );
    }),
  );

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0d10" }}>
        <div style={{ position: "relative", width: art, height: art, display: "flex" }}>{cells}</div>
      </div>
    ),
    { width: spec.size, height: spec.size },
  );
}
