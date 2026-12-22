"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { VpnAccountDetailCard } from "@/sections/vpn-accounts/molecules/VpnAccountDetailCard";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountDetailSectionProps {
  readonly id: string;
}

export function VpnAccountDetailSection({ id }: VpnAccountDetailSectionProps) {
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
      <Stack direction="row" justify="between" align="center" wrap>
        <Heading level={1}>Detail Akun VPN Siswa</Heading>
        <Stack direction="row" gap="2">
          <ActionButton
            variant="secondary"
            onClick={() => router.push("/dashboard/vpn-accounts")}
          >
            Kembali
          </ActionButton>
          {account && !account.deletedAt ? (
            <ActionButton
              onClick={() => router.push(`/dashboard/vpn-accounts/${id}/edit`)}
            >
              Ubah Akun
            </ActionButton>
          ) : null}
          {account && !account.deletedAt ? (
            <ActionButton variant="danger" onClick={() => void handleDelete()}>
              Arsipkan
            </ActionButton>
          ) : null}
          {account?.deletedAt ? (
            <ActionButton onClick={() => void handleRestore()}>
              Pulihkan Akun
            </ActionButton>
          ) : null}
        </Stack>
      </Stack>

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      {account ? <VpnAccountDetailCard account={account} /> : null}
    </PageShell>
  );
}
