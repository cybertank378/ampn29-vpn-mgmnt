import { Suspense } from "react";
import { EditVpnAccountSection } from "@/sections/vpn-accounts/pages/EditVpnAccountSection";

async function EditVpnAccountContent({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditVpnAccountSection id={id} />;
}

export default function EditVpnAccountPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <EditVpnAccountContent params={props.params} />
    </Suspense>
  );
}
