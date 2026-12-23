"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type {
  VpnAccountImportCommitResponseDTO,
  VpnAccountImportPreviewResponseDTO,
  VpnImportDuplicateMode,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { useVpnAccountImportApi } from "@/modules/vpn-accounts/presentation/hooks/useVpnAccountImportApi";
import { ImportPreviewTableView } from "@/sections/vpn-accounts/molecules/ImportPreviewTableView";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Button } from "@/shared-ui/components/Button";
import Divider from "@/shared-ui/components/Divider";
import { DropdownField } from "@/shared-ui/components/DropdownField";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import Switch from "@/shared-ui/components/Switch";
import { Text } from "@/shared-ui/components/Text";
import { UploadButton } from "@/shared-ui/components/UploadButton";

type ImportStep = "UPLOAD" | "PREVIEW" | "RESULT";

const DUPLICATE_MODE_OPTIONS = [
  { value: "SKIP", label: "Lewati Duplikat (Aman)" },
  { value: "UPDATE", label: "Perbarui Akun Existing" },
] as const;

export function ImportVpnAccountsSection() {
  const router = useRouter();
  const {
    isDownloadingTemplate,
    isPreviewing,
    isCommitting,
    error,
    setError,
    downloadTemplate,
    downloadSample,
    previewImport,
    commitImport,
    downloadFailuresCsv,
    downloadCredentialsCsv,
  } = useVpnAccountImportApi();

  const [step, setStep] = useState<ImportStep>("UPLOAD");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [duplicateMode, setDuplicateMode] =
    useState<VpnImportDuplicateMode>("SKIP");
  const [autoGeneratePassword, setAutoGeneratePassword] = useState(false);
  const [previewData, setPreviewData] =
    useState<VpnAccountImportPreviewResponseDTO | null>(null);
  const [commitResult, setCommitResult] =
    useState<VpnAccountImportCommitResponseDTO | null>(null);

  const handleSelectFile = useCallback(
    (file: File) => {
      setError(null);
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        setSelectedFile(null);
        setError("Hanya file Excel berformat .xlsx yang diizinkan.");
        return;
      }
      setSelectedFile(file);
    },
    [setError],
  );

  const handleRunPreview = useCallback(async () => {
    if (!selectedFile) {
      setError("Pilih file Excel (.xlsx) terlebih dahulu.");
      return;
    }
    try {
      const result = await previewImport({
        file: selectedFile,
        duplicateMode,
        autoGeneratePassword,
      });
      setPreviewData(result);
      setStep("PREVIEW");
    } catch {
      // Pesan error sudah dikelola oleh hook useVpnAccountImportApi
    }
  }, [
    selectedFile,
    duplicateMode,
    autoGeneratePassword,
    previewImport,
    setError,
  ]);

  const handleCommitImport = useCallback(async () => {
    if (!selectedFile || !previewData) {
      return;
    }
    try {
      const result = await commitImport({
        file: selectedFile,
        duplicateMode,
        autoGeneratePassword,
        expectedFileSha256: previewData.fileSha256,
      });
      setCommitResult(result);
      setStep("RESULT");
    } catch {
      // Pesan error sudah dikelola oleh hook useVpnAccountImportApi
    }
  }, [
    selectedFile,
    previewData,
    duplicateMode,
    autoGeneratePassword,
    commitImport,
  ]);

  const handleReset = useCallback(() => {
    setError(null);
    setSelectedFile(null);
    setPreviewData(null);
    setCommitResult(null);
    setStep("UPLOAD");
  }, [setError]);

  return (
    <PageShell>
      <Stack direction="row" justify="between" align="center" wrap>
        <Stack gap="1">
          <Heading level={1}>Import Akun VPN (Excel)</Heading>
          <Text variant="muted">
            Unggah file .xlsx dengan validasi dua tahap (Preview lalu Eksekusi)
            sebelum data disimpan ke PostgreSQL.
          </Text>
        </Stack>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/dashboard/vpn-accounts")}
        >
          Kembali ke Daftar
        </Button>
      </Stack>

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      {step === "UPLOAD" ? (
        <Stack gap="6">
          <SurfaceCard>
            <Stack gap="4">
              <Heading level={2}>1. Unduh Template & Panduan Format</Heading>
              <Text variant="muted">
                Template berisi sheet Data Akun (format kolom NIS dan password
                otomatis Text) serta sheet Petunjuk & Referensi daftar grup VPN
                aktif.
              </Text>
              <Stack direction="row" gap="4" align="center" wrap>
                <ActionButton
                  variant="secondary"
                  disabled={isDownloadingTemplate}
                  onClick={() => void downloadTemplate()}
                >
                  {isDownloadingTemplate
                    ? "Mengunduh Template..."
                    : "Unduh Template Excel (.xlsx)"}
                </ActionButton>
                <ActionButton
                  variant="ghost"
                  onClick={() => void downloadSample()}
                >
                  Unduh Contoh Data (8 Baris)
                </ActionButton>
                <Text variant="muted" size="xs">
                  Batas maksimal: 5 MB · 2.000 baris data per unggahan
                </Text>
              </Stack>
            </Stack>
          </SurfaceCard>

          <SurfaceCard>
            <Stack gap="4">
              <Heading level={2}>2. Pilih File & Aturan Import</Heading>
              <Stack direction="row" gap="4" align="end" wrap>
                <DropdownField
                  label="Mode Duplikat NIS"
                  name="duplicateMode"
                  options={DUPLICATE_MODE_OPTIONS}
                  value={duplicateMode}
                  onChange={(event) =>
                    setDuplicateMode(
                      event.target.value === "UPDATE" ? "UPDATE" : "SKIP",
                    )
                  }
                />
                <Switch
                  name="autoGeneratePassword"
                  checked={autoGeneratePassword}
                  onChange={setAutoGeneratePassword}
                  label="Buat password otomatis jika kolom password kosong (khusus akun baru)"
                />
              </Stack>

              <Divider />

              <Stack direction="row" gap="4" align="center" wrap>
                <UploadButton
                  accept=".xlsx"
                  label="Pilih File .xlsx"
                  onSelectFile={handleSelectFile}
                />
                <Text variant="mono" size="sm">
                  {selectedFile
                    ? `${selectedFile.name} (${Math.ceil(selectedFile.size / 1024)} KB)`
                    : "Belum ada file dipilih"}
                </Text>
              </Stack>

              <Stack direction="row" gap="3" justify="end">
                <ActionButton
                  disabled={isPreviewing || !selectedFile}
                  onClick={() => void handleRunPreview()}
                >
                  {isPreviewing ? "Memvalidasi File..." : "Validasi & Preview"}
                </ActionButton>
              </Stack>
            </Stack>
          </SurfaceCard>
        </Stack>
      ) : null}

      {step === "PREVIEW" && previewData ? (
        <Stack gap="6">
          <SurfaceCard>
            <Stack direction="row" justify="between" wrap gap="4">
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Total Baris
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.totalRows)}
                </Text>
              </Stack>
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Akun Baru
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.createCount)}
                </Text>
              </Stack>
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Diperbarui
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.updateCount)}
                </Text>
              </Stack>
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Dilewati
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.skipCount)}
                </Text>
              </Stack>
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Konflik Arsip
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.softDeletedConflictCount)}
                </Text>
              </Stack>
              <Stack gap="1">
                <Text variant="muted" size="xs">
                  Gagal Validasi
                </Text>
                <Text variant="mono" size="base">
                  {String(previewData.summary.errorCount)}
                </Text>
              </Stack>
            </Stack>
          </SurfaceCard>

          <ImportPreviewTableView rows={previewData.rows} />

          <Stack direction="row" gap="3" justify="end" wrap>
            <Button
              type="button"
              variant="outline"
              disabled={isCommitting}
              onClick={handleReset}
            >
              Kembali / Ganti File
            </Button>
            <ActionButton
              disabled={isCommitting || previewData.summary.validCount === 0}
              onClick={() => void handleCommitImport()}
            >
              {isCommitting
                ? "Memproses Import..."
                : `Proses Import (${previewData.summary.validCount} Valid)`}
            </ActionButton>
          </Stack>
        </Stack>
      ) : null}

      {step === "RESULT" && commitResult ? (
        <Stack gap="6">
          <SurfaceCard>
            <Stack gap="4">
              <Heading level={2}>Hasil Import Akun VPN</Heading>
              <Stack direction="row" justify="between" wrap gap="4">
                <Stack gap="1">
                  <Text variant="muted" size="xs">
                    Berhasil Dibuat
                  </Text>
                  <Text variant="mono" size="base">
                    {String(commitResult.summary.createdCount)}
                  </Text>
                </Stack>
                <Stack gap="1">
                  <Text variant="muted" size="xs">
                    Berhasil Diperbarui
                  </Text>
                  <Text variant="mono" size="base">
                    {String(commitResult.summary.updatedCount)}
                  </Text>
                </Stack>
                <Stack gap="1">
                  <Text variant="muted" size="xs">
                    Dilewati
                  </Text>
                  <Text variant="mono" size="base">
                    {String(commitResult.summary.skippedCount)}
                  </Text>
                </Stack>
                <Stack gap="1">
                  <Text variant="muted" size="xs">
                    Gagal / Konflik
                  </Text>
                  <Text variant="mono" size="base">
                    {String(
                      commitResult.summary.failedCount +
                        commitResult.summary.softDeletedConflictCount,
                    )}
                  </Text>
                </Stack>
              </Stack>

              {commitResult.generatedCredentials.length > 0 ? (
                <Text variant="error" size="xs">
                  Perhatian: Password sementara hanya ditampilkan di memori sesi
                  ini dan tidak disimpan di server. Segera unduh file kredensial
                  sebelum meninggalkan halaman.
                </Text>
              ) : null}

              <Stack direction="row" gap="3" wrap>
                {commitResult.failures.length > 0 ? (
                  <ActionButton
                    variant="secondary"
                    onClick={() => downloadFailuresCsv(commitResult.failures)}
                  >
                    Unduh Laporan Baris Gagal (.csv)
                  </ActionButton>
                ) : null}
                {commitResult.generatedCredentials.length > 0 ? (
                  <ActionButton
                    onClick={() =>
                      downloadCredentialsCsv(commitResult.generatedCredentials)
                    }
                  >
                    Unduh Kredensial Sementara (.csv)
                  </ActionButton>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    router.push("/dashboard/vpn-accounts");
                    router.refresh();
                  }}
                >
                  Kembali ke Daftar Akun VPN
                </Button>
              </Stack>
            </Stack>
          </SurfaceCard>
        </Stack>
      ) : null}
    </PageShell>
  );
}
