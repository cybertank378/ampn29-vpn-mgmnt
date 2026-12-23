"use client";

import { type ReactNode, Suspense } from "react";
import type { UserRole } from "@/generated/prisma/enums";
import { AppMobileBottomNav } from "@/shared-ui/layout/AppMobileBottomNav";
import { AppSidebar } from "@/shared-ui/layout/AppSidebar";
import { AppTopbar } from "@/shared-ui/layout/AppTopbar";

export interface AppLayoutProps {
  readonly children: ReactNode;
  readonly role?: UserRole;
  readonly username?: string;
  readonly title?: string;
}

export function AppLayout({
  children,
  role = "SUPER_ADMIN",
  username = "Admin",
  title = "Manajemen VPN Siswa",
}: AppLayoutProps) {
  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      <div className="hidden shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        <Suspense fallback={<div className="h-screen w-64 bg-[#0F172A]" />}>
          <AppSidebar role={role} />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-1 flex-col pb-14 lg:pb-0">
        <AppTopbar title={title} username={username} />
        <main className="flex-1">
          <Suspense fallback={null}>{children}</Suspense>
        </main>
      </div>
      <Suspense fallback={null}>
        <AppMobileBottomNav role={role} />
      </Suspense>
    </div>
  );
}
