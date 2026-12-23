"use client";

import type { ReactNode } from "react";
import { EmptyState } from "@/shared-ui/components/EmptyState";

export interface DataTableColumn<T> {
  readonly key: string;
  readonly header: ReactNode;
  readonly align?: "left" | "center" | "right";
  readonly render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  readonly columns: readonly DataTableColumn<T>[];
  readonly rows: readonly T[];
  readonly rowKey: (row: T) => string | number;
  readonly isLoading?: boolean;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
}

const ALIGN_MAP = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  isLoading = false,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data yang ditambahkan akan tampil di tabel ini.",
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="min-h-[240px] space-y-2 rounded-xl border border-slate-200 bg-white p-4">
        <div className="h-9 animate-pulse rounded bg-slate-100" />
        <div className="h-11 animate-pulse rounded bg-slate-50" />
        <div className="h-11 animate-pulse rounded bg-slate-50" />
        <div className="h-11 animate-pulse rounded bg-slate-50" />
      </div>
    );
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="min-h-[240px] overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead className="border-b border-slate-200 bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-4 py-3 text-xs font-semibold tracking-wide text-slate-600 uppercase ${ALIGN_MAP[column.align ?? "left"]}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={rowKey(row)} className="h-12 hover:bg-slate-50/70">
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`px-4 py-2.5 text-slate-700 ${ALIGN_MAP[column.align ?? "left"]}`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
