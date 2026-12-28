import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Button({
  variant = "ghost",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "quiet" }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40",
        variant === "primary" && "bg-accent text-accent-fg",
        variant === "ghost" && "border border-line bg-subtle text-fg",
        variant === "quiet" && "h-9 px-2 text-muted",
        className,
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  count,
  children,
}: {
  label: string;
  hint?: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium">{label}</span>
        {typeof count === "number" ? (
          <span className="font-mono text-xs text-faint tabular-nums">{count}</span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="text-xs leading-normal text-muted">{hint}</span> : null}
    </label>
  );
}

export function Area(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "min-h-28 w-full resize-y rounded-md border border-line bg-bg px-3 py-2 text-sm leading-normal placeholder:text-faint",
        props.className,
      )}
    />
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-11 w-full rounded-md border border-line bg-bg px-3 text-sm placeholder:text-faint",
        props.className,
      )}
    />
  );
}

export const panel = "rounded-xl border border-line bg-elevated p-4";
