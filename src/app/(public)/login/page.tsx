import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginSection } from "@/sections/auth/pages/LoginSection";
import { PageShell } from "@/shared-ui/components/PageShell";
import { Text } from "@/shared-ui/components/Text";

export const metadata: Metadata = {
  title: "Masuk Admin — SMPN 29 VPN Management",
  description:
    "Halaman masuk admin pengelola akses VPN siswa SMP Negeri 29 Jakarta.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <PageShell className="flex items-center justify-center">
          <Text variant="muted">Memuat halaman login...</Text>
        </PageShell>
      }
    >
      <LoginSection />
    </Suspense>
  );
}
