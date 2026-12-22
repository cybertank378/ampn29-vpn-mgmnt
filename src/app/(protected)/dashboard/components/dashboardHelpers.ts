import type { ActiveSessionSummaryDTO } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type { VpnAccountSummaryDTO } from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";
import type { StatusTone } from "@/shared-ui/components/StatusBadge";

export interface DashboardSummaryData {
  readonly accounts: VpnAccountSummaryDTO;
  readonly sessions: ActiveSessionSummaryDTO;
}

export function getPoolUtilizationTone(utilizationPercent: number): StatusTone {
  if (utilizationPercent >= 85) {
    return "rose";
  }
  if (utilizationPercent >= 65) {
    return "amber";
  }
  return "emerald";
}

export function getActiveAccountRatioPercent(
  accounts: VpnAccountSummaryDTO,
): number {
  if (accounts.total <= 0) {
    return 0;
  }
  return Number(((accounts.active / accounts.total) * 100).toFixed(1));
}
