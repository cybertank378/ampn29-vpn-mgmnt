"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { AuthBrandHeader } from "@/sections/auth/atoms/AuthBrandHeader";
import { sanitizeNextPath } from "@/sections/auth/helpers/authUiHelpers";
import { LoginFormView } from "@/sections/auth/molecules/LoginFormView";
import { SplitAuthLayout } from "@/shared-ui/components/SplitAuthLayout";
import { Stack } from "@/shared-ui/components/Stack";

export function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const { login, isLoading, error } = useAuthApi();

  const handleSubmit = useCallback(
    async (username: string, password: string) => {
      const user = await login(username, password);
      if (!user) {
        return;
      }
      router.replace(nextPath);
      router.refresh();
    },
    [login, nextPath, router],
  );

  return (
    <SplitAuthLayout>
      <Stack gap="6">
        <AuthBrandHeader />
        <LoginFormView
          isLoading={isLoading}
          serverError={error}
          onSubmit={handleSubmit}
        />
      </Stack>
    </SplitAuthLayout>
  );
}
