"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { UserRole } from "@/generated/prisma/enums";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";
import { RecursiveSidebarItem } from "@/shared-ui/layout/sidebar/RecursiveSidebarItem";

export interface AppSidebarProps {
  readonly role?: UserRole;
  readonly onNavigate?: () => void;
}

export function AppSidebar({
  role = "SUPER_ADMIN",
  onNavigate,
}: AppSidebarProps) {
  const router = useRouter();
  const { logout } = useAuthApi();
  const [collapsed, setCollapsed] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const groups = useMemo(() => getSidebarMenu(role), [role]);

  const handleLogout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, logout, router]);

  return (
    <aside
      className={`flex min-h-screen shrink-0 flex-col bg-[#0F172A] text-white transition-all ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        {!collapsed ? (
          <span className="truncate text-sm font-semibold tracking-tight">
            SMPN 29 VPN
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          className="rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => (
          <div key={group.id} className="space-y-1.5">
            {!collapsed ? (
              <p className="px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.label}
              </p>
            ) : null}
            {group.items.map((item) => (
              <RecursiveSidebarItem
                key={item.id}
                item={item}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          className="w-full rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-sm font-medium text-rose-100 transition hover:bg-rose-500/30 disabled:opacity-60"
        >
          {collapsed ? "×" : isLoggingOut ? "Keluar..." : "Keluar"}
        </button>
      </div>
    </aside>
  );
}
