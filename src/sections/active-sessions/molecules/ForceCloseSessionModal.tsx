"use client";

import type { ActiveSessionResponseDTO } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import { Modal } from "@/shared-ui/components/Modal";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export interface ForceCloseSessionModalProps {
  readonly session: ActiveSessionResponseDTO | null;
  readonly reason: string;
  readonly onReasonChange: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}

export function ForceCloseSessionModal({
  session,
  reason,
  onReasonChange,
  onClose,
  onSubmit,
}: ForceCloseSessionModalProps) {
  return (
    <Modal
      open={session !== null}
      title="Konfirmasi Tutup Paksa Sesi"
      onClose={onClose}
      onSubmit={onSubmit}
      submitText="Ya, Tutup Paksa"
      cancelText="Batal"
      submitColor="error"
    >
      <Stack gap="4">
        <Text variant="muted">
          {`Sesi NIS ${session?.username ?? "-"} (IP ${session?.clientIp ?? "-"}) akan ditandai berhenti dengan alasan Admin-Reset.`}
        </Text>
        <TextField
          label="Alasan (Opsional)"
          name="reason"
          placeholder="Perangkat siswa restart / sesi macet"
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
        />
      </Stack>
    </Modal>
  );
}
