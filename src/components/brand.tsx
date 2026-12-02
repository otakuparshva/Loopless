import Link from "next/link";

import { Sprite } from "./sprites";

/** Loopless mark: Frankenstein, who joins separate agents into one team. Decorative. */
export function BrandMark({ size = 26 }: { size?: number }) {
  return <Sprite name="frank" size={size} />;
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand" aria-label="Loopless home">
      <BrandMark />
      <span aria-hidden="true">
        Loop<span className="brand-accent">less</span>
      </span>
    </Link>
  );
}
