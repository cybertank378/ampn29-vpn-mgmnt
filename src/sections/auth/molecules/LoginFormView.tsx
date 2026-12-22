"use client";

import { Lock, User } from "lucide-react";
import { type KeyboardEvent, useCallback, useState } from "react";
import { AuthErrorAlert } from "@/sections/auth/atoms/AuthErrorAlert";
import {
  type LoginFieldErrors,
  validateLoginForm,
} from "@/sections/auth/helpers/authUiHelpers";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Stack } from "@/shared-ui/components/Stack";
import TextField from "@/shared-ui/components/TextField";

export interface LoginFormViewProps {
  readonly isLoading: boolean;
  readonly serverError: string | null;
  readonly onSubmit: (username: string, password: string) => Promise<void>;
}

export function LoginFormView({
  isLoading,
  serverError,
  onSubmit,
}: LoginFormViewProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});

  const handleSubmit = useCallback(async () => {
    const validation = validateLoginForm({ username, password });
    if (!validation.success) {
      setFieldErrors(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    await onSubmit(validation.data.username, validation.data.password);
  }, [username, password, onSubmit]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter" && !isLoading) {
        event.preventDefault();
        void handleSubmit();
      }
    },
    [handleSubmit, isLoading],
  );

  return (
    <Stack gap="4">
      <TextField
        label="Username"
        name="username"
        type="text"
        size="lg"
        autoComplete="username"
        placeholder="admin_it"
        leftIcon={User}
        value={username}
        error={fieldErrors.username}
        onChange={(event) => setUsername(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isLoading}
      />

      <TextField
        label="Password"
        name="password"
        type="password"
        size="lg"
        enablePasswordToggle
        autoComplete="current-password"
        placeholder="Masukkan password"
        leftIcon={Lock}
        value={password}
        error={fieldErrors.password}
        onChange={(event) => setPassword(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isLoading}
      />

      <AuthErrorAlert message={serverError} />

      <ActionButton
        type="button"
        disabled={isLoading}
        onClick={() => void handleSubmit()}
        className="h-11 w-full rounded-xl text-sm font-semibold shadow-xs"
      >
        {isLoading ? "Memverifikasi..." : "Masuk ke Dashboard"}
      </ActionButton>
    </Stack>
  );
}
