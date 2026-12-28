"use client";

import { Modal } from "@/shared-ui/components/Modal";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export interface UnblockVpnAccountTarget {
  readonly id: string;
  readonly username: string;
  readonly blockReason: string | null;
  readonly violationCount: number;
}

export interface UnblockVpnAccountModalProps {
  readonly target: UnblockVpnAccountTarget | null;
  readonly note: string;
  readonly formError?: string | null;
  readonly onNoteChange: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}

export function UnblockVpnAccountModal({
  target,
  note,
  formError,
  onNoteChange,
  onClose,
  onSubmit,
}: UnblockVpnAccountModalProps) {
  return (
    <Modal
      open={target !== null}
      title={`Buka Blokir Akun (${target?.username ?? "-"})`}
      onClose={onClose}
      onSubmit={onSubmit}
      submitText="Ya, Buka Blokir"
      cancelText="Batal"
      submitColor="primary"
    >
      <Stack gap="4">
        <Text variant="muted" size="sm">
          {`Jumlah pelanggaran: ${target?.violationCount ?? 0}x disconnect > 5 menit.`}
        </Text>
        {target?.blockReason ? (
          <Text size="xs" variant="error">
            {target.blockReason}
          </Text>
        ) : null}
        <TextField
          label="Catatan Verifikasi Jaringan HP"
          name="note"
          placeholder="Contoh: Sudah dicek pengawas, sinyal seluler siswa sempat hilang di kelas."
          value={note}
          onChange={(event) => onNoteChange(event.target.value)}
        />
        {formError ? (
          <Text variant="error" size="xs">
            {formError}
          </Text>
        ) : null}
      </Stack>
    </Modal>
  );
}
