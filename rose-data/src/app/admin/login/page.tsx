import { Suspense } from "react";
import { connection } from "next/server";
import { AdminLoginClient } from "@/components/admin/AdminLoginClient";
import { getAdminBasePath } from "@/lib/admin-auth";

async function AdminLoginGate() {
  await connection();
  const basePath = getAdminBasePath();
  return <AdminLoginClient adminBasePath={basePath} />;
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh w-full items-center justify-center bg-[#FFF7F9] text-sm font-medium text-[#7A5965]">
          Loading Rose Data Admin...
        </div>
      }
    >
      <AdminLoginGate />
    </Suspense>
  );
}
