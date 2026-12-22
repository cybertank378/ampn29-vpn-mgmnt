"use client";

import type { VpnAccountResponseDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountDTO";
import { VpnAccountStatusBadge } from "@/sections/vpn-accounts/atoms/VpnAccountStatusBadge";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { Stack } from "@/shared-ui/components/Stack";
import { Text } from "@/shared-ui/components/Text";

export interface VpnAccountTableViewProps {
  readonly rows: readonly VpnAccountResponseDTO[];
  readonly isLoading: boolean;
  readonly onViewDetail: (id: string) => void;
  readonly onToggleActive: (row: VpnAccountResponseDTO) => void;
  readonly onQuickResetPassword: (row: VpnAccountResponseDTO) => void;
}

export function VpnAccountTableView({
  rows,
  isLoading,
  onViewDetail,
  onToggleActive,
  onQuickResetPassword,
}: VpnAccountTableViewProps) {
  const columns: readonly DataTableColumn<VpnAccountResponseDTO>[] = [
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
        <VpnAccountStatusBadge
          isActive={row.isActive}
          deletedAt={row.deletedAt}
          examStartAt={row.examStartAt}
          examEndAt={row.examEndAt}
        />
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => (
        <Stack direction="row" justify="end" gap="2">
          <ActionButton
            variant="secondary"
            size="sm"
            onClick={() => onViewDetail(row.id)}
          >
            Detail
          </ActionButton>
          {!row.deletedAt ? (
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
