"use client";

import { formatIndonesianDateTime } from "@/libs/DateUtils";
import type { ActiveSessionResponseDTO } from "@/modules/active-sessions/domain/dto/ActiveSessionDTO";
import {
  formatBytesReadable,
  formatDurationCompact,
} from "@/sections/active-sessions/atoms/formatSessionMetrics";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { Text } from "@/shared-ui/components/Text";

export interface ActiveSessionTableViewProps {
  readonly rows: readonly ActiveSessionResponseDTO[];
  readonly isLoading: boolean;
  readonly onRequestForceClose: (row: ActiveSessionResponseDTO) => void;
  readonly onRequestUnblock?: (row: ActiveSessionResponseDTO) => void;
}

export function ActiveSessionTableView({
  rows,
  isLoading,
  onRequestForceClose,
  onRequestUnblock,
}: ActiveSessionTableViewProps) {
  const columns: readonly DataTableColumn<ActiveSessionResponseDTO>[] = [
    {
      key: "username",
      header: "NIS (Username)",
      render: (row) => <Text variant="mono">{row.username}</Text>,
    },
    {
      key: "clientIp",
      header: "IP Klien",
      render: (row) => <Text variant="mono">{row.clientIp ?? "-"}</Text>,
    },
    {
      key: "startedAt",
      header: "Mulai (WIB)",
      render: (row) => (
        <Text variant="mono" size="xs">
          {row.startedAt
            ? formatIndonesianDateTime(new Date(row.startedAt))
            : "-"}
        </Text>
      ),
    },
    {
      key: "duration",
      header: "Durasi",
      align: "center",
      render: (row) => (
        <Text variant="mono" size="xs">
          {formatDurationCompact(row.durationSeconds)}
        </Text>
      ),
    },
    {
      key: "traffic",
      header: "Traffic (In / Out)",
      render: (row) => (
        <Text variant="mono" size="xs">
          {`${formatBytesReadable(row.inputBytes)} / ${formatBytesReadable(row.outputBytes)}`}
        </Text>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (row) => (
        <Stack gap="1" align="center">
          {row.isAutoBlocked ? (
            <StatusBadge label="Terblokir (Anomali)" tone="rose" />
          ) : (
            <StatusBadge
              label={row.isActive ? "Terhubung" : "Selesai"}
              tone={row.isActive ? "emerald" : "slate"}
            />
          )}
          {row.isAutoBlocked || (row.violationCount ?? 0) > 0 ? (
            <Text variant="muted" size="xs">
              {row.blockReason
                ? `${row.violationCount ?? 0}x — ${row.blockReason}`
                : `${row.violationCount ?? 0}x disconnect > 5m`}
            </Text>
          ) : null}
        </Stack>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => (
        <Stack direction="row" justify="end" gap="2" wrap>
          {row.isAutoBlocked && row.vpnAccountId && onRequestUnblock ? (
            <ActionButton
              variant="primary"
              size="sm"
              onClick={() => onRequestUnblock(row)}
            >
              Buka Blokir
            </ActionButton>
          ) : null}
          {row.isActive ? (
            <ActionButton
              variant="danger"
              size="sm"
              onClick={() => onRequestForceClose(row)}
            >
              Tutup Paksa
            </ActionButton>
          ) : null}
          {!row.isActive && !row.isAutoBlocked ? (
            <Text variant="muted" size="xs">
              -
            </Text>
          ) : null}
        </Stack>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      isLoading={isLoading}
      emptyTitle="Tidak ada sesi VPN aktif"
      emptyDescription="Saat siswa terhubung ke VPN IKEv2, sesi aktif akan muncul di sini."
    />
  );
}
