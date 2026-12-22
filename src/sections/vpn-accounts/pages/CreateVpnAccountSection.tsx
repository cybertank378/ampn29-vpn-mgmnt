"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export function CreateVpnAccountSection() {
  const router = useRouter();
  const { createAccount } = useVpnAccountApi();

  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [plainPassword, setPlainPassword] = useState("");
  const [groupName, setGroupName] = useState("siswa_vpn");
  const [maxSessions, setMaxSessions] = useState("1");
  const [examStartAt, setExamStartAt] = useState("");
  const [examEndAt, setExamEndAt] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = useCallback(async () => {
    setFormError(null);
    setIsSaving(true);
    try {
      await createAccount({
        username,
        fullName,
        plainPassword,
        groupName,
        maxSessions: Number(maxSessions),
        examStartAt: examStartAt ? new Date(examStartAt).toISOString() : null,
        examEndAt: examEndAt ? new Date(examEndAt).toISOString() : null,
      });
      router.push("/dashboard/vpn-accounts");
      router.refresh();
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Gagal menambah akun VPN",
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    username,
    fullName,
    plainPassword,
    groupName,
    maxSessions,
    examStartAt,
    examEndAt,
    createAccount,
    router,
  ]);

  return (
    <PageShell>
      <Stack gap="1">
        <Heading level={1}>Tambah Akun VPN Siswa</Heading>
        <Text variant="muted">
          Username siswa wajib menggunakan NIS (4–20 digit angka).
        </Text>
      </Stack>

      <SurfaceCard>
        <Stack gap="4">
          <TextField
            label="NIS (Username VPN)"
            name="username"
            placeholder="20260001"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
          <TextField
            label="Nama Lengkap Siswa"
            name="fullName"
            placeholder="Budi Santoso"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
          <TextField
            label="Password VPN"
            name="plainPassword"
            type="password"
            enablePasswordToggle
            placeholder="Minimal 4 karakter"
            value={plainPassword}
            onChange={(event) => setPlainPassword(event.target.value)}
          />
          <TextField
            label="Grup VPN"
            name="groupName"
            value={groupName}
            onChange={(event) => setGroupName(event.target.value)}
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
            label="Mulai Akses (Opsional, WIB)"
            name="examStartAt"
            type="datetime-local"
            value={examStartAt}
            onChange={(event) => setExamStartAt(event.target.value)}
          />
          <TextField
            label="Selesai Akses (Opsional, WIB)"
            name="examEndAt"
            type="datetime-local"
            value={examEndAt}
            onChange={(event) => setExamEndAt(event.target.value)}
          />

          {formError ? <Text variant="error">{formError}</Text> : null}

          <Stack direction="row" justify="end" gap="2">
            <ActionButton
              variant="secondary"
              onClick={() => router.push("/dashboard/vpn-accounts")}
            >
              Batal
            </ActionButton>
            <ActionButton
              disabled={isSaving}
              onClick={() => void handleSubmit()}
            >
              {isSaving ? "Menyimpan..." : "Simpan Akun"}
            </ActionButton>
          </Stack>
        </Stack>
      </SurfaceCard>
    </PageShell>
  );
}
