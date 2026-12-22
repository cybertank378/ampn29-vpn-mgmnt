import { Heading } from "@/shared-ui/components/Heading";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export function AuthBrandHeader() {
  return (
    <Stack gap="1">
      <Heading level={2} className="text-2xl font-semibold text-slate-900">
        Masuk ke Panel Admin
      </Heading>
      <Text variant="muted">
        Masukkan username dan password administrator untuk melanjutkan.
      </Text>
    </Stack>
  );
}
