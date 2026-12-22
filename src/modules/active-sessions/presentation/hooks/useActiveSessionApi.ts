"use client";

import { useCallback, useState } from "react";
import type {
  ActiveSessionResponseDTO,
  ActiveSessionSummaryDTO,
} from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import { type ApiMeta, ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/active-sessions");

export function useActiveSessionApi() {
  const [items, setItems] = useState<readonly ActiveSessionResponseDTO[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [summary, setSummary] = useState<ActiveSessionSummaryDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(
    async (params?: {
      readonly page?: number;
      readonly limit?: number;
      readonly search?: string;
      readonly clientIp?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const searchParams = new URLSearchParams();
        searchParams.set("activeOnly", "true");
        if (params?.page) searchParams.set("page", String(params.page));
        if (params?.limit) searchParams.set("limit", String(params.limit));
        if (params?.search) searchParams.set("search", params.search);
        if (params?.clientIp) searchParams.set("clientIp", params.clientIp);

        const res = await execute<readonly ActiveSessionResponseDTO[]>(
          `?${searchParams.toString()}`,
          { abortKey: "active-sessions:list" },
        );
        setItems(res.data);
        setMeta(res.meta ?? null);
      } catch (caught) {
        setError(
          caught instanceof ClientApiError
            ? caught.message
            : "Gagal memuat daftar sesi aktif",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const fetchSummary = useCallback(async () => {
    try {
      const res = await execute<ActiveSessionSummaryDTO>("/summary", {
        abortKey: "active-sessions:summary",
      });
      setSummary(res.data);
    } catch {
      // summary bersifat sekunder
    }
  }, []);

  const forceCloseSession = useCallback(async (id: string, reason?: string) => {
    const res = await execute<ActiveSessionResponseDTO>(`/${id}`, {
      method: "PATCH",
      body: reason ? { reason } : {},
    });
    return res.data;
  }, []);

  return {
    items,
    meta,
    summary,
    isLoading,
    error,
    fetchList,
    fetchSummary,
    forceCloseSession,
  };
}
