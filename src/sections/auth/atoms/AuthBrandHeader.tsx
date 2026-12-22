import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { Text } from "@/shared-ui/components/Text";

export function AuthBrandHeader() {
  return (
    <Stack gap="2" align="center" className="text-center">
      <StatusBadge label="Panel Admin" tone="emerald" />
      <Heading level={1}>SMPN 29 VPN Management</Heading>
      <Text variant="muted">
        Masuk sebagai admin pengelola untuk mengatur akses VPN siswa.
      </Text>
    </Stack>
  );
}
