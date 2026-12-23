"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountListHeaderViewProps {
  readonly isExporting: boolean;
  readonly onExportClick: () => void;
  readonly onImportClick: () => void;
  readonly onCreateClick: () => void;
}

export function VpnAccountListHeaderView({
  isExporting,
  onExportClick,
  onImportClick,
  onCreateClick,
}: VpnAccountListHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Akun VPN Siswa</Heading>
        <Text variant="muted">
          Kelola akses VPN siswa (username = NIS) yang terhubung ke FreeRADIUS.
        </Text>
      </Stack>
      <Stack direction="row" gap="3" wrap>
        <ActionButton
          variant="secondary"
          disabled={isExporting}
          onClick={onExportClick}
        >
          {isExporting ? "Mengekspor..." : "Export Excel"}
        </ActionButton>
        <ActionButton variant="secondary" onClick={onImportClick}>
          Import Excel
        </ActionButton>
        <ActionButton onClick={onCreateClick}>Tambah Akun Siswa</ActionButton>
      </Stack>
    </Stack>
  );
}
