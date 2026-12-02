/**
 * Pixel-art characters for the two worlds, drawn as inline SVG so nothing is downloaded.
 * Decorative only: each sprite is hidden from assistive technology and always sits next
 * to a visible text label.
 */

const PALETTE: Record<string, string> = {
  k: "#15171a", // outline, eyes
  h: "#23262b", // dark hair
  g: "#7fae62", // Frankenstein skin
  G: "#5d8a47", // skin shade
  b: "#a4abb3", // bolts, bone shadow
  s: "#3b4250", // jacket
  S: "#2c323d", // jacket shade
  w: "#f2f1ec", // white
  W: "#d9d7cf", // white shade
  o: "#e8701a", // pumpkin
  O: "#b8510c", // pumpkin shade
  l: "#4f7a2a", // stem
  y: "#f4c15d", // glow
  p: "#e6b48f", // human skin
  P: "#c99572", // human skin shade
  n: "#6b4a34", // brown hair
  a: "#8a8f96", // ash grey
  A: "#6c7178", // ash shade
  v: "#5b3f8c", // witch purple
  r: "#c2410c", // accent
};

export type SpriteName = "frank" | "human" | "ghost" | "skeleton" | "pumpkin" | "bat" | "witch";

const SPRITES: Record<SpriteName, string[]> = {
  frank: [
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
  ],
  human: [
    "...nnnnnnnn...",
    "..nnnnnnnnnn..",
    "..nnpppppnnn..",
    "..pppppppppp..",
    "..pkkppppkkp..",
    "..pppppppppp..",
    "..ppppPPpppp..",
    "..pppkkkkppp..",
    "...pppppppp...",
    "....pppppp....",
    "..aaaaaaaaaa..",
    ".aAaaaaaaaaAa.",
    ".aAaaaaaaaaAa.",
    ".aAaaaaaaaaAa.",
  ],
  ghost: [
    "....wwwwww....",
    "..wwwwwwwwww..",
    ".wwwwwwwwwwww.",
    ".wwwkkwwkkwww.",
    ".wwwkkwwkkwww.",
    ".wwwwwwwwwwww.",
    ".wwwwwkkwwwww.",
    ".wwwwwkkwwwww.",
    ".wwwwwwwwwwww.",
    ".wwwwwwwwwwwW.",
    ".wwwwwwwwwwWW.",
    ".wwWwwwWwwwWW.",
    ".ww.wwW.wwW.W.",
    ".w...w...w....",
  ],
  skeleton: [
    "...wwwwwwww...",
    "..wwwwwwwwww..",
    ".wwwwwwwwwwww.",
    ".wwkkkwwkkkww.",
    ".wwkkkwwkkkww.",
    ".wwwwwwwwwwww.",
    "..wwwwkkwwww..",
    "...wwwwwwww...",
    "...wkwkwkww...",
    "....wwwwww....",
    "..ssssssssss..",
    ".ssrssssssrss.",
    ".ssbbsbbsbbss.",
    ".ssssssssssss.",
  ],
  pumpkin: [
    "......ll......",
    ".....ll.......",
    "...oooOooo....",
    "..ooooOoooo...",
    ".ooooOOOoooo..",
    ".okkoOooOkko..",
    ".oykoOooOyko..",
    ".ooooOkoOooo..",
    ".ooooOooOooo..",
    ".okyyykyyyko..",
    ".ookyyyyykoo..",
    "..oooOooOoo...",
    "...ooOOOoo....",
    "..............",
  ],
  bat: [
    "..............",
    "..............",
    "v....v..v....v",
    "vv...vvvv...vv",
    "vvv..vvvv..vvv",
    "vvvvvvvvvvvvvv",
    "vvvvvyykyyvvvv",
    "vvvvvvvvvvvvvv",
    ".vvvvvvvvvvvv.",
    "..vv.vvvv.vv..",
    "..v...vv...v..",
    "..............",
    "..............",
    "..............",
  ],
  witch: [
    "......vv......",
    ".....vvvv.....",
    "....vvvvvv....",
    "...vvvrrvvv...",
    ".vvvvvvvvvvvv.",
    "...nppppppn...",
    "...pkkppkkp...",
    "...pppppppp...",
    "...ppkkkkpp...",
    "....pppppp....",
    "...vvvvvvvv...",
    "..vvvvvvvvvv..",
    "..vvvvvvvvvv..",
    "..vvvvvvvvvv..",
  ],
};

/** Merge horizontal runs of the same colour into one rect, so each sprite stays small. */
function rects(rows: string[]) {
  const out: Array<{ x: number; y: number; w: number; fill: string }> = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x] ?? ".";
      let end = x + 1;
      while (end < row.length && row[end] === char) end += 1;
      const fill = PALETTE[char];
      if (fill !== undefined) out.push({ x, y, w: end - x, fill });
      x = end;
    }
  });
  return out;
}

export function Sprite({ name, size = 32 }: { name: SpriteName; size?: number }) {
  const rows = SPRITES[name];
  return (
    <svg className="pixel" width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" focusable="false">
      {rects(rows).map((rect) => (
        <rect key={`${rect.x}-${rect.y}`} x={rect.x} y={rect.y} width={rect.w} height={1} fill={rect.fill} />
      ))}
    </svg>
  );
}

/** The sprite that represents each built-in capability. */
export function spriteForCapability(capability: string): SpriteName {
  switch (capability) {
    case "csv.summary":
      return "ghost";
    case "csv.compare":
      return "skeleton";
    case "text.stats":
      return "witch";
    case "json.inspect":
      return "bat";
    default:
      return "pumpkin";
  }
}
