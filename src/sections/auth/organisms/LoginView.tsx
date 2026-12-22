"use client";

import { AuthBrandHeader } from "@/sections/auth/atoms/AuthBrandHeader";
import { LoginFormView } from "@/sections/auth/molecules/LoginFormView";
import { SplitAuthLayout } from "@/shared-ui/components/SplitAuthLayout";
import { Stack } from "@/shared-ui/components/Stack";

export interface LoginViewProps {
  readonly isLoading: boolean;
  readonly serverError: string | null;
  readonly onSubmit: (username: string, password: string) => Promise<void>;
}

export function LoginView({
  isLoading,
  serverError,
  onSubmit,
}: LoginViewProps) {
  return (
    <SplitAuthLayout>
      <Stack gap="6">
        <AuthBrandHeader />
        <LoginFormView
          isLoading={isLoading}
          serverError={serverError}
          onSubmit={onSubmit}
        />
      </Stack>
    </SplitAuthLayout>
  );
}
