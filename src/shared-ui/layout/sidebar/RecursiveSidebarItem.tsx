"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SidebarMenuItem } from "@/security/sidebar/getSidebarMenu";

export interface RecursiveSidebarItemProps {
  readonly item: SidebarMenuItem;
  readonly collapsed?: boolean;
  readonly onNavigate?: () => void;
}

export function RecursiveSidebarItem({
  item,
  collapsed = false,
  onNavigate,
}: RecursiveSidebarItemProps) {
  const pathname = usePathname();
  const isActive =
    item.href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
        isActive
          ? "bg-[#0F766E] text-white"
          : "text-slate-300 hover:bg-slate-800 hover:text-white"
      } ${collapsed ? "justify-center" : ""}`}
    >
      <span className="truncate">
        {collapsed ? item.label.slice(0, 2) : item.label}
      </span>
    </Link>
  );
}
