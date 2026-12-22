"use client";

import { useCallback, useState } from "react";
import type { AuthUserPublicDTO } from "@/modules/auth/domain/dto/AuthDTO";
import { mapAuthErrorMessage } from "@/sections/auth/helpers/authUiHelpers";
import { ClientApiError } from "@/shared/lib/api/api.types";
import { createApiExecutor } from "@/shared/lib/api/createApiExecutor";

const execute = createApiExecutor("/api/auth");

export function useAuthApi() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (
      username: string,
      password: string,
    ): Promise<AuthUserPublicDTO | null> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await execute<{ readonly user: AuthUserPublicDTO }>(
          "/login",
          {
            method: "POST",
            body: { username, password },
            skipRefresh: true,
            abortKey: "auth:login",
          },
        );
        return res.data.user;
      } catch (caught) {
        if (caught instanceof ClientApiError) {
          setError(
            mapAuthErrorMessage(caught.code, caught.statusCode, caught.message),
          );
        } else {
          setError("Terjadi gangguan jaringan. Silakan coba lagi.");
        }
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  const logout = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await execute<{ readonly loggedOut: true }>("/logout", {
        method: "POST",
        skipRefresh: true,
        abortKey: "auth:logout",
      });
      return true;
    } catch (caught) {
      setError(
        caught instanceof ClientApiError
          ? mapAuthErrorMessage(caught.code, caught.statusCode, caught.message)
          : "Gagal mengakhiri sesi.",
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      await execute<{ readonly user: AuthUserPublicDTO }>("/refresh-token", {
        method: "POST",
        skipRefresh: true,
        abortKey: "auth:refresh",
      });
      return true;
    } catch {
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    login,
    logout,
    refreshToken,
    isLoading,
    error,
    setError,
  };
}
