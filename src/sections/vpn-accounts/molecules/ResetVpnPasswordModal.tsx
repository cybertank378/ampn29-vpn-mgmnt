"use client";

import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { Modal } from "@/shared-ui/components/Modal";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export interface ResetVpnPasswordModalProps {
  readonly target: VpnAccountResponseDTO | null;
  readonly newPassword: string;
  readonly onPasswordChange: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}

export function ResetVpnPasswordModal({
  target,
  newPassword,
  onPasswordChange,
  onClose,
  onSubmit,
}: ResetVpnPasswordModalProps) {
  return (
    <Modal
      open={target !== null}
      title="Reset Password VPN Siswa"
      onClose={onClose}
      onSubmit={onSubmit}
      submitText="Simpan Password Baru"
      cancelText="Batal"
    >
      <Stack gap="4">
        <Text variant="muted">
          NIS: {target?.username ?? "-"} — Password baru akan di-hash ke
          NT-Password otomatis.
        </Text>
        <TextField
          label="Password Baru"
          name="newPassword"
          type="password"
          enablePasswordToggle
          placeholder="Minimal 4 karakter"
          value={newPassword}
          onChange={(event) => onPasswordChange(event.target.value)}
        />
      </Stack>
    </Modal>
  );
}
