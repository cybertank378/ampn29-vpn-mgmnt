"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { useVpnAccountApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountApi";
import { ExtendSessionModal } from "@/sections/vpn-accounts/molecules/ExtendSessionModal";
import { UnblockVpnAccountModal } from "@/sections/vpn-accounts/molecules/UnblockVpnAccountModal";
import { VpnAccountDetailCard } from "@/sections/vpn-accounts/molecules/VpnAccountDetailCard";
import { VpnAccountDetailHeaderView } from "@/sections/vpn-accounts/molecules/VpnAccountDetailHeaderView";
import { PageShell } from "@/shared-ui/components/PageShell";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountDetailViewProps {
  readonly id: string;
}

function toInputDateTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function VpnAccountDetailView({ id }: VpnAccountDetailViewProps) {
  const router = useRouter();
  const {
    fetchById,
    updateAccount,
    deleteAccount,
    restoreAccount,
    unblockAccount,
  } = useVpnAccountApi();
  const [account, setAccount] = useState<VpnAccountResponseDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extendOpen, setExtendOpen] = useState(false);
  const [examStartAt, setExamStartAt] = useState("");
  const [examEndAt, setExamEndAt] = useState("");
  const [activateAccount, setActivateAccount] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [unblockOpen, setUnblockOpen] = useState(false);
  const [unblockNote, setUnblockNote] = useState("");
  const [unblockError, setUnblockError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchById(id);
      setAccount(data);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Gagal memuat detail akun VPN",
      );
    }
  }, [id, fetchById]);

  useEffect(() => {
    void load();
  }, [load]);

  const isExpired = Boolean(
    account?.examEndAt && new Date(account.examEndAt).getTime() <= Date.now(),
  );

  const handleOpenExtend = useCallback(() => {
    setSessionError(null);
    setExamStartAt(toInputDateTime(account?.examStartAt ?? null));
    setExamEndAt(toInputDateTime(account?.examEndAt ?? null));
    setActivateAccount(true);
    setExtendOpen(true);
  }, [account]);

  const handleSubmitExtend = useCallback(async () => {
    if (!account) return;
    setSessionError(null);
    try {
      await updateAccount(account.id, {
        version: account.version,
        examStartAt: examStartAt ? new Date(examStartAt).toISOString() : null,
        examEndAt: examEndAt ? new Date(examEndAt).toISOString() : null,
        isActive: activateAccount,
      });
      setExtendOpen(false);
      await load();
    } catch (caught) {
      setSessionError(
        caught instanceof Error
          ? caught.message
          : "Gagal memperbarui jadwal sesi VPN",
      );
    }
  }, [account, examStartAt, examEndAt, activateAccount, updateAccount, load]);

  const handleDelete = useCallback(async () => {
    await deleteAccount(id);
    await load();
  }, [deleteAccount, id, load]);

  const handleRestore = useCallback(async () => {
    await restoreAccount(id);
    await load();
  }, [restoreAccount, id, load]);

  const handleConfirmUnblock = useCallback(async () => {
    if (!account) return;
    const trimmed = unblockNote.trim();
    if (trimmed.length < 5) {
      setUnblockError("Catatan verifikasi jaringan HP minimal 5 karakter");
      return;
    }
    setUnblockError(null);
    try {
      await unblockAccount(account.id, trimmed);
      setUnblockOpen(false);
      setUnblockNote("");
      await load();
    } catch (caught) {
      setUnblockError(
        caught instanceof Error
          ? caught.message
          : "Gagal membuka blokir akun VPN siswa",
      );
    }
  }, [account, unblockNote, unblockAccount, load]);

  return (
    <PageShell>
      <VpnAccountDetailHeaderView
        account={account}
        isExpired={isExpired}
        onBack={() => router.push("/dashboard/vpn-accounts")}
        onExtendSession={handleOpenExtend}
        onRequestUnblock={() => {
          setUnblockNote("");
          setUnblockError(null);
          setUnblockOpen(true);
        }}
        onEdit={() => router.push(`/dashboard/vpn-accounts/${id}/edit`)}
        onDelete={() => void handleDelete()}
        onRestore={() => void handleRestore()}
      />

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      {account ? <VpnAccountDetailCard account={account} /> : null}

      <ExtendSessionModal
        open={extendOpen}
        title="Perbarui / Perpanjang Sesi VPN"
        description={`Atur ulang jadwal akses untuk NIS ${account?.username ?? "-"}. Kosongkan tanggal selesai agar sesi tidak kadaluarsa.`}
        examStartAt={examStartAt}
        examEndAt={examEndAt}
        activateAccount={activateAccount}
        formError={sessionError}
        onStartAtChange={setExamStartAt}
        onEndAtChange={setExamEndAt}
        onActivateChange={setActivateAccount}
        onClose={() => setExtendOpen(false)}
        onSubmit={() => void handleSubmitExtend()}
      />

      <UnblockVpnAccountModal
        target={
          unblockOpen && account
            ? {
                id: account.id,
                username: account.username,
                blockReason: account.blockReason,
                violationCount: account.violationCount,
              }
            : null
        }
        note={unblockNote}
        formError={unblockError}
        onNoteChange={setUnblockNote}
        onClose={() => setUnblockOpen(false)}
        onSubmit={() => void handleConfirmUnblock()}
      />
    </PageShell>
  );
}
