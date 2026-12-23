"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { VpnAccountDetailCard } from "@/sections/vpn-accounts/molecules/VpnAccountDetailCard";
import { VpnAccountDetailHeaderView } from "@/sections/vpn-accounts/molecules/VpnAccountDetailHeaderView";
import { PageShell } from "@/shared-ui/components/PageShell";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountDetailViewProps {
  readonly id: string;
}

export function VpnAccountDetailView({ id }: VpnAccountDetailViewProps) {
  const router = useRouter();
  const { fetchById, deleteAccount, restoreAccount } = useVpnAccountApi();
  const [account, setAccount] = useState<VpnAccountResponseDTO | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchById(id);
      setAccount(data);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Gagal memuat detail akun VPN",
      );
    }
  }, [id, fetchById]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = useCallback(async () => {
    await deleteAccount(id);
    await load();
  }, [deleteAccount, id, load]);

  const handleRestore = useCallback(async () => {
    await restoreAccount(id);
    await load();
  }, [restoreAccount, id, load]);

  return (
    <PageShell>
      <VpnAccountDetailHeaderView
        account={account}
        onBack={() => router.push("/dashboard/vpn-accounts")}
        onEdit={() => router.push(`/dashboard/vpn-accounts/${id}/edit`)}
        onDelete={() => void handleDelete()}
        onRestore={() => void handleRestore()}
      />

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      {account ? <VpnAccountDetailCard account={account} /> : null}
    </PageShell>
  );
}
