import { useHydrated } from "@tanstack/react-router";
import type { ComponentProps } from "react";

// native form submits work before hydration, but click handlers do not.
export function ActionButton({ disabled, ...props }: Omit<ComponentProps<"button">, "type">) {
  const hydrated = useHydrated();
  return (
    <button
      {...props}
      type="button"
      disabled={!hydrated || disabled}
      aria-disabled={hydrated ? props["aria-disabled"] : undefined}
    />
  );
}
