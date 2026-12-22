"use client";

import { useCallback, useState } from "react";
import type {
  AuthLogResponseDTO,
  AuthLogSummaryDTO,
} from "@/modules/auth-logs/domain/dto/AuthLogDTO";
import { type ApiMeta, ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/auth-logs");

export function useAuthLogApi() {
  const [items, setItems] = useState<readonly AuthLogResponseDTO[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [summary, setSummary] = useState<AuthLogSummaryDTO | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(
    async (params?: {
      readonly page?: number;
      readonly limit?: number;
      readonly search?: string;
      readonly reply?: string;
      readonly dateFrom?: string;
      readonly dateTo?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams();
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        if (params?.search) sp.set("search", params.search);
        if (params?.reply) sp.set("reply", params.reply);
        if (params?.dateFrom) sp.set("dateFrom", params.dateFrom);
        if (params?.dateTo) sp.set("dateTo", params.dateTo);

        const qs = sp.toString();
        const res = await execute<readonly AuthLogResponseDTO[]>(
          qs ? `?${qs}` : "",
          { abortKey: "auth-logs:list" },
        );
        setItems(res.data);
        setMeta(res.meta ?? null);
      } catch (caught) {
        setError(
          caught instanceof ClientApiError
            ? caught.message
            : "Gagal memuat log autentikasi RADIUS",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const fetchSummary = useCallback(
    async (params?: {
      readonly search?: string;
      readonly dateFrom?: string;
      readonly dateTo?: string;
    }) => {
      try {
        const sp = new URLSearchParams();
        if (params?.search) sp.set("search", params.search);
        if (params?.dateFrom) sp.set("dateFrom", params.dateFrom);
        if (params?.dateTo) sp.set("dateTo", params.dateTo);
        const qs = sp.toString();
        const res = await execute<AuthLogSummaryDTO>(
          qs ? `/summary?${qs}` : "/summary",
          { abortKey: "auth-logs:summary" },
        );
        setSummary(res.data);
      } catch {
        // summary bersifat sekunder
      }
    },
    [],
  );

  return { items, meta, summary, isLoading, error, fetchList, fetchSummary };
}
