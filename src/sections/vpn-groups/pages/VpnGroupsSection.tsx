"use client";

import { useCallback, useEffect, useState } from "react";
import type { VpnGroupResponseDTO } from "@/modules/vpn-groups/domain/dto/VpnGroupDTO";
import { useVpnGroupApi } from "@/modules/vpn-groups/presentation/hooks/useVpnGroupApi";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import {
  DataTable,
  type DataTableColumn,
} from "@/shared-ui/components/DataTable";
import { Heading } from "@/shared-ui/components/Heading";
import { Modal } from "@/shared-ui/components/Modal";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";
import TextField from "@/shared-ui/components/TextField";

export function VpnGroupsSection() {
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
      <Stack direction="row" justify="between" align="center" wrap>
        <Stack gap="1">
          <Heading level={1}>Grup VPN</Heading>
          <Text variant="muted">
            Kelola grup akses RADIUS dan batas sesi simultan default (1–5).
          </Text>
        </Stack>
        <ActionButton onClick={() => setModalOpen(true)}>
          Tambah Grup
        </ActionButton>
      </Stack>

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
        emptyDescription="Tambahkan grup seperti siswa_ujian, guru_pengawas, atau admin_it."
      />

      <Modal
        open={modalOpen}
        title="Tambah Grup VPN"
        onClose={() => setModalOpen(false)}
        onSubmit={() => void handleCreate()}
        submitText="Simpan"
        cancelText="Batal"
      >
        <Stack gap="4">
          <TextField
            label="Nama Grup"
            name="name"
            placeholder="siswa_ujian"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            label="Keterangan"
            name="description"
            placeholder="Akun peserta ujian CBT"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
          <TextField
            label="Batas Sesi Default (1–5)"
            name="defaultMaxSessions"
            type="number"
            min={1}
            max={5}
            value={defaultMaxSessions}
            onChange={(event) => setDefaultMaxSessions(event.target.value)}
          />
          {formError ? <Text variant="error">{formError}</Text> : null}
        </Stack>
      </Modal>
    </PageShell>
  );
}
