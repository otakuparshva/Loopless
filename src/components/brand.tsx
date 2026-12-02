import Link from "next/link";

/**
 * Loopless mark: a low-poly head assembled from separate facets, a quiet nod to the
 * Chimera idea of parts joined into one. Decorative, so hidden from assistive technology.
 */
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <polygon points="16,2 27,9 16,13" fill="var(--accent)" />
      <polygon points="16,2 5,9 16,13" fill="var(--accent-strong)" opacity="0.75" />
      <polygon points="5,9 16,13 9,24" fill="var(--text-muted)" />
      <polygon points="27,9 16,13 23,24" fill="var(--text-muted)" opacity="0.7" />
      <polygon points="9,24 16,13 23,24 16,30" fill="var(--text)" opacity="0.85" />
      <line x1="11" y1="18" x2="21" y2="18" stroke="var(--bg)" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
    </svg>
  );
}

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="brand">
      <BrandMark />
      <span>Loopless</span>
    </Link>
  );
}
