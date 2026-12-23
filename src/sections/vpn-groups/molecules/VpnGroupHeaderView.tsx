"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnGroupHeaderViewProps {
  readonly onAddClick: () => void;
}

export function VpnGroupHeaderView({ onAddClick }: VpnGroupHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Grup VPN</Heading>
        <Text variant="muted">
          Kelola grup akses RADIUS dan batas sesi simultan default (1–5).
        </Text>
      </Stack>
      <ActionButton onClick={onAddClick}>Tambah Grup</ActionButton>
    </Stack>
  );
}
