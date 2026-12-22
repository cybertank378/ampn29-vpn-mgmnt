"use client";

import type { VpnImportRowAction } from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { Badge } from "@/shared-ui/components/Badge";

const ACTION_CONFIG: Readonly<
  Record<
    VpnImportRowAction,
    {
      readonly label: string;
      readonly variant: "active" | "info" | "neutral" | "warning" | "danger";
    }
  >
> = {
  CREATE: { label: "Baru", variant: "active" },
  UPDATE: { label: "Perbarui", variant: "info" },
  SKIP: { label: "Lewati", variant: "neutral" },
  CONFLICT_SOFT_DELETED: { label: "Konflik Arsip", variant: "warning" },
  ERROR: { label: "Gagal", variant: "danger" },
};

export interface ImportActionBadgeProps {
  readonly action: VpnImportRowAction;
}

export function ImportActionBadge({ action }: ImportActionBadgeProps) {
  const config = ACTION_CONFIG[action];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
