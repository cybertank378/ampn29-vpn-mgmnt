"use client";

import { useCallback, useEffect, useState } from "react";
import type { ActiveSessionResponseDTO } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import { useActiveSessionApi } from "@/modules/active-sessions/presentation/hooks/useActiveSessionApi";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ActiveSessionHeaderView } from "@/sections/active-sessions/molecules/ActiveSessionHeaderView";
import { ActiveSessionTableView } from "@/sections/active-sessions/molecules/ActiveSessionTableView";
import { ForceCloseSessionModal } from "@/sections/active-sessions/molecules/ForceCloseSessionModal";
import {
  UnblockVpnAccountModal,
  type UnblockVpnAccountTarget,
} from "@/sections/vpn-accounts/molecules/UnblockVpnAccountModal";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export function ActiveSessionsView() {
  const {
    items,
    summary,
    isLoading,
    error,
    fetchList,
    fetchSummary,
    forceCloseSession,
  } = useActiveSessionApi();
  const { unblockAccount } = useVpnAccountApi();

  const [search, setSearch] = useState("");
  const [clientIp, setClientIp] = useState("");
  const [targetSession, setTargetSession] =
    useState<ActiveSessionResponseDTO | null>(null);
  const [reason, setReason] = useState("");
  const [unblockTarget, setUnblockTarget] =
    useState<UnblockVpnAccountTarget | null>(null);
  const [unblockNote, setUnblockNote] = useState("");
  const [unblockError, setUnblockError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reloadAll = useCallback(async () => {
    await Promise.all([
      fetchList({
        search: search.trim() || undefined,
        clientIp: clientIp.trim() || undefined,
      }),
      fetchSummary(),
    ]);
  }, [fetchList, fetchSummary, search, clientIp]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  const handleConfirmForceClose = useCallback(async () => {
    if (!targetSession) return;
    setActionError(null);
    try {
      await forceCloseSession(targetSession.id, reason.trim() || undefined);
      setTargetSession(null);
      setReason("");
      await reloadAll();
    } catch (caught) {
      setActionError(
        caught instanceof Error
          ? caught.message
          : "Gagal menutup paksa sesi VPN",
      );
    }
  }, [targetSession, reason, forceCloseSession, reloadAll]);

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

  const poolTone =
    (summary?.utilizationPercent ?? 0) >= 85
      ? "rose"
      : (summary?.utilizationPercent ?? 0) >= 65
        ? "amber"
        : "emerald";

  return (
    <PageShell>
      <ActiveSessionHeaderView onRefresh={() => void reloadAll()} />

      {summary ? (
        <SurfaceCard>
          <Stack direction="row" justify="between" align="center" wrap gap="4">
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Sesi Aktif Saat Ini
              </Text>
              <Text variant="mono" size="base">
                {`${summary.activeCount} / ${summary.poolCapacity} IP`}
              </Text>
            </Stack>
            <StatusBadge
              label={`Utilisasi ${summary.utilizationPercent}%`}
              tone={poolTone}
            />
          </Stack>
        </SurfaceCard>
      ) : null}

      <SurfaceCard>
        <Stack direction="row" gap="4" wrap align="end">
          <TextField
            label="Cari NIS (Username)"
            name="search"
            placeholder="Contoh: 20260001"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <TextField
            label="Filter IP Klien"
            name="clientIp"
            placeholder="10.10.0.10"
            value={clientIp}
            onChange={(event) => setClientIp(event.target.value)}
          />
        </Stack>
      </SurfaceCard>

      {error || actionError ? (
        <SurfaceCard>
          <Text variant="error">{actionError ?? error}</Text>
        </SurfaceCard>
      ) : null}

      <ActiveSessionTableView
        rows={items}
        isLoading={isLoading}
        onRequestForceClose={(row) => {
          setActionError(null);
          setReason("");
          setTargetSession(row);
        }}
        onRequestUnblock={(row) => {
          if (!row.vpnAccountId) return;
          setUnblockNote("");
          setUnblockError(null);
          setUnblockTarget({
            id: row.vpnAccountId,
            username: row.username,
            blockReason: row.blockReason ?? null,
            violationCount: row.violationCount ?? 0,
          });
        }}
      />

      <ForceCloseSessionModal
        session={targetSession}
        reason={reason}
        onReasonChange={setReason}
        onClose={() => setTargetSession(null)}
        onSubmit={() => void handleConfirmForceClose()}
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
