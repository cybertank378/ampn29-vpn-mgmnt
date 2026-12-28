"use client";

import { useCallback, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import type { VpnAccountSummaryDTO } from "@/modules/vpn-accounts/domain/types/VpnAccountTypes";
import { type ApiMeta, ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/vpn-accounts");

export interface VpnAccountCreatePayload {
  readonly username: string;
  readonly fullName: string;
  readonly plainPassword: string;
  readonly groupName: string;
  readonly isActive?: boolean;
  readonly maxSessions?: number;
  readonly examStartAt?: string | null;
  readonly examEndAt?: string | null;
}

export interface VpnAccountUpdatePayload {
  readonly version: number;
  readonly fullName?: string;
  readonly plainPassword?: string;
  readonly groupName?: string;
  readonly isActive?: boolean;
  readonly maxSessions?: number;
  readonly examStartAt?: string | null;
  readonly examEndAt?: string | null;
}

export function useVpnAccountApi() {
  const [items, setItems] = useState<readonly VpnAccountResponseDTO[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [summary, setSummary] = useState<VpnAccountSummaryDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(
    async (params?: {
      readonly page?: number;
      readonly limit?: number;
      readonly search?: string;
      readonly isActive?: string;
      readonly groupName?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const searchParams = new URLSearchParams();
        if (params?.page) searchParams.set("page", String(params.page));
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.search) searchParams.set("search", params.search);
        if (params?.isActive) searchParams.set("isActive", params.isActive);
        if (params?.groupName) searchParams.set("groupName", params.groupName);

        const qs = searchParams.toString();
        const res = await execute<readonly VpnAccountResponseDTO[]>(
          qs ? `?${qs}` : "",
          { abortKey: "vpn-accounts:list" },
        );
        setItems(res.data);
        setMeta(res.meta ?? null);
      } catch (caught) {
        setError(
          caught instanceof ClientApiError
            ? caught.message
            : "Gagal memuat daftar akun VPN siswa",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const fetchSummary = useCallback(async () => {
    try {
      const res = await execute<VpnAccountSummaryDTO>("/summary", {
        abortKey: "vpn-accounts:summary",
      });
      setSummary(res.data);
    } catch {
      // summary bersifat sekunder
    }
  }, []);

  const fetchById = useCallback(async (id: string) => {
    const res = await execute<VpnAccountResponseDTO>(`/${id}`, {
      abortKey: `vpn-accounts:detail:${id}`,
    });
    return res.data;
  }, []);

  const createAccount = useCallback(async (dto: VpnAccountCreatePayload) => {
    const res = await execute<VpnAccountResponseDTO>("", {
      method: "POST",
      body: dto,
    });
    return res.data;
  }, []);

  const updateAccount = useCallback(
    async (id: string, dto: VpnAccountUpdatePayload) => {
      const res = await execute<VpnAccountResponseDTO>(`/${id}`, {
        method: "PATCH",
        body: dto,
      });
      return res.data;
    },
    [],
  );

  const deleteAccount = useCallback(async (id: string) => {
    const res = await execute<VpnAccountResponseDTO>(`/${id}`, {
      method: "DELETE",
    });
    return res.data;
  }, []);

  const restoreAccount = useCallback(async (id: string) => {
    const res = await execute<VpnAccountResponseDTO>(`/${id}/restore`, {
      method: "PATCH",
    });
    return res.data;
  }, []);

  const unblockAccount = useCallback(async (id: string, note: string) => {
    const res = await execute<VpnAccountResponseDTO>(`/${id}/unblock`, {
      method: "POST",
      body: { note },
    });
    return res.data;
  }, []);

  const bulkUpdateSchedule = useCallback(
    async (payload: {
      readonly ids: readonly string[];
      readonly examStartAt?: string | null;
      readonly examEndAt?: string | null;
      readonly isActive?: boolean;
    }) => {
      const res = await execute<{
        readonly requestedCount: number;
        readonly updatedCount: number;
      }>("/bulk-schedule", {
        method: "PATCH",
        body: payload,
      });
      return res.data;
    },
    [],
  );

  const exportExcel = useCallback(
    async (params?: {
      readonly search?: string;
      readonly isActive?: string;
      readonly groupName?: string;
    }) => {
      const searchParams = new URLSearchParams();
      if (params?.search) searchParams.set("search", params.search);
      if (params?.isActive) searchParams.set("isActive", params.isActive);
      if (params?.groupName) searchParams.set("groupName", params.groupName);

      const qs = searchParams.toString();
      const response = await fetch(
        `/api/vpn-accounts/export${qs ? `?${qs}` : ""}`,
        { method: "GET", credentials: "same-origin" },
      );
      if (!response.ok) {
        throw new Error("Gagal mengekspor data akun VPN ke Excel");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `akun-vpn-smpn29-${new Date().toISOString().slice(0, 10)}.xlsx`;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    },
    [],
  );

  return {
    items,
    meta,
    summary,
    isLoading,
    error,
    fetchList,
    fetchSummary,
    fetchById,
    createAccount,
    updateAccount,
    deleteAccount,
    restoreAccount,
    unblockAccount,
    bulkUpdateSchedule,
    exportExcel,
  };
}
