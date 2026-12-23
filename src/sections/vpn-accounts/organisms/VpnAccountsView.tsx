"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ResetVpnPasswordModal } from "@/sections/vpn-accounts/molecules/ResetVpnPasswordModal";
import { VpnAccountListHeaderView } from "@/sections/vpn-accounts/molecules/VpnAccountListHeaderView";
import { VpnAccountTableView } from "@/sections/vpn-accounts/molecules/VpnAccountTableView";
import { DropdownField } from "@/shared-ui/components/DropdownField";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "true", label: "Aktif" },
  { value: "false", label: "Nonaktif" },
] as const;

export function VpnAccountsView() {
  const router = useRouter();
  const {
    items,
    summary,
    isLoading,
    error,
    fetchList,
    fetchSummary,
    updateAccount,
    exportExcel,
  } = useVpnAccountApi();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [resetTarget, setResetTarget] = useState<VpnAccountResponseDTO | null>(
    null,
  );
  const [newPassword, setNewPassword] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  const reloadAll = useCallback(async () => {
    await Promise.all([
      fetchList({
        search: search.trim() || undefined,
        isActive: statusFilter || undefined,
      }),
      fetchSummary(),
    ]);
  }, [fetchList, fetchSummary, search, statusFilter]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const handleExportExcel = useCallback(async () => {
    setActionError(null);
    setIsExporting(true);
    try {
      await exportExcel({
        search: search.trim() || undefined,
        isActive: statusFilter || undefined,
      });
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : "Gagal mengekspor data akun VPN ke Excel",
      );
    } finally {
      setIsExporting(false);
    }
  }, [exportExcel, search, statusFilter]);

  const handleToggleActive = useCallback(
    async (row: VpnAccountResponseDTO) => {
      setActionError(null);
      try {
        await updateAccount(row.id, {
          version: row.version,
          isActive: !row.isActive,
        });
        await reloadAll();
      } catch (caught) {
        setActionError(
          caught instanceof Error
            ? caught.message
            : "Gagal mengubah status akun VPN",
        );
      }
    },
    [updateAccount, reloadAll],
  );

  const handleConfirmResetPassword = useCallback(async () => {
    if (!resetTarget) return;
    setActionError(null);
    try {
      await updateAccount(resetTarget.id, {
        version: resetTarget.version,
        plainPassword: newPassword,
      });
      setResetTarget(null);
      setNewPassword("");
      await reloadAll();
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : "Gagal mereset password VPN siswa",
      );
    }
  }, [resetTarget, newPassword, updateAccount, reloadAll]);

  return (
    <PageShell>
      <VpnAccountListHeaderView
        isExporting={isExporting}
        onExportClick={() => void handleExportExcel()}
        onImportClick={() => router.push("/dashboard/vpn-accounts/import")}
        onCreateClick={() => router.push("/dashboard/vpn-accounts/create")}
      />

      {summary ? (
        <SurfaceCard>
          <Stack direction="row" justify="between" wrap gap="4">
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Total Akun
              </Text>
              <Text variant="mono" size="base">
                {String(summary.total)}
              </Text>
            </Stack>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Aktif
              </Text>
              <Text variant="mono" size="base">
                {String(summary.active)}
              </Text>
            </Stack>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Nonaktif
              </Text>
              <Text variant="mono" size="base">
                {String(summary.inactive)}
              </Text>
            </Stack>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Terjadwal
              </Text>
              <Text variant="mono" size="base">
                {String(summary.scheduled)}
              </Text>
            </Stack>
          </Stack>
        </SurfaceCard>
      ) : null}

      <SurfaceCard>
        <Stack direction="row" gap="4" wrap align="end">
          <TextField
            label="Cari NIS / Nama Siswa"
            name="search"
            placeholder="Contoh: 2026001"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <DropdownField
            label="Status"
            name="isActive"
            options={STATUS_OPTIONS}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          />
        </Stack>
      </SurfaceCard>

      {error || actionError ? (
        <SurfaceCard>
          <Text variant="error">{actionError ?? error}</Text>
        </SurfaceCard>
      ) : null}

      <VpnAccountTableView
        rows={items}
        isLoading={isLoading}
        onViewDetail={(id) => router.push(`/dashboard/vpn-accounts/${id}`)}
        onToggleActive={(row) => void handleToggleActive(row)}
        onQuickResetPassword={(row) => {
          setNewPassword("");
          setActionError(null);
          setResetTarget(row);
        }}
      />

      <ResetVpnPasswordModal
        target={resetTarget}
        newPassword={newPassword}
        onPasswordChange={setNewPassword}
        onClose={() => setResetTarget(null)}
        onSubmit={() => void handleConfirmResetPassword()}
      />
    </PageShell>
  );
}
