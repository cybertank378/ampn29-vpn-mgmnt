"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface AuthLogHeaderViewProps {
  readonly onRefresh: () => void;
}

export function AuthLogHeaderView({ onRefresh }: AuthLogHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Log Autentikasi RADIUS</Heading>
        <Text variant="muted">
          Riwayat read-only upaya login VPN siswa dari radpostauth.
        </Text>
      </Stack>
      <ActionButton variant="secondary" onClick={onRefresh}>
        Muat Ulang
      </ActionButton>
    </Stack>
  );
}
