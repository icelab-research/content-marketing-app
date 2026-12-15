import { Sparkles, X } from "lucide-react";
import { ActionButton } from "./ActionButton";
import { formatRange } from "../lib/format";
import type { Clip } from "../shared/types";
import { CopyButton } from "./CopyButton";
import { cardStyles, quietButtonStyles } from "./styles";

type SendCardProps = {
  clips: Clip[];
  caption: string;
  writing: boolean;
  onCaptionChange: (caption: string) => void;
  onWrite: () => void;
  onRemove: (id: string) => void;
};

/** plain text on purpose: it pastes the same into slack, whatsapp or an email. */
function buildMessage(clips: Clip[], caption: string, deadline: string) {
  const links = clips.map((clip, i) => `${i + 1}. ${clip.heading} (${formatRange(clip)})\n${clip.clip_url}`);
  return [caption.trim(), ...links, deadline].filter(Boolean).join("\n\n");
}

export function SendCard({ clips, caption, writing, onCaptionChange, onWrite, onRemove }: SendCardProps) {
  if (clips.length === 0) {
    return (
      <p className={`${cardStyles} p-8 text-center text-muted`}>
        Nothing here yet. Pick a clip above and it'll land here.
      </p>
    );
  }

  const expiresAt = Math.min(...clips.map((clip) => Date.parse(clip.expires_at)));
  const deadline = `Review before ${new Date(expiresAt).toUTCString()}.`;

  return (
    <div className={`${cardStyles} grid grid-cols-1 gap-8 p-[clamp(20px,3vw,36px)] shadow-pop-lg md:grid-cols-2`}>
      <div>
        <h3 className="mb-4">
          {clips.length} {clips.length === 1 ? "clip" : "clips"}
        </h3>
        <ul className="grid grid-cols-1 gap-3">
          {clips.map((clip) => (
            <li key={clip.id} className="flex animate-rise items-center gap-4">
              <Thumb src={clip.thumbnail_url} />
              <a
                href={clip.clip_url}
                target="_blank"
                rel="noreferrer"
                className="group min-w-0 flex-1 py-1 font-semibold"
              >
                <span className="underline decoration-rule decoration-2 underline-offset-4 group-hover:decoration-violet">
                  {clip.heading}
                </span>
                <span className="block text-[16px] font-normal tabular-nums text-muted">{formatRange(clip)}</span>
              </a>
              <ActionButton
                aria-label={`Remove ${clip.heading}, ${formatRange(clip)}`}
                onClick={() => onRemove(clip.id)}
                className="grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-150 hover:bg-canvas-deep"
              >
                <X size={20} strokeWidth={2.5} aria-hidden="true" />
              </ActionButton>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col">
        <label htmlFor="caption" className="mb-4 text-[22px] font-semibold leading-tight tracking-[-0.01em]">
          Caption
        </label>
        <textarea
          id="caption"
          rows={4}
          value={caption}
          readOnly={writing}
          onChange={(event) => onCaptionChange(event.target.value)}
          placeholder="Say something nice, or let the video write it."
          className="flex-1 resize-none"
        />
        <p className="mt-4 text-[16px] text-muted">{deadline}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <CopyButton
            text={buildMessage(clips, caption, deadline)}
            label="Copy message"
            expiresAt={expiresAt}
          />
          <ActionButton onClick={onWrite} disabled={writing} className={quietButtonStyles}>
            <Sparkles size={18} strokeWidth={2.5} aria-hidden="true" />
            {writing ? "Watching the clip" : "Write it for me"}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}

export function Thumb({ src }: { src: string }) {
  return (
    <span className="block h-11 w-16 shrink-0 sm:h-14 sm:w-22 overflow-hidden rounded-field border-2 border-ink bg-canvas-deep">
      {src && <img src={src} alt="" className="size-full object-cover" />}
    </span>
  );
}
