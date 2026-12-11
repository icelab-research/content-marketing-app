const pill = [
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 border-ink px-5 py-2 font-semibold text-ink",
  "transition-[translate,box-shadow,background-color] duration-150 ease-out",
  "disabled:border-rule disabled:bg-canvas disabled:text-muted disabled:shadow-none",
].join(" ");

/** the main action: mint, with a hard shadow it presses into. */
export const buttonStyles = [
  pill,
  "bg-mint shadow-pop enabled:hover:-translate-0.5 enabled:hover:shadow-pop-lg",
  "enabled:active:translate-0.75 enabled:active:shadow-none",
].join(" ");

/** everything else: a flat white pill. */
export const quietButtonStyles = `${pill} bg-surface enabled:hover:bg-canvas-deep`;

export const cardStyles = "rounded-card border-2 border-ink bg-surface";
