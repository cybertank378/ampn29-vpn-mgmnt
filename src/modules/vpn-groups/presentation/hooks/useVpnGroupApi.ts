"use client";

import { useCallback, useState } from "react";
import type {
  CreateVpnGroupDTO,
  UpdateVpnGroupDTO,
  VpnGroupResponseDTO,
} from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";
import { ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/vpn-groups");

export function useVpnGroupApi() {
  const [items, setItems] = useState<readonly VpnGroupResponseDTO[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await execute<readonly VpnGroupResponseDTO[]>("", {
        abortKey: "vpn-groups:list",
      });
      setItems(res.data);
    } catch (caught) {
      setError(
        caught instanceof ClientApiError
          ? caught.message
          : "Gagal memuat grup VPN",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createItem = useCallback(async (dto: CreateVpnGroupDTO) => {
    const res = await execute<VpnGroupResponseDTO>("", {
      method: "POST",
      body: dto,
    });
    return res.data;
  }, []);

  const updateItem = useCallback(async (id: number, dto: UpdateVpnGroupDTO) => {
    const res = await execute<VpnGroupResponseDTO>(`/${id}`, {
      method: "PATCH",
      body: dto,
    });
    return res.data;
  }, []);

  const deleteItem = useCallback(async (id: number) => {
    await execute<{ readonly deleted: true }>(`/${id}`, { method: "DELETE" });
  }, []);

  return {
    items,
    isLoading,
    error,
    fetchList,
    createItem,
    updateItem,
    deleteItem,
  };
}
