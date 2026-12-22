"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import type { UserRole } from "@/generated/prisma/enums";
import { getSidebarMenu } from "@/security/sidebar/getSidebarMenu";

export interface AppMobileBottomNavProps {
  readonly role?: UserRole;
}

export function AppMobileBottomNav({
  role = "SUPER_ADMIN",
}: AppMobileBottomNavProps) {
  const pathname = usePathname();
  const items = useMemo(
    () =>
      getSidebarMenu(role)
        .flatMap((group) => group.items)
        .slice(0, 4),
    [role],
  );

  return (
    <nav className="fixed right-0 bottom-0 left-0 z-40 flex h-14 items-center justify-around border-t border-slate-200 bg-white px-2 lg:hidden">
      {items.map((item) => {
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.id}
            href={item.href}
            className={`truncate rounded-md px-2 py-1 text-xs font-medium ${
              isActive ? "text-[#0F766E]" : "text-slate-600"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
