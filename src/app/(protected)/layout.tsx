import type { ReactNode } from "react";
import { AppLayout } from "@/shared-ui/layout/AppLayout";

export default function ProtectedLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return <AppLayout>{children}</AppLayout>;
}
