import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminBasePath, getAdminSession } from "@/lib/admin-auth";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const basePath = getAdminBasePath();
  const session = await getAdminSession();
  if (!session.authenticated) {
    redirect(`${basePath}/login`);
  }
  return (
    <AdminShell actorEmail={session.actorEmail} basePath={basePath}>
      {children}
    </AdminShell>
  );
}

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh w-full items-center justify-center bg-[#FFF7F9] text-sm font-medium text-[#7A5965]">
          Loading Rose Data Admin...
        </div>
      }
    >
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}