import type { ReactNode } from "react";

export interface TextProps {
  readonly children: ReactNode;
  readonly variant?: "body" | "muted" | "mono" | "error";
  readonly size?: "xs" | "sm" | "base";
  readonly className?: string;
}

const VARIANT_MAP = {
  body: "text-slate-700",
  muted: "text-slate-500",
  mono: "font-mono tabular-nums text-slate-800",
  error: "text-rose-700",
} as const;

const SIZE_MAP = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
} as const;

export function Text({
  children,
  variant = "body",
  size = "sm",
  className = "",
}: TextProps) {
  return (
    <p className={`${SIZE_MAP[size]} ${VARIANT_MAP[variant]} ${className}`}>
      {children}
    </p>
  );
}

