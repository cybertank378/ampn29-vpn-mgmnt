"use client";

import { VpnAccountDetailView } from "@/sections/vpn-accounts/organisms/VpnAccountDetailView";

export interface VpnAccountDetailSectionProps {
  readonly id: string;
}

export function VpnAccountDetailSection({ id }: VpnAccountDetailSectionProps) {
  return <VpnAccountDetailView id={id} />;
}
