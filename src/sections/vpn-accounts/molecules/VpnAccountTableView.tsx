"use client";

import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountStatusBadge } from "@/sections/vpn-accounts/atoms/VpnAccountStatusBadge";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import Checkbox from "@/shared-ui/components/Checkbox";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountTableViewProps {
  readonly rows: readonly VpnAccountResponseDTO[];
  readonly isLoading: boolean;
  readonly selectedIds: readonly string[];
  readonly onToggleSelect: (id: string) => void;
  readonly onToggleSelectAll: () => void;
  readonly onViewDetail: (id: string) => void;
  readonly onToggleActive: (row: VpnAccountResponseDTO) => void;
  readonly onQuickResetPassword: (row: VpnAccountResponseDTO) => void;
  readonly onRequestUnblock?: (row: VpnAccountResponseDTO) => void;
}

export function VpnAccountTableView({
  rows,
  isLoading,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onViewDetail,
  onToggleActive,
  onQuickResetPassword,
  onRequestUnblock,
}: VpnAccountTableViewProps) {
  const selectableRows = rows.filter((row) => !row.deletedAt);
  const allSelected =
    selectableRows.length > 0 &&
    selectableRows.every((row) => selectedIds.includes(row.id));
  const someSelected =
    !allSelected && selectableRows.some((row) => selectedIds.includes(row.id));

  const columns: readonly DataTableColumn<VpnAccountResponseDTO>[] = [
    {
      key: "select",
      header: (
        <Checkbox
          aria-label="Pilih semua akun VPN"
          checked={allSelected}
          indeterminate={someSelected}
          onChange={onToggleSelectAll}
        />
      ),
      align: "center",
      render: (row) => (
        <Checkbox
          aria-label={`Pilih akun ${row.username}`}
          disabled={Boolean(row.deletedAt)}
          checked={selectedIds.includes(row.id)}
          onChange={() => onToggleSelect(row.id)}
        />
      ),
    },
    {
      key: "username",
      header: "NIS (Username)",
      render: (row) => <Text variant="mono">{row.username}</Text>,
    },
    {
      key: "fullName",
      header: "Nama Siswa",
      render: (row) => <Text>{row.fullName}</Text>,
    },
    {
      key: "groupName",
      header: "Grup",
      render: (row) => (
        <Text variant="mono" size="xs">
          {row.groupName}
        </Text>
      ),
    },
    {
      key: "maxSessions",
      header: "Sesi",
      align: "center",
      render: (row) => <Text variant="mono">{String(row.maxSessions)}</Text>,
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      render: (row) => (
        <Stack gap="1" align="center">
          <VpnAccountStatusBadge
            isActive={row.isActive}
            isAutoBlocked={row.isAutoBlocked}
            deletedAt={row.deletedAt}
            examStartAt={row.examStartAt}
            examEndAt={row.examEndAt}
          />
          {row.isAutoBlocked || row.violationCount > 0 ? (
            <Text variant="muted" size="xs">
              {row.blockReason
                ? `${row.violationCount}x — ${row.blockReason}`
                : `${row.violationCount}x disconnect > 5m`}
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
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={() => onViewDetail(row.id)}
          >
            Detail
          </ActionButton>
          {!row.deletedAt && row.isAutoBlocked && onRequestUnblock ? (
            <ActionButton
              variant="primary"
              size="sm"
              onClick={() => onRequestUnblock(row)}
            >
              Buka Blokir
            </ActionButton>
          ) : null}
          {!row.deletedAt && !row.isAutoBlocked ? (
            <ActionButton
              variant="secondary"
              size="sm"
              onClick={() => onToggleActive(row)}
            >
              {row.isActive ? "Nonaktifkan" : "Aktifkan"}
            </ActionButton>
          ) : null}
          {!row.deletedAt ? (
            <ActionButton
              variant="ghost"
              size="sm"
              onClick={() => onQuickResetPassword(row)}
            >
              Reset Password
            </ActionButton>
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
      emptyTitle="Belum ada akun VPN siswa"
      emptyDescription="Tambahkan akun VPN siswa menggunakan NIS sebagai username."
    />
  );
}
