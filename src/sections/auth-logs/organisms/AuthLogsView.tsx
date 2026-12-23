"use client";

import { useCallback, useEffect, useState } from "react";
import { formatIndonesianDateTime } from "@/libs/DateUtils";
import type { AuthLogResponseDTO } from "@/modules/auth-logs/domain/dto/AuthLogDTO";
import { useAuthLogApi } from "@/modules/auth-logs/presentation/hooks/useAuthLogApi";
import { AuthLogHeaderView } from "@/sections/auth-logs/molecules/AuthLogHeaderView";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { DropdownField } from "@/shared-ui/components/DropdownField";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

const REPLY_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "Access-Accept", label: "Access-Accept" },
  { value: "Access-Reject", label: "Access-Reject" },
] as const;

export function AuthLogsView() {
  const { items, summary, isLoading, error, fetchList, fetchSummary } =
    useAuthLogApi();
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const reload = useCallback(async () => {
    const common = {
      search: search.trim() || undefined,
      dateFrom: dateFrom ? new Date(dateFrom).toISOString() : undefined,
      dateTo: dateTo ? new Date(dateTo).toISOString() : undefined,
    };
    await Promise.all([
      fetchList({ ...common, reply: reply || undefined }),
      fetchSummary(common),
    ]);
  }, [fetchList, fetchSummary, search, reply, dateFrom, dateTo]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const columns: readonly DataTableColumn<AuthLogResponseDTO>[] = [
    {
      key: "authDate",
      header: "Waktu (WIB)",
      render: (row) => (
        <Text variant="mono" size="xs">
          {formatIndonesianDateTime(new Date(row.authDate))}
        </Text>
      ),
    },
    {
      key: "username",
      header: "NIS (Username)",
      render: (row) => <Text variant="mono">{row.username}</Text>,
    },
    {
      key: "reply",
      header: "Hasil Autentikasi",
      align: "center",
      render: (row) => (
        <StatusBadge
          label={row.reply}
          tone={row.isAccepted ? "emerald" : "rose"}
        />
      ),
    },
    {
      key: "callingStationId",
      header: "Asal Klien",
      render: (row) => (
        <Text variant="mono" size="xs">
          {row.callingStationId ?? "-"}
        </Text>
      ),
    },
  ];

  return (
    <PageShell>
      <AuthLogHeaderView onRefresh={() => void reload()} />

      {summary ? (
        <SurfaceCard>
          <Stack direction="row" gap="6" wrap>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Total Upaya
              </Text>
              <Text variant="mono" size="base">
                {String(summary.total)}
              </Text>
            </Stack>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Access-Accept
              </Text>
              <Text variant="mono" size="base">
                {String(summary.accepted)}
              </Text>
            </Stack>
            <Stack gap="1">
              <Text variant="muted" size="xs">
                Access-Reject
              </Text>
              <Text variant="mono" size="base">
                {String(summary.rejected)}
              </Text>
            </Stack>
          </Stack>
        </SurfaceCard>
      ) : null}

      <SurfaceCard>
        <Stack direction="row" gap="4" wrap align="end">
          <TextField
            label="Cari NIS (Username)"
            name="search"
            placeholder="20260001"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <DropdownField
            label="Status Reply"
            name="reply"
            options={REPLY_OPTIONS}
            value={reply}
            onChange={(event) => setReply(event.target.value)}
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
        emptyTitle="Belum ada log autentikasi"
        emptyDescription="Riwayat Access-Accept dan Access-Reject dari FreeRADIUS akan tampil di sini."
      />
    </PageShell>
  );
}
