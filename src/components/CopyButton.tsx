import { useEffect, useState } from "react";
import { Check, Copy, AlertCircle } from "lucide-react";

type CopyButtonProps = {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md";
  className?: string;
};

export function CopyButton({
  text,
  label = "Copy",
  copiedLabel = "Copied",
  variant = "secondary",
  size = "sm",
  className = "",
}: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  const sizeClass =
    size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm";
  const variantClass =
    variant === "primary"
      ? "btn-primary"
      : variant === "ghost"
        ? "btn-ghost"
        : "btn-secondary";

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`btn-base ${variantClass} ${sizeClass} ${className}`}
      aria-live="polite"
    >
      {status === "copied" ? (
        <>
          <Check className="h-3.5 w-3.5 shrink-0 text-[#08783f]" aria-hidden="true" />
          <span>{copiedLabel}</span>
        </>
      ) : status === "error" ? (
        <>
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#d7193f]" aria-hidden="true" />
          <span>Copy failed</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
