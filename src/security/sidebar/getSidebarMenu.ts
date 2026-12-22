import type { UserRole } from "@/generated/prisma/enums";
import { PERMISSIONS, type Permission } from "@/security/Permissions";
import { hasPermission } from "@/security/policyEngine";

export interface SidebarMenuItem {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon: string;
  readonly permission?: Permission;
  readonly children?: readonly SidebarMenuItem[];
}

export interface SidebarMenuGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly SidebarMenuItem[];
}

const ALL_SIDEBAR_GROUPS: readonly SidebarMenuGroup[] = [
  {
    id: "main",
    label: "Akses VPN Siswa",
    items: [
      {
        id: "dashboard",
        label: "Ringkasan",
        href: "/dashboard",
        icon: "LayoutDashboard",
      },
      {
        id: "vpn-accounts",
        label: "Akun VPN Siswa",
        href: "/dashboard/vpn-accounts",
        icon: "KeyRound",
        permission: PERMISSIONS.VPN_ACCOUNTS_READ,
      },
      {
        id: "vpn-groups",
        label: "Grup VPN",
        href: "/dashboard/vpn-groups",
        icon: "Users",
        permission: PERMISSIONS.VPN_GROUPS_MANAGE,
      },
    ],
  },
  {
    id: "monitoring",
    label: "Monitoring RADIUS",
    items: [
      {
        id: "active-sessions",
        label: "Sesi Aktif",
        href: "/dashboard/active-sessions",
        icon: "Activity",
        permission: PERMISSIONS.ACTIVE_SESSIONS_READ,
      },
      {
        id: "auth-logs",
        label: "Log Autentikasi",
        href: "/dashboard/auth-logs",
        icon: "ScrollText",
        permission: PERMISSIONS.AUTH_LOGS_READ,
      },
      {
        id: "audit-logs",
        label: "Audit Log",
        href: "/dashboard/audit-logs",
        icon: "History",
        permission: PERMISSIONS.AUDIT_LOGS_READ,
      },
    ],
  },
];

export function getSidebarMenu(role: UserRole): readonly SidebarMenuGroup[] {
  return ALL_SIDEBAR_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => !item.permission || hasPermission(role, item.permission),
    ),
  })).filter((group) => group.items.length > 0);
}
