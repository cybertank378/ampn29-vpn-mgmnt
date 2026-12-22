"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ClientApiError } from "@/shared/lib/api/api.types";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { DropdownField } from "@/shared-ui/components/DropdownField";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export interface EditVpnAccountSectionProps {
  readonly id: string;
}

const ACTIVE_OPTIONS = [
  { value: "true", label: "Aktif" },
  { value: "false", label: "Nonaktif" },
] as const;

export function EditVpnAccountSection({ id }: EditVpnAccountSectionProps) {
  const router = useRouter();
  const { fetchById, updateAccount } = useVpnAccountApi();

  const [version, setVersion] = useState<number>(1);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [groupName, setGroupName] = useState("siswa_vpn");
  const [isActive, setIsActive] = useState("true");
  const [maxSessions, setMaxSessions] = useState("1");
  const [plainPassword, setPlainPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void fetchById(id).then((data) => {
      setVersion(data.version);
      setUsername(data.username);
      setFullName(data.fullName);
      setGroupName(data.groupName);
      setIsActive(data.isActive ? "true" : "false");
      setMaxSessions(String(data.maxSessions));
    });
  }, [id, fetchById]);

  const handleSave = useCallback(async () => {
    setFormError(null);
    setIsSaving(true);
    try {
      await updateAccount(id, {
        version,
        fullName,
        groupName,
        isActive: isActive === "true",
        maxSessions: Number(maxSessions),
        ...(plainPassword.trim() ? { plainPassword } : {}),
      });
      router.push(`/dashboard/vpn-accounts/${id}`);
      router.refresh();
    } catch (caught) {
      if (caught instanceof ClientApiError && caught.statusCode === 409) {
        setFormError(
          "Konflik versi: akun ini sudah diubah oleh admin lain. Muat ulang halaman sebelum menyimpan kembali.",
        );
      } else {
        setFormError(
          caught instanceof Error
            ? caught.message
            : "Gagal menyimpan perubahan akun VPN",
        );
      }
    } finally {
      setIsSaving(false);
    }
  }, [
    id,
    version,
    fullName,
    groupName,
    isActive,
    maxSessions,
    plainPassword,
    updateAccount,
    router,
  ]);

  return (
    <PageShell>
      <Stack gap="1">
        <Heading level={1}>Ubah Akun VPN Siswa</Heading>
        <Text variant="mono" size="xs">
          {`NIS: ${username || "-"} • Versi v${version}`}
        </Text>
      </Stack>

      <SurfaceCard>
        <Stack gap="4">
          <TextField
            label="Nama Lengkap Siswa"
            name="fullName"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
          <TextField
            label="Grup VPN"
            name="groupName"
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
          />
          <DropdownField
            label="Status Akses"
            name="isActive"
            options={ACTIVE_OPTIONS}
            value={isActive}
            onChange={(event) => setIsActive(event.target.value)}
          />
          <TextField
            label="Batas Sesi (1–5)"
            name="maxSessions"
            type="number"
            min={1}
            max={5}
            value={maxSessions}
            onChange={(event) => setMaxSessions(event.target.value)}
          />
          <TextField
            label="Reset Password VPN (Kosongkan jika tidak diubah)"
            name="plainPassword"
            type="password"
            enablePasswordToggle
            placeholder="Minimal 4 karakter"
            value={plainPassword}
            onChange={(event) => setPlainPassword(event.target.value)}
          />

          {formError ? <Text variant="error">{formError}</Text> : null}

          <Stack direction="row" justify="end" gap="2">
            <ActionButton
              variant="secondary"
              onClick={() => router.push(`/dashboard/vpn-accounts/${id}`)}
            >
              Batal
            </ActionButton>
            <ActionButton disabled={isSaving} onClick={() => void handleSave()}>
              {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
            </ActionButton>
          </Stack>
        </Stack>
      </SurfaceCard>
    </PageShell>
  );
}
