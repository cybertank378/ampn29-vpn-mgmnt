import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountDetailFieldProps {
  readonly label: string;
  readonly value: string;
  readonly mono?: boolean;
}

export function VpnAccountDetailField({
  label,
  value,
  mono = false,
}: VpnAccountDetailFieldProps) {
  return (
    <Stack gap="1">
      <Text variant="muted" size="xs">
        {label}
      </Text>
      <Text variant={mono ? "mono" : "body"}>{value}</Text>
    </Stack>
  );
}
