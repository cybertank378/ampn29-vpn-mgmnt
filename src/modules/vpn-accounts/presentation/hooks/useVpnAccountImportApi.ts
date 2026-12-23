"use client";

import { useCallback, useRef, useState } from "react";
import type { BaseApiResponseDTO } from "@/core/base/BaseApiResponseDTO";
import type {
  VpnAccountGeneratedCredentialDTO,
  VpnAccountImportCommitResponseDTO,
  VpnAccountImportFailureDTO,
  VpnAccountImportPreviewResponseDTO,
  VpnImportDuplicateMode,
} from "@/modules/vpn-accounts/domain/dto/VpnAccountImportDTO";
import { sanitizeFormulaCell } from "@/modules/vpn-accounts/infrastructure/validators/vpnAccountImport.validator";
import { attachCsrfHeader } from "@/shared/lib/api/apiCsrf";

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
  const sanitized = sanitizeFormulaCell(String(value));
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

export function buildFailuresCsv(
  failures: readonly VpnAccountImportFailureDTO[],
): string {
  const header = [
    "Baris Excel",
    "NIS",
    "Nama Lengkap",
    "Grup VPN",
    "Alasan Gagal",
  ];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...failures.map((item) =>
      [
        item.rowNumber,
        item.username,
        item.fullName,
        item.groupName,
        item.reason,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

export function buildCredentialsCsv(
  credentials: readonly VpnAccountGeneratedCredentialDTO[],
): string {
  const header = [
    "Baris Excel",
    "NIS",
    "Nama Lengkap",
    "Grup VPN",
    "Password Sementara",
  ];
  const lines = [
    header.map(escapeCsvCell).join(","),
    ...credentials.map((item) =>
      [
        item.rowNumber,
        item.username,
        item.fullName,
        item.groupName,
        item.temporaryPassword,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];
  return `\uFEFF${lines.join("\r\n")}`;
}

export function useVpnAccountImportApi() {
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const downloadTemplate = useCallback(async (): Promise<void> => {
    setError(null);
    setIsDownloadingTemplate(true);
    try {
      const response = await fetch("/api/vpn-accounts/import/template", {
        method: "GET",
        credentials: "same-origin",
      });
      if (!response.ok) {
        throw new Error("Gagal mengunduh template Excel akun VPN");
      }
      const blob = await response.blob();
      triggerBlobDownload(blob, "template-import-akun-vpn-smpn29.xlsx");
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "Gagal mengunduh template Excel";
      setError(message);
      throw caught;
    } finally {
      setIsDownloadingTemplate(false);
    }
  }, []);

  const downloadSample = useCallback(async (): Promise<void> => {
    setError(null);
    try {
      const response = await fetch("/templates/sample-import-akun-vpn.xlsx", {
        method: "GET",
      });
      if (!response.ok) {
        throw new Error("Gagal mengunduh file contoh data Excel");
      }
      const blob = await response.blob();
      triggerBlobDownload(blob, "sample-import-akun-vpn.xlsx");
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "Gagal mengunduh file contoh data Excel";
      setError(message);
      throw caught;
    }
  }, []);

  const previewImport = useCallback(
    async (params: {
      readonly file: File;
      readonly duplicateMode: VpnImportDuplicateMode;
      readonly autoGeneratePassword: boolean;
    }): Promise<VpnAccountImportPreviewResponseDTO> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setError(null);
      setIsPreviewing(true);
      try {
        const formData = new FormData();
        formData.append("file", params.file);
        formData.append("duplicateMode", params.duplicateMode);
        formData.append(
          "autoGeneratePassword",
          params.autoGeneratePassword ? "true" : "false",
        );

        const headers = attachCsrfHeader("POST", new Headers());
        const response = await fetch("/api/vpn-accounts/import/preview", {
          method: "POST",
          credentials: "same-origin",
          headers,
          body: formData,
          signal: controller.signal,
        });

        const payload =
          (await response.json()) as BaseApiResponseDTO<VpnAccountImportPreviewResponseDTO>;
        if (!response.ok || !payload.success) {
          const message = !payload.success
            ? payload.error.message
            : "Gagal memvalidasi file Excel";
          throw new Error(message);
        }

        return payload.data;
      } catch (caught) {
        const message =
          caught instanceof Error
            ? caught.message
            : "Gagal memvalidasi file Excel";
        setError(message);
        throw caught;
      } finally {
        setIsPreviewing(false);
      }
    },
    [],
  );

  const commitImport = useCallback(
    async (params: {
      readonly file: File;
      readonly duplicateMode: VpnImportDuplicateMode;
      readonly autoGeneratePassword: boolean;
      readonly expectedFileSha256: string;
    }): Promise<VpnAccountImportCommitResponseDTO> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setError(null);
      setIsCommitting(true);
      try {
        const formData = new FormData();
        formData.append("file", params.file);
        formData.append("duplicateMode", params.duplicateMode);
        formData.append(
          "autoGeneratePassword",
          params.autoGeneratePassword ? "true" : "false",
        );
        formData.append("expectedFileSha256", params.expectedFileSha256);

        const headers = attachCsrfHeader("POST", new Headers());
        const response = await fetch("/api/vpn-accounts/import", {
          method: "POST",
          credentials: "same-origin",
          headers,
          body: formData,
          signal: controller.signal,
        });

        const payload =
          (await response.json()) as BaseApiResponseDTO<VpnAccountImportCommitResponseDTO>;
        if (!response.ok || !payload.success) {
          const message = !payload.success
            ? payload.error.message
            : "Gagal mengeksekusi import akun VPN";
          throw new Error(message);
        }

        return payload.data;
      } catch (caught) {
        const message =
          caught instanceof Error
            ? caught.message
            : "Gagal mengeksekusi import akun VPN";
        setError(message);
        throw caught;
      } finally {
        setIsCommitting(false);
      }
    },
    [],
  );

  const downloadFailuresCsv = useCallback(
    (failures: readonly VpnAccountImportFailureDTO[]) => {
      const csv = buildFailuresCsv(failures);
      triggerBlobDownload(
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
        "laporan-gagal-import-vpn.csv",
      );
    },
    [],
  );

  const downloadCredentialsCsv = useCallback(
    (credentials: readonly VpnAccountGeneratedCredentialDTO[]) => {
      const csv = buildCredentialsCsv(credentials);
      triggerBlobDownload(
        new Blob([csv], { type: "text/csv;charset=utf-8;" }),
        "kredensial-sementara-vpn-siswa.csv",
      );
    },
    [],
  );

  return {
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
  };
}
