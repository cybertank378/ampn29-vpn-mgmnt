import type { ReactNode } from "react";

export interface SurfaceCardProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function SurfaceCard({ children, className = "" }: SurfaceCardProps) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-xs ${className}`}
    >
      {children}
    </section>
  );
}
