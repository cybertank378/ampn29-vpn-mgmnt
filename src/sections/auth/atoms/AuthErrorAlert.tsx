import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface AuthErrorAlertProps {
  readonly message: string | null;
}

export function AuthErrorAlert({ message }: AuthErrorAlertProps) {
  return (
    <Stack
      justify="center"
      className={
        message
          ? "min-h-[44px] rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2"
          : "min-h-[44px]"
      }
    >
      {message ? (
        <Text variant="error" size="xs" className="leading-snug">
          {message}
        </Text>
      ) : null}
    </Stack>
  );
}
