import type { ReactNode } from "react";

export interface HeadingProps {
  readonly children: ReactNode;
  readonly level?: 1 | 2 | 3 | 4;
  readonly className?: string;
}

export function Heading({ children, level = 1, className = "" }: HeadingProps) {
  const baseClass = "font-semibold tracking-tight text-slate-900";
  if (level === 2) {
    return (
      <h2 className={`text-xl leading-7 ${baseClass} ${className}`}>
        {children}
      </h2>
    );
  }
  if (level === 3) {
    return (
      <h3 className={`text-lg leading-6 ${baseClass} ${className}`}>
        {children}
      </h3>
    );
  }
  if (level === 4) {
    return (
      <h4 className={`text-base leading-6 ${baseClass} ${className}`}>
        {children}
      </h4>
    );
  }
  return (
    <h1 className={`text-2xl leading-8 ${baseClass} ${className}`}>
      {children}
    </h1>
  );
}
