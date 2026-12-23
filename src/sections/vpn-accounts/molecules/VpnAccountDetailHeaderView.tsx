"use client";

import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";

export interface VpnAccountDetailHeaderViewProps {
  readonly account: VpnAccountResponseDTO | null;
  readonly onBack: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onRestore: () => void;
}

export function VpnAccountDetailHeaderView({
  account,
  onBack,
  onEdit,
  onDelete,
  onRestore,
}: VpnAccountDetailHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Heading level={1}>Detail Akun VPN Siswa</Heading>
      <Stack direction="row" gap="2">
        <ActionButton variant="secondary" onClick={onBack}>
          Kembali
        </ActionButton>
        {account && !account.deletedAt ? (
          <ActionButton onClick={onEdit}>Ubah Akun</ActionButton>
        ) : null}
        {account && !account.deletedAt ? (
          <ActionButton variant="danger" onClick={onDelete}>
            Arsipkan
          </ActionButton>
        ) : null}
        {account?.deletedAt ? (
          <ActionButton onClick={onRestore}>Pulihkan Akun</ActionButton>
        ) : null}
      </Stack>
    </Stack>
  );
}
