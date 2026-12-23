"use client";

import { useCallback, useEffect, useState } from "react";
import type { VpnGroupResponseDTO } from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";
import { useVpnGroupApi } from "@/modules/vpn-groups/presentation/hooks/useVpnGroupApi";
import { VpnGroupCreateModal } from "@/sections/vpn-groups/molecules/VpnGroupCreateModal";
import { VpnGroupHeaderView } from "@/sections/vpn-groups/molecules/VpnGroupHeaderView";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { PageShell } from "@/shared-ui/components/PageShell";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";

export function VpnGroupsView() {
  const { items, isLoading, error, fetchList, createItem, deleteItem } =
    useVpnGroupApi();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [defaultMaxSessions, setDefaultMaxSessions] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    void fetchList();
  }, [fetchList]);

  const handleCreate = useCallback(async () => {
    setFormError(null);
    try {
      await createItem({
        name,
        description,
        defaultMaxSessions: Number(defaultMaxSessions),
      });
      setModalOpen(false);
      setName("");
      setDescription("");
      setDefaultMaxSessions("1");
      await fetchList();
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Gagal menambah grup VPN",
      );
    }
  }, [name, description, defaultMaxSessions, createItem, fetchList]);

  const handleDelete = useCallback(
    async (id: number) => {
      await deleteItem(id);
      await fetchList();
    },
    [deleteItem, fetchList],
  );

  const columns: readonly DataTableColumn<VpnGroupResponseDTO>[] = [
    {
      key: "name",
      header: "Nama Grup",
      render: (row) => <Text variant="mono">{row.name}</Text>,
    },
    {
      key: "description",
      header: "Keterangan",
      render: (row) => <Text variant="muted">{row.description ?? "-"}</Text>,
    },
    {
      key: "defaultMaxSessions",
      header: "Batas Sesi",
      align: "center",
      render: (row) => (
        <StatusBadge
          label={`${row.defaultMaxSessions} perangkat`}
          tone="emerald"
        />
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      render: (row) => (
        <ActionButton
          variant="danger"
          size="sm"
          onClick={() => void handleDelete(row.id)}
        >
          Hapus
        </ActionButton>
      ),
    },
  ];

  return (
    <PageShell>
      <VpnGroupHeaderView onAddClick={() => setModalOpen(true)} />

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
        emptyTitle="Belum ada grup VPN"
        emptyDescription="Tambahkan grup seperti siswa_vpn untuk mengelompokkan akun siswa."
      />

      <VpnGroupCreateModal
        open={modalOpen}
        name={name}
        description={description}
        defaultMaxSessions={defaultMaxSessions}
        formError={formError}
        onNameChange={setName}
        onDescriptionChange={setDescription}
        onMaxSessionsChange={setDefaultMaxSessions}
        onClose={() => setModalOpen(false)}
        onSubmit={() => void handleCreate()}
      />
    </PageShell>
  );
}
