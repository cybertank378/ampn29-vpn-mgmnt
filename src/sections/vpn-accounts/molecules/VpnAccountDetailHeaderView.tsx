"use client";

import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";

export interface VpnAccountDetailHeaderViewProps {
  readonly account: VpnAccountResponseDTO | null;
  readonly isExpired: boolean;
  readonly onBack: () => void;
  readonly onExtendSession: () => void;
  readonly onRequestUnblock?: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onRestore: () => void;
}

export function VpnAccountDetailHeaderView({
  account,
  isExpired,
  onBack,
  onExtendSession,
  onRequestUnblock,
  onEdit,
  onDelete,
  onRestore,
}: VpnAccountDetailHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Heading level={1}>Detail Akun VPN Siswa</Heading>
      <Stack direction="row" gap="2" wrap>
        <ActionButton variant="secondary" onClick={onBack}>
          Kembali
        </ActionButton>
        {account &&
        !account.deletedAt &&
        account.isAutoBlocked &&
        onRequestUnblock ? (
          <ActionButton variant="primary" onClick={onRequestUnblock}>
            Buka Blokir
          </ActionButton>
        ) : null}
        {account && !account.deletedAt ? (
          <ActionButton
            variant={isExpired ? "primary" : "secondary"}
            onClick={onExtendSession}
          >
            {isExpired ? "Perpanjang Sesi (Kadaluarsa)" : "Perbarui Sesi"}
          </ActionButton>
        ) : null}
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
