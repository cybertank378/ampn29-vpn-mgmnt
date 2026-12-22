import type { ReactNode } from "react";

export interface StackProps {
  readonly children: ReactNode;
  readonly direction?: "row" | "col";
  readonly gap?: "1" | "2" | "3" | "4" | "6";
  readonly align?: "start" | "center" | "end" | "stretch";
  readonly justify?: "start" | "center" | "end" | "between";
  readonly wrap?: boolean;
  readonly className?: string;
}

const GAP_MAP = {
  "1": "gap-1",
  "2": "gap-2",
  "3": "gap-3",
  "4": "gap-4",
  "6": "gap-6",
} as const;

const ALIGN_MAP = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
} as const;

const JUSTIFY_MAP = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
} as const;

export function Stack({
  children,
  direction = "col",
  gap = "4",
  align = "stretch",
  justify = "start",
  wrap = false,
  className = "",
}: StackProps) {
  return (
    <div
      className={`flex ${direction === "row" ? "flex-row" : "flex-col"} ${GAP_MAP[gap]} ${ALIGN_MAP[align]} ${JUSTIFY_MAP[justify]} ${wrap ? "flex-wrap" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
