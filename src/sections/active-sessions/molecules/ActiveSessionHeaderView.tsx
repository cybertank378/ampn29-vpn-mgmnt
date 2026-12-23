"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface ActiveSessionHeaderViewProps {
  readonly onRefresh: () => void;
}

export function ActiveSessionHeaderView({
  onRefresh,
}: ActiveSessionHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Sesi VPN Aktif</Heading>
        <Text variant="muted">
          Pantau koneksi aktif siswa dari radacct dan tutup sesi macet bila
          diperlukan.
        </Text>
      </Stack>
      <ActionButton variant="secondary" onClick={onRefresh}>
        Muat Ulang
      </ActionButton>
    </Stack>
  );
}
