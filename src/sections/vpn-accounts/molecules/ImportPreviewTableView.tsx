"use client";

import { useMemo, useState } from "react";
import type { VpnAccountImportPreviewRowDTO } from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { ImportActionBadge } from "@/sections/vpn-accounts/atoms/ImportActionBadge";
import { EmptyState } from "@/shared-ui/components/EmptyState";
import Pagination from "@/shared-ui/components/Pagination";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/shared-ui/components/Table";
import Tabs from "@/shared-ui/components/Tabs";
import { Text } from "@/shared-ui/components/Text";

type PreviewFilterTab = "ALL" | "VALID" | "ISSUES";

const ITEMS_PER_PAGE = 20;

export interface ImportPreviewTableViewProps {
  readonly rows: readonly VpnAccountImportPreviewRowDTO[];
}

export function ImportPreviewTableView({ rows }: ImportPreviewTableViewProps) {
  const [filterTab, setFilterTab] = useState<PreviewFilterTab>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredRows = useMemo(() => {
    if (filterTab === "VALID") {
      return rows.filter(
        (row) => row.action === "CREATE" || row.action === "UPDATE",
      );
    }
    if (filterTab === "ISSUES") {
      return rows.filter(
        (row) =>
          row.action === "ERROR" || row.action === "CONFLICT_SOFT_DELETED",
      );
    }
    return rows;
  }, [rows, filterTab]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, currentPage]);

  const handleTabChange = (nextTab: PreviewFilterTab) => {
    setFilterTab(nextTab);
    setCurrentPage(1);
  };

  return (
    <SurfaceCard>
      <Stack gap="4">
        <Tabs<PreviewFilterTab>
          ariaLabel="Filter baris preview import"
          variant="soft"
          value={filterTab}
          onChange={handleTabChange}
          items={[
            { value: "ALL", label: `Semua (${rows.length})` },
            {
              value: "VALID",
              label: `Valid (${rows.filter((row) => row.action === "CREATE" || row.action === "UPDATE").length})`,
            },
            {
              value: "ISSUES",
              label: `Gagal / Konflik (${rows.filter((row) => row.action === "ERROR" || row.action === "CONFLICT_SOFT_DELETED").length})`,
            },
          ]}
        />

        {paginatedRows.length === 0 ? (
          <EmptyState
            title="Tidak ada baris pada filter ini"
            description="Ubah filter tab di atas untuk melihat baris data lain."
          />
        ) : (
          <>
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Baris</TableHeaderCell>
                  <TableHeaderCell>NIS</TableHeaderCell>
                  <TableHeaderCell>Nama Lengkap</TableHeaderCell>
                  <TableHeaderCell>Grup VPN</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Aksi</TableHeaderCell>
                  <TableHeaderCell>Catatan / Error</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedRows.map((row) => (
                  <TableRow key={`${row.rowNumber}-${row.username}`}>
                    <TableCell>
                      <Text variant="mono" size="xs">
                        {String(row.rowNumber)}
                      </Text>
                    </TableCell>
                    <TableCell>
                      <Text variant="mono" size="sm">
                        {row.username || "-"}
                      </Text>
                    </TableCell>
                    <TableCell>{row.fullName || "-"}</TableCell>
                    <TableCell>
                      <Text variant="mono" size="xs">
                        {row.groupName}
                      </Text>
                    </TableCell>
                    <TableCell>{row.isActive ? "Aktif" : "Nonaktif"}</TableCell>
                    <TableCell>
                      <ImportActionBadge action={row.action} />
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {row.errors.length > 0 ? (
                        <Text variant="error" size="xs">
                          {row.errors.join("; ")}
                        </Text>
                      ) : row.passwordSource === "GENERATED" ? (
                        <Text variant="muted" size="xs">
                          Password sementara akan dibuat otomatis
                        </Text>
                      ) : row.passwordSource === "UNCHANGED" ? (
                        <Text variant="muted" size="xs">
                          Password lama dipertahankan
                        </Text>
                      ) : (
                        <Text variant="muted" size="xs">
                          Siap diproses
                        </Text>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <Pagination
              currentPage={currentPage}
              totalItems={filteredRows.length}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChangeAction={setCurrentPage}
            />
          </>
        )}
      </Stack>
    </SurfaceCard>
  );
}
