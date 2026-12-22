"use client";

import { useCallback, useState } from "react";
import type { AuditLogResponseDTO } from "@/modules/audit-logs/domain/dto/AuditLogDTO";
import { type ApiMeta, ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/audit-logs");

export function useAuditLogApi() {
  const [items, setItems] = useState<readonly AuditLogResponseDTO[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(
    async (params?: {
      readonly page?: number;
      readonly limit?: number;
      readonly action?: string;
      readonly resource?: string;
      readonly actorUsername?: string;
      readonly dateFrom?: string;
      readonly dateTo?: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams();
        if (params?.page) sp.set("page", String(params.page));
        if (params?.limit) sp.set("limit", String(params.limit));
        if (params?.action) sp.set("action", params.action);
        if (params?.resource) sp.set("resource", params.resource);
        if (params?.actorUsername)
          sp.set("actorUsername", params.actorUsername);
        if (params?.dateFrom) sp.set("dateFrom", params.dateFrom);
        if (params?.dateTo) sp.set("dateTo", params.dateTo);

        const qs = sp.toString();
        const res = await execute<readonly AuditLogResponseDTO[]>(
          qs ? `?${qs}` : "",
          { abortKey: "audit-logs:list" },
        );
        setItems(res.data);
        setMeta(res.meta ?? null);
      } catch (caught) {
        setError(
          caught instanceof ClientApiError
            ? caught.message
            : "Gagal memuat audit log",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  return { items, meta, isLoading, error, fetchList };
}
