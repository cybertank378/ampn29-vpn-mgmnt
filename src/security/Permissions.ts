export const PERMISSIONS = {
  AUDIT_LOGS_READ: "audit-logs:read",
  VPN_GROUPS_MANAGE: "vpn-groups:manage",
  VPN_ACCOUNTS_READ: "vpn-accounts:read",
  VPN_ACCOUNTS_WRITE: "vpn-accounts:write",
  VPN_ACCOUNTS_DELETE: "vpn-accounts:delete",
  VPN_ACCOUNTS_RESET_PASSWORD: "vpn-accounts:reset-password",
  ACTIVE_SESSIONS_READ: "active-sessions:read",
  ACTIVE_SESSIONS_FORCE_CLOSE: "active-sessions:force-close",
  AUTH_LOGS_READ: "auth-logs:read",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
