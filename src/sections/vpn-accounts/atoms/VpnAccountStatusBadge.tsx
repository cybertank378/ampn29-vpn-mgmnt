import { StatusBadge } from "@/shared-ui/components/StatusBadge";

export interface VpnAccountStatusBadgeProps {
  readonly isActive: boolean;
  readonly isAutoBlocked?: boolean;
  readonly deletedAt: string | null;
  readonly examStartAt: string | null;
  readonly examEndAt: string | null;
}

export function VpnAccountStatusBadge({
  isActive,
  isAutoBlocked = false,
  deletedAt,
  examStartAt,
  examEndAt,
}: VpnAccountStatusBadgeProps) {
  if (deletedAt) {
    return <StatusBadge label="Diarsipkan" tone="rose" />;
  }
  if (isAutoBlocked) {
    return <StatusBadge label="Terblokir (Anomali)" tone="rose" />;
  }
  if (!isActive) {
    return <StatusBadge label="Nonaktif" tone="slate" />;
  }

  const now = new Date();
  if (examStartAt && new Date(examStartAt) > now) {
    return <StatusBadge label="Terjadwal" tone="sky" />;
  }
  if (examEndAt && new Date(examEndAt) < now) {
    return <StatusBadge label="Kedaluwarsa" tone="amber" />;
  }

  return <StatusBadge label="Aktif" tone="emerald" />;
}
