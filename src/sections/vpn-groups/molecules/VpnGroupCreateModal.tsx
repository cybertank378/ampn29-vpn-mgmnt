"use client";

import { Modal } from "@/shared-ui/components/Modal";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export interface VpnGroupCreateModalProps {
  readonly open: boolean;
  readonly name: string;
  readonly description: string;
  readonly defaultMaxSessions: string;
  readonly formError: string | null;
  readonly onNameChange: (value: string) => void;
  readonly onDescriptionChange: (value: string) => void;
  readonly onMaxSessionsChange: (value: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}

export function VpnGroupCreateModal({
  open,
  name,
  description,
  defaultMaxSessions,
  formError,
  onNameChange,
  onDescriptionChange,
  onMaxSessionsChange,
  onClose,
  onSubmit,
}: VpnGroupCreateModalProps) {
  return (
    <Modal
      open={open}
      title="Tambah Grup VPN"
      onClose={onClose}
      onSubmit={onSubmit}
      submitText="Simpan"
      cancelText="Batal"
    >
      <Stack gap="4">
        <TextField
          label="Nama Grup"
          name="name"
          placeholder="siswa_ujian"
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
        />
        <TextField
          label="Keterangan"
          name="description"
          placeholder="Akun peserta ujian CBT"
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
        />
        <TextField
          label="Batas Sesi Default (1–5)"
          name="defaultMaxSessions"
          type="number"
          min={1}
          max={5}
          value={defaultMaxSessions}
          onChange={(event) => onMaxSessionsChange(event.target.value)}
        />
        {formError ? <Text variant="error">{formError}</Text> : null}
      </Stack>
    </Modal>
  );
}
