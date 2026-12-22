"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useAuthApi } from "@/modules/auth/presentation/hooks/useAuthApi";
import { sanitizeNextPath } from "@/sections/auth/helpers/authUiHelpers";
import { LoginView } from "@/sections/auth/organisms/LoginView";

export function LoginSection() {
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
    <LoginView
      isLoading={isLoading}
      serverError={error}
      onSubmit={handleSubmit}
    />
  );
}
