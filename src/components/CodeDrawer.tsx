import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { SdkTraceEntry } from "../shared/types";
import { CopyButton } from "./CopyButton";
import { cardStyles } from "./styles";

type CodeDrawerProps = { open: boolean; onClose: () => void; traces: SdkTraceEntry[] };

/** every click on the page, as the sdk call behind it. newest first. */
export function CodeDrawer({ open, onClose, traces }: CodeDrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="code-title"
      onClose={onClose}
      onClick={(event) => {
        // the content fills the dialog, so a click on the dialog itself is the backdrop
        if (event.target === event.currentTarget) onClose();
      }}
      className="code-drawer"
    >
      <div className="min-h-full p-[clamp(20px,4vw,32px)]">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="code-title" className="text-[28px]!">
            The code behind it
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-surface hover:bg-canvas-deep"
          >
            <X size={20} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
        <p className="mb-6 text-muted">Each thing you click runs one of these. Newest first.</p>

        <ol className="grid grid-cols-1 gap-5">
          {traces.map((trace) => (
            <li key={trace.id} className={`${cardStyles} min-w-0 p-5`}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3>{trace.label}</h3>
                  <p className="mt-1 break-all font-mono text-[14px] text-muted">
                    {trace.method} {trace.endpoint}
                  </p>
                </div>
                <CopyButton text={trace.code_snippet} label="Copy" quiet />
              </div>
              <pre className="overflow-x-auto rounded-field bg-ink p-4 font-mono text-[14px] leading-relaxed text-on-violet">
                <code>{trace.code_snippet}</code>
              </pre>
              <details className="mt-3">
                <summary className="cursor-pointer py-2 text-[16px] font-semibold">What came back</summary>
                <pre className="mt-2 overflow-x-auto rounded-field bg-canvas p-4 font-mono text-[14px] leading-relaxed">
                  <code>{trace.response_preview}</code>
                </pre>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
}
