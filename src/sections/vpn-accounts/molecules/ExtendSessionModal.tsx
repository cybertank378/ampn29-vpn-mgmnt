"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Modal } from "@/shared-ui/components/Modal";
import { Stack } from "@/shared-ui/components/Stack";
import Switch from "@/shared-ui/components/Switch";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

function toLocalDateTimeInput(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface ExtendSessionModalProps {
  readonly open: boolean;
  readonly title: string;
  readonly description: string;
  readonly examStartAt: string;
  readonly examEndAt: string;
  readonly activateAccount: boolean;
  readonly formError: string | null;
  readonly onStartAtChange: (value: string) => void;
  readonly onEndAtChange: (value: string) => void;
  readonly onActivateChange: (checked: boolean) => void;
  readonly onClose: () => void;
  readonly onSubmit: () => void;
}

export function ExtendSessionModal({
  open,
  title,
  description,
  examStartAt,
  examEndAt,
  activateAccount,
  formError,
  onStartAtChange,
  onEndAtChange,
  onActivateChange,
  onClose,
  onSubmit,
}: ExtendSessionModalProps) {
  const applyPresetDays = (days: number) => {
    const now = new Date();
    const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    onStartAtChange(toLocalDateTimeInput(now));
    onEndAtChange(toLocalDateTimeInput(end));
  };

  const applyUnlimited = () => {
    onStartAtChange("");
    onEndAtChange("");
  };

  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      onSubmit={onSubmit}
      submitText="Simpan Jadwal Sesi"
      cancelText="Batal"
    >
      <Stack gap="4">
        <Text variant="muted">{description}</Text>

        <Stack direction="row" gap="2" wrap>
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={() => applyPresetDays(1)}
          >
            +1 Hari
          </ActionButton>
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={() => applyPresetDays(7)}
          >
            +7 Hari
          </ActionButton>
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={() => applyPresetDays(30)}
          >
            +30 Hari
          </ActionButton>
          <ActionButton variant="secondary" size="sm" onClick={applyUnlimited}>
            Tanpa Batas (Tidak Kadaluarsa)
          </ActionButton>
        </Stack>

        <TextField
          label="Mulai Akses (WIB — Kosongkan untuk langsung aktif)"
          name="examStartAt"
          type="datetime-local"
          value={examStartAt}
          onChange={(event) => onStartAtChange(event.target.value)}
        />
        <TextField
          label="Selesai Akses (WIB — Kosongkan agar tidak kadaluarsa)"
          name="examEndAt"
          type="datetime-local"
          value={examEndAt}
          onChange={(event) => onEndAtChange(event.target.value)}
        />

        <Switch
          name="activateAccount"
          checked={activateAccount}
          onChange={onActivateChange}
          label="Aktifkan kembali akun VPN siswa"
        />

        {formError ? <Text variant="error">{formError}</Text> : null}
      </Stack>
    </Modal>
  );
}
