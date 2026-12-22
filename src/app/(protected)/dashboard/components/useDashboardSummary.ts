"use client";

import { useCallback, useState } from "react";
import type { DashboardSummaryData } from "@/app/(protected)/dashboard/components/dashboardHelpers";
import type { ActiveSessionSummaryDTO } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import type { VpnAccountSummaryDTO } from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";
import { ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const executeAccounts = createApiExecutor("/api/vpn-accounts");
const executeSessions = createApiExecutor("/api/active-sessions");

export function useDashboardSummary() {
  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [accountsRes, sessionsRes] = await Promise.all([
        executeAccounts<VpnAccountSummaryDTO>("/summary", {
          abortKey: "dashboard:accounts-summary",
        }),
        executeSessions<ActiveSessionSummaryDTO>("/summary", {
          abortKey: "dashboard:sessions-summary",
        }),
      ]);
      setSummary({
        accounts: accountsRes.data,
        sessions: sessionsRes.data,
      });
    } catch (caught) {
      setError(
        caught instanceof ClientApiError
          ? caught.message
          : "Gagal memuat ringkasan dashboard",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { summary, isLoading, error, fetchSummary };
}
