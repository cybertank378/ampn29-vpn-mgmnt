"use client";

import { useCallback, useEffect, useState } from "react";
import { formatIndonesianDateTime } from "@/libs/DateUtils";
import type { AuditLogResponseDTO } from "@/modules/audit-logs/domain/dto/AuditLogDTO";
import { useAuditLogApi } from "@/modules/audit-logs/presentation/hooks/useAuditLogApi";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export function AuditLogsSection() {
  const { items, isLoading, error, fetchList } = useAuditLogApi();
  const [action, setAction] = useState("");
  const [resource, setResource] = useState("");
  const [actorUsername, setActorUsername] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const reload = useCallback(async () => {
    await fetchList({
      action: action.trim() || undefined,
      resource: resource.trim() || undefined,
      actorUsername: actorUsername.trim() || undefined,
      dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
      dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
    });
  }, [fetchList, action, resource, actorUsername, dateFrom, dateTo]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const columns: readonly DataTableColumn<AuditLogResponseDTO>[] = [
    {
      key: "createdAt",
      header: "Waktu (WIB)",
      render: (row) => (
        <Text variant="mono" size="xs">
          {formatIndonesianDateTime(new Date(row.createdAt))}
        </Text>
      ),
    },
    {
      key: "actor",
      header: "Admin",
      render: (row) => <Text variant="mono">{row.actorUsername}</Text>,
    },
    {
      key: "action",
      header: "Aksi",
      render: (row) => <StatusBadge label={row.action} tone="sky" />,
    },
    {
      key: "resource",
      header: "Resource",
      render: (row) => (
        <Text variant="mono" size="xs">
          {row.resourceId ? `${row.resource}#${row.resourceId}` : row.resource}
        </Text>
      ),
    },
    {
      key: "ipAddress",
      header: "IP Admin",
      render: (row) => (
        <Text variant="mono" size="xs">
          {row.ipAddress ?? "-"}
        </Text>
      ),
    },
  ];

  return (
    <PageShell>
      <Stack direction="row" justify="between" align="center" wrap>
        <Stack gap="1">
          <Heading level={1}>Audit Log</Heading>
          <Text variant="muted">
            Jejak imutabel (read-only) seluruh mutasi admin pada sistem VPN.
          </Text>
        </Stack>
        <ActionButton variant="secondary" onClick={() => void reload()}>
          Muat Ulang
        </ActionButton>
      </Stack>

      <SurfaceCard>
        <Stack direction="row" gap="4" wrap align="end">
          <TextField
            label="Aksi"
            name="action"
            placeholder="VPN_ACCOUNT_CREATE"
            value={action}
            onChange={(event) => setAction(event.target.value)}
          />
          <TextField
            label="Resource"
            name="resource"
            placeholder="vpn_accounts"
            value={resource}
            onChange={(event) => setResource(event.target.value)}
          />
          <TextField
            label="Username Admin"
            name="actorUsername"
            placeholder="admin_it"
            value={actorUsername}
            onChange={(event) => setActorUsername(event.target.value)}
          />
          <TextField
            label="Dari Tanggal"
            name="dateFrom"
            type="date"
            value={dateFrom}
            onChange={(event) => setDateFrom(event.target.value)}
          />
          <TextField
            label="Sampai Tanggal"
            name="dateTo"
            type="date"
            value={dateTo}
            onChange={(event) => setDateTo(event.target.value)}
          />
        </Stack>
      </SurfaceCard>

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      <DataTable
        columns={columns}
        rows={items}
        rowKey={(row) => row.id}
        isLoading={isLoading}
        emptyTitle="Belum ada audit log"
        emptyDescription="Aktivitas mutasi admin akan tercatat otomatis di sini."
      />
    </PageShell>
  );
}
