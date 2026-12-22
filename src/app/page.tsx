import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getEnv } from "@/core/env";
import { ACCESS_TOKEN_COOKIE } from "@/security/cookieConfig";
import { verifyAccessToken } from "@/security/tokenService";

async function RootRedirect() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!token) {
    redirect("/login");
  }

  let hasValidSession = false;
  try {
    const env = getEnv();
    const user = await verifyAccessToken(token, env.JWT_ACCESS_SECRET);
    hasValidSession = user !== null;
  } catch {
    hasValidSession = false;
  }

  redirect(hasValidSession ? "/dashboard" : "/login");
  return null;
}

export default function RootPage() {
  return (
    <Suspense fallback={null}>
      <RootRedirect />
    </Suspense>
  );
}
