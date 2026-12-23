"use client";

import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface AuditLogHeaderViewProps {
  readonly onRefresh: () => void;
}

export function AuditLogHeaderView({ onRefresh }: AuditLogHeaderViewProps) {
  return (
    <Stack direction="row" justify="between" align="center" wrap>
      <Stack gap="1">
        <Heading level={1}>Audit Log</Heading>
        <Text variant="muted">
          Jejak imutabel (read-only) seluruh mutasi admin pada sistem VPN.
        </Text>
      </Stack>
      <ActionButton variant="secondary" onClick={onRefresh}>
        Muat Ulang
      </ActionButton>
    </Stack>
  );
}
