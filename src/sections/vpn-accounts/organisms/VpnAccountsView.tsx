"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ExtendSessionModal } from "@/sections/vpn-accounts/molecules/ExtendSessionModal";
import { ResetVpnPasswordModal } from "@/sections/vpn-accounts/molecules/ResetVpnPasswordModal";
import {
  UnblockVpnAccountModal,
  type UnblockVpnAccountTarget,
} from "@/sections/vpn-accounts/molecules/UnblockVpnAccountModal";
import { VpnAccountListHeaderView } from "@/sections/vpn-accounts/molecules/VpnAccountListHeaderView";
import { VpnAccountTableView } from "@/sections/vpn-accounts/molecules/VpnAccountTableView";
import { ActionButton } from "@/shared-ui/components/ActionButton";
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
    unblockAccount,
    bulkUpdateSchedule,
    exportExcel,
  } = useVpnAccountApi();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStartAt, setBulkStartAt] = useState("");
  const [bulkEndAt, setBulkEndAt] = useState("");
  const [bulkActivate, setBulkActivate] = useState(true);
  const [bulkError, setBulkError] = useState<string | null>(null);
  const [resetTarget, setResetTarget] = useState<VpnAccountResponseDTO | null>(
    null,
  );
  const [newPassword, setNewPassword] = useState("");
  const [unblockTarget, setUnblockTarget] =
    useState<UnblockVpnAccountTarget | null>(null);
  const [unblockNote, setUnblockNote] = useState("");
  const [unblockError, setUnblockError] = useState<string | null>(null);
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

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    const selectableIds = items
      .filter((row) => !row.deletedAt)
      .map((row) => row.id);
    setSelectedIds((prev) =>
      selectableIds.length > 0 && selectableIds.every((id) => prev.includes(id))
        ? []
        : selectableIds,
    );
  }, [items]);

  const handleSubmitBulkSchedule = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setBulkError(null);
    try {
      await bulkUpdateSchedule({
        ids: selectedIds,
        examStartAt: bulkStartAt ? new Date(bulkStartAt).toISOString() : null,
        examEndAt: bulkEndAt ? new Date(bulkEndAt).toISOString() : null,
        isActive: bulkActivate,
      });
      setBulkOpen(false);
      setSelectedIds([]);
      await reloadAll();
    } catch (caught) {
      setBulkError(
        caught instanceof Error
          ? caught.message
          : "Gagal memperbarui jadwal sesi secara massal",
      );
    }
  }, [
    selectedIds,
    bulkStartAt,
    bulkEndAt,
    bulkActivate,
    bulkUpdateSchedule,
    reloadAll,
  ]);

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

  const handleConfirmUnblock = useCallback(async () => {
    if (!unblockTarget) return;
    const trimmed = unblockNote.trim();
    if (trimmed.length < 5) {
      setUnblockError("Catatan verifikasi jaringan HP minimal 5 karakter");
      return;
    }
    setUnblockError(null);
    try {
      await unblockAccount(unblockTarget.id, trimmed);
      setUnblockTarget(null);
      setUnblockNote("");
      await reloadAll();
    } catch (caught) {
      setUnblockError(
        caught instanceof Error
          ? caught.message
          : "Gagal membuka blokir akun VPN siswa",
      );
    }
  }, [unblockTarget, unblockNote, unblockAccount, reloadAll]);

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

      {selectedIds.length > 0 ? (
        <SurfaceCard>
          <Stack direction="row" justify="between" align="center" wrap gap="3">
            <Text variant="mono" size="sm">
              {`${selectedIds.length} akun siswa dipilih`}
            </Text>
            <Stack direction="row" gap="2" wrap>
              <ActionButton
                variant="secondary"
                size="sm"
                onClick={() => setSelectedIds([])}
              >
                Batal Pilih
              </ActionButton>
              <ActionButton
                size="sm"
                onClick={() => {
                  setBulkError(null);
                  setBulkStartAt("");
                  setBulkEndAt("");
                  setBulkActivate(true);
                  setBulkOpen(true);
                }}
              >
                {`Perbarui Sesi (${selectedIds.length} Siswa)`}
              </ActionButton>
            </Stack>
          </Stack>
        </SurfaceCard>
      ) : null}

      {error || actionError ? (
        <SurfaceCard>
          <Text variant="error">{actionError ?? error}</Text>
        </SurfaceCard>
      ) : null}

      <VpnAccountTableView
        rows={items}
        isLoading={isLoading}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
        onViewDetail={(id) => router.push(`/dashboard/vpn-accounts/${id}`)}
        onToggleActive={(row) => void handleToggleActive(row)}
        onQuickResetPassword={(row) => {
          setNewPassword("");
          setActionError(null);
          setResetTarget(row);
        }}
        onRequestUnblock={(row) => {
          setUnblockNote("");
          setUnblockError(null);
          setUnblockTarget({
            id: row.id,
            username: row.username,
            blockReason: row.blockReason,
            violationCount: row.violationCount,
          });
        }}
      />

      <ExtendSessionModal
        open={bulkOpen}
        title={`Bulk Update Sesi (${selectedIds.length} Akun)`}
        description="Perbarui jadwal akses seluruh akun siswa yang dipilih sekaligus. Kosongkan tanggal selesai agar tidak kadaluarsa."
        examStartAt={bulkStartAt}
        examEndAt={bulkEndAt}
        activateAccount={bulkActivate}
        formError={bulkError}
        onStartAtChange={setBulkStartAt}
        onEndAtChange={setBulkEndAt}
        onActivateChange={setBulkActivate}
        onClose={() => setBulkOpen(false)}
        onSubmit={() => void handleSubmitBulkSchedule()}
      />

      <ResetVpnPasswordModal
        target={resetTarget}
        newPassword={newPassword}
        onPasswordChange={setNewPassword}
        onClose={() => setResetTarget(null)}
        onSubmit={() => void handleConfirmResetPassword()}
      />

      <UnblockVpnAccountModal
        target={unblockTarget}
        note={unblockNote}
        formError={unblockError}
        onNoteChange={setUnblockNote}
        onClose={() => setUnblockTarget(null)}
        onSubmit={() => void handleConfirmUnblock()}
      />
    </PageShell>
  );
}
