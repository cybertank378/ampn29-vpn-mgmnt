"use client";

import { AuthBrandHeader } from "@/sections/auth/atoms/AuthBrandHeader";
import { LoginFormView } from "@/sections/auth/molecules/LoginFormView";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";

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
    <PageShell className="flex items-center justify-center py-12">
      <Stack align="center" justify="center" className="w-full">
        <SurfaceCard className="w-full max-w-md p-8">
          <Stack gap="6">
            <AuthBrandHeader />
            <LoginFormView
              isLoading={isLoading}
              serverError={serverError}
              onSubmit={onSubmit}
            />
          </Stack>
        </SurfaceCard>
      </Stack>
    </PageShell>
  );
}
