"use client";

import { EditVpnAccountView } from "@/sections/vpn-accounts/organisms/EditVpnAccountView";

export interface EditVpnAccountSectionProps {
  readonly id: string;
}

export function EditVpnAccountSection({ id }: EditVpnAccountSectionProps) {
  return <EditVpnAccountView id={id} />;
}
