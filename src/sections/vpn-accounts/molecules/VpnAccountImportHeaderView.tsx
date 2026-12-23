"use client";

import { Button } from "@/shared-ui/components/Button";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountImportHeaderViewProps {
  readonly onBack: () => void;
}

export function VpnAccountImportHeaderView({
  onBack,
}: VpnAccountImportHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Import Akun VPN (Excel)</Heading>
        <Text variant="muted">
          Unggah file .xlsx dengan validasi dua tahap (Preview lalu Eksekusi)
          sebelum data disimpan ke PostgreSQL.
        </Text>
      </Stack>
      <Button type="button" variant="outline" onClick={onBack}>
        Kembali ke Daftar
      </Button>
    </Stack>
  );
}
