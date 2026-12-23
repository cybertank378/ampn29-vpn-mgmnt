"use client";

import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountFormHeaderViewProps {
  readonly title: string;
  readonly subtitle: string;
  readonly monoSubtitle?: boolean;
}

export function VpnAccountFormHeaderView({
  title,
  subtitle,
  monoSubtitle = false,
}: VpnAccountFormHeaderViewProps) {
  return (
    <Stack gap="1">
      <Heading level={1}>{title}</Heading>
      <Text
        variant={monoSubtitle ? "mono" : "muted"}
        size={monoSubtitle ? "xs" : undefined}
      >
        {subtitle}
      </Text>
    </Stack>
  );
}
