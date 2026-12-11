import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { buttonStyles } from "./styles";

type CopyButtonProps = { text: string; label: string; className?: string };

export function CopyButton({ text, label, className = buttonStyles }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  // "Copied" is only true for the text that was copied
  useEffect(() => setStatus("idle"), [text]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  const Icon = status === "copied" ? Check : Copy;
  return (
    <button type="button" onClick={copy} className={className}>
      <Icon size={18} strokeWidth={2.75} aria-hidden="true" />
      <span aria-live="polite">
        {status === "copied" ? "Copied" : status === "failed" ? "Couldn't copy" : label}
      </span>
    </button>
  );
}
