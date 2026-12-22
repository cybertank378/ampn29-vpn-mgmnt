import { Suspense } from "react";
import { VpnAccountDetailSection } from "@/sections/vpn-accounts/pages/VpnAccountDetailSection";

async function VpnAccountDetailContent({
  params,
}: {
  readonly params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VpnAccountDetailSection id={id} />;
}

export default function VpnAccountDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <VpnAccountDetailContent params={props.params} />
    </Suspense>
  );
}
