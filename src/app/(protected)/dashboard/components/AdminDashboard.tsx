"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  getActiveAccountRatioPercent,
  getPoolUtilizationTone,
} from "@/app/(protected)/dashboard/components/dashboardHelpers";
import { useDashboardSummary } from "@/app/(protected)/dashboard/components/useDashboardSummary";
import { ActionButton } from "@/shared-ui/components/ActionButton";
import { Heading } from "@/shared-ui/components/Heading";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Stack } from "@/shared-ui/components/Stack";
import { StatusBadge } from "@/shared-ui/components/StatusBadge";
import { SurfaceCard } from "@/shared-ui/components/SurfaceCard";
import { Text } from "@/shared-ui/components/Text";

const QUICK_LINKS = [
  {
    label: "Akun VPN Siswa",
    description:
      "Kelola akses VPN berdasarkan NIS, toggle status, dan reset password.",
    href: "/dashboard/vpn-accounts",
  },
  {
    label: "Grup VPN",
    description: "Atur grup akses RADIUS dan batas sesi simultan (1–5).",
    href: "/dashboard/vpn-groups",
  },
  {
    label: "Sesi Aktif",
    description: "Pantau koneksi radacct aktif dan tutup sesi yang macet.",
    href: "/dashboard/active-sessions",
  },
  {
    label: "Log Autentikasi",
    description: "Periksa riwayat Access-Accept dan Access-Reject FreeRADIUS.",
    href: "/dashboard/auth-logs",
  },
  {
    label: "Audit Log",
    description: "Telusuri jejak mutasi admin yang tercatat secara imutabel.",
    href: "/dashboard/audit-logs",
  },
] as const;

export function AdminDashboard() {
  const router = useRouter();
  const { summary, isLoading, error, fetchSummary } = useDashboardSummary();

  useEffect(() => {
    void fetchSummary();
  }, [fetchSummary]);

  const poolPercent = summary?.sessions.utilizationPercent ?? 0;
  const activeRatio = summary
    ? getActiveAccountRatioPercent(summary.accounts)
    : 0;

  return (
    <PageShell>
      <Stack direction="row" justify="between" align="center" wrap>
        <Stack gap="1">
          <Heading level={1}>Ringkasan VPN Siswa</Heading>
          <Text variant="muted">
            Status akun VPN siswa dan kapasitas sesi aktif SMP Negeri 29
            Jakarta.
          </Text>
        </Stack>
        <ActionButton variant="secondary" onClick={() => void fetchSummary()}>
          Muat Ulang
        </ActionButton>
      </Stack>

      {error ? (
        <SurfaceCard>
          <Text variant="error">{error}</Text>
        </SurfaceCard>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SurfaceCard className="min-h-[108px]">
          <Stack gap="2">
            <Text variant="muted" size="xs">
              Total Akun Siswa
            </Text>
            <Text variant="mono" size="base" className="text-2xl font-semibold">
              {isLoading ? "—" : String(summary?.accounts.total ?? 0)}
            </Text>
            <Text variant="muted" size="xs">
              {`${activeRatio}% dalam status aktif`}
            </Text>
          </Stack>
        </SurfaceCard>

        <SurfaceCard className="min-h-[108px]">
          <Stack gap="2">
            <Text variant="muted" size="xs">
              Akun Aktif / Nonaktif / Terjadwal
            </Text>
            <Stack direction="row" gap="2" wrap>
              <StatusBadge
                label={`Aktif: ${isLoading ? "—" : (summary?.accounts.active ?? 0)}`}
                tone="emerald"
              />
              <StatusBadge
                label={`Nonaktif: ${isLoading ? "—" : (summary?.accounts.inactive ?? 0)}`}
                tone="slate"
              />
              <StatusBadge
                label={`Terjadwal: ${isLoading ? "—" : (summary?.accounts.scheduled ?? 0)}`}
                tone="sky"
              />
            </Stack>
          </Stack>
        </SurfaceCard>

        <SurfaceCard className="min-h-[108px]">
          <Stack gap="2">
            <Text variant="muted" size="xs">
              Sesi Aktif & Utilisasi Pool (10.10.0.0/22)
            </Text>
            <Stack direction="row" justify="between" align="center" wrap>
              <Text
                variant="mono"
                size="base"
                className="text-2xl font-semibold"
              >
                {isLoading
                  ? "—"
                  : `${summary?.sessions.activeCount ?? 0} / ${summary?.sessions.poolCapacity ?? 1022}`}
              </Text>
              <StatusBadge
                label={`${poolPercent}%`}
                tone={getPoolUtilizationTone(poolPercent)}
              />
            </Stack>
          </Stack>
        </SurfaceCard>
      </div>

      <Stack gap="3">
        <Heading level={2}>Akses Cepat Operasional</Heading>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((link) => (
            <SurfaceCard key={link.href} className="min-h-[124px]">
              <Stack gap="3" justify="between" className="h-full">
                <Stack gap="1">
                  <Heading level={3}>{link.label}</Heading>
                  <Text variant="muted" size="xs">
                    {link.description}
                  </Text>
                </Stack>
                <ActionButton
                  variant="secondary"
                  size="sm"
                  onClick={() => router.push(link.href)}
                >
                  Buka
                </ActionButton>
              </Stack>
            </SurfaceCard>
          ))}
        </div>
      </Stack>
    </PageShell>
  );
}
