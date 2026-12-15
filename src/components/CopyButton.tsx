import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { ActionButton } from "./ActionButton";
import { buttonStyles } from "./styles";

type CopyButtonProps = { text: string; label: string; className?: string; expiresAt?: number };

export function CopyButton({ text, label, expiresAt, className = buttonStyles }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  // "Copied" is only true for the text that was copied
  useEffect(() => setStatus("idle"), [text]);

  const [expired, setExpired] = useState(false);
  useEffect(() => {
    setExpired(false);
    if (expiresAt === undefined) return;
    const timer = setTimeout(() => setExpired(true), expiresAt - Date.now());
    return () => clearTimeout(timer);
  }, [expiresAt]);

  async function copy() {
    if (expiresAt !== undefined && !(Date.now() < expiresAt)) {
      setExpired(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  if (expired) return <p role="status">A link expired. Remove the expired clip and pick it again.</p>;

  const Icon = status === "copied" ? Check : Copy;
  return (
    <ActionButton onClick={copy} className={className}>
      <Icon size={18} strokeWidth={2.75} aria-hidden="true" />
      <span aria-live="polite">
        {status === "copied" ? "Copied" : status === "failed" ? "Couldn't copy" : label}
      </span>
    </ActionButton>
  );
}
