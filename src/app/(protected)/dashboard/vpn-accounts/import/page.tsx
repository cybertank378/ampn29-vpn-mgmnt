import type { Metadata } from "next";
import { ImportVpnAccountsSection } from "@/sections/vpn-accounts/pages/ImportVpnAccountsSection";

export const metadata: Metadata = {
  title: "Import Akun VPN Excel",
};

export default function ImportVpnAccountsPage() {
  return <ImportVpnAccountsSection />;
}
