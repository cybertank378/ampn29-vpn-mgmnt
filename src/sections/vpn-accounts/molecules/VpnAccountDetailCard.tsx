import { formatIndonesianDateTime } from "@/libs/DateUtils";
import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountDetailField } from "@/sections/vpn-accounts/atoms/VpnAccountDetailField";
import { VpnAccountStatusBadge } from "@/sections/vpn-accounts/atoms/VpnAccountStatusBadge";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";

export interface VpnAccountDetailCardProps {
  readonly account: VpnAccountResponseDTO;
}

export function VpnAccountDetailCard({ account }: VpnAccountDetailCardProps) {
  return (
    <SurfaceCard>
      <Stack gap="4">
        <Stack direction="row" justify="between" align="center" wrap>
          <VpnAccountDetailField
            label="NIS (Username VPN)"
            value={account.username}
            mono
          />
          <VpnAccountStatusBadge
            isActive={account.isActive}
            isAutoBlocked={account.isAutoBlocked}
            deletedAt={account.deletedAt}
            examStartAt={account.examStartAt}
            examEndAt={account.examEndAt}
          />
        </Stack>
        {account.isAutoBlocked || account.violationCount > 0 ? (
          <VpnAccountDetailField
            label="Pelanggaran Anomali Reconnect"
            value={
              account.blockReason
                ? `${account.violationCount}x — ${account.blockReason}`
                : `${account.violationCount}x disconnect > 5 menit`
            }
          />
        ) : null}
        {account.lastUnblockedAt ? (
          <VpnAccountDetailField
            label="Terakhir Dibuka Blokir (WIB)"
            value={formatIndonesianDateTime(new Date(account.lastUnblockedAt))}
            mono
          />
        ) : null}
        <VpnAccountDetailField label="Nama Lengkap" value={account.fullName} />
        <VpnAccountDetailField
          label="Grup VPN"
          value={account.groupName}
          mono
        />
        <VpnAccountDetailField
          label="Batas Sesi Simultan"
          value={`${account.maxSessions} perangkat`}
          mono
        />
        <VpnAccountDetailField
          label="Mulai Akses (WIB)"
          value={
            account.examStartAt
              ? formatIndonesianDateTime(new Date(account.examStartAt))
              : "Tidak dibatasi"
          }
          mono
        />
        <VpnAccountDetailField
          label="Selesai Akses (WIB)"
          value={
            account.examEndAt
              ? formatIndonesianDateTime(new Date(account.examEndAt))
              : "Tidak dibatasi"
          }
          mono
        />
        <VpnAccountDetailField
          label="Versi Data (Optimistic Lock)"
          value={`v${account.version}`}
          mono
        />
      </Stack>
    </SurfaceCard>
  );
}
