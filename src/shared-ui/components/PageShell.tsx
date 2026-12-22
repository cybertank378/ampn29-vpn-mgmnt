import type { ReactNode } from "react";

export interface PageShellProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function PageShell({ children, className = "" }: PageShellProps) {
  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] px-4 py-6 text-slate-900 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="mx-auto w-full max-w-7xl space-y-6">{children}</div>
    </div>
  );
}
