// the mascot: your s3 bucket, with a face and a few videos poking out.

/** big version for the hero. its eyes dart about while a search is running. */
export function BucketBuddy({ searching }: { searching: boolean }) {
  return (
    <svg viewBox="0 0 320 320" className="w-full" aria-hidden="true" focusable="false">
      <g className="stroke-ink" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
        <g transform="rotate(-14 92 110)">
          <rect x="52" y="48" width="84" height="120" rx="16" className="fill-blush" />
          <path d="M84 80v26l21-13z" className="fill-surface" />
        </g>
        <g transform="rotate(13 232 110)">
          <rect x="188" y="46" width="84" height="120" rx="16" className="fill-canvas" />
          <path d="M220 78v26l21-13z" className="fill-mint" />
        </g>
        <g>
          <rect x="114" y="22" width="92" height="130" rx="16" className="fill-surface" />
          <path d="M149 58v30l24-15z" className="fill-violet" />
        </g>
        <path d="M44 138h232l-22 148a18 18 0 0 1-18 15H84a18 18 0 0 1-18-15z" className="fill-mint" />
        <rect x="32" y="122" width="256" height="34" rx="17" className="fill-mint" />
        <path d="M140 246q20 20 40 0" fill="none" />
      </g>
      <ellipse cx="100" cy="240" rx="15" ry="9" className="fill-blush" />
      <ellipse cx="220" cy="240" rx="15" ry="9" className="fill-blush" />
      <g className={`origin-center fill-ink [transform-box:fill-box] ${searching ? "animate-look" : "animate-blink"}`}>
        <circle cx="122" cy="212" r="11" />
        <circle cx="198" cy="212" r="11" />
      </g>
    </svg>
  );
}

/** small version for the header. public/favicon.svg is the same drawing. */
export function BucketMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" className="shrink-0" aria-hidden="true" focusable="false">
      <g className="fill-mint stroke-ink" strokeWidth="3" strokeLinejoin="round">
        <path d="M6 13h28l-3 21a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" />
        <rect x="3" y="6" width="34" height="9" rx="4.5" />
      </g>
      <g className="fill-ink">
        <circle cx="15" cy="23" r="2.2" />
        <circle cx="25" cy="23" r="2.2" />
      </g>
      <path d="M17 28.5q3 2.6 6 0" fill="none" className="stroke-ink" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
