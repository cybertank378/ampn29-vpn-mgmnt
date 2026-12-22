"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";

export interface AppTopbarProps {
  readonly title?: string;
  readonly username?: string;
  readonly onOpenMobileMenu?: () => void;
}

export function AppTopbar({
  title = "Manajemen VPN Siswa",
  username = "Admin",
  onOpenMobileMenu,
}: AppTopbarProps) {
  const router = useRouter();
  const { logout } = useAuthApi();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3">
        {onOpenMobileMenu ? (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Buka menu navigasi"
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
          >
            Menu
          </button>
        ) : null}
        <h2 className="truncate text-base font-semibold text-slate-900">
          {title}
        </h2>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-mono text-xs text-slate-600">{username}</span>
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {isLoggingOut ? "Keluar..." : "Keluar"}
        </button>
      </div>
    </header>
  );
}
