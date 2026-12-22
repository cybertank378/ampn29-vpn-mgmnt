import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type React from "react";

import AppToastProvider from "@/libs/providers/AppToastProvider";
import "@/styles/globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const APP_NAME = "SMPN 29 VPN Management";
const BASE_URL =
  process.env.APP_URL?.trim() || "https://vpn-admin.smpn29jkt.sch.id";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description:
    "Panel administrasi akses VPN IKEv2 siswa berbasis NIS — SMP Negeri 29 Jakarta.",
  keywords: [
    "vpn sekolah",
    "smpn 29 jakarta",
    "manajemen vpn siswa",
    "ikev2 radius",
    "ujian cbt",
  ],
  authors: [{ name: "Tim IT SMP Negeri 29 Jakarta" }],
  creator: "SMP Negeri 29 Jakarta",
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: APP_NAME,
    url: BASE_URL,
    title: APP_NAME,
    description:
      "Sistem pengelolaan akses VPN siswa SMP Negeri 29 Jakarta berbasis NIS dan FreeRADIUS.",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_NAME,
    description: "Panel administrasi VPN siswa SMP Negeri 29 Jakarta.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

type RootLayoutProps = Readonly<{
  children: React.ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body
        className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} bg-background text-foreground antialiased`}
      >
        <AppToastProvider>{children}</AppToastProvider>
      </body>
    </html>
  );
}
