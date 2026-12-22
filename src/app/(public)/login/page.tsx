import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginSection } from "@/sections/auth/pages/LoginSection";

export const metadata: Metadata = {
  title: "Masuk Admin",
};

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginSection />
    </Suspense>
  );
}
