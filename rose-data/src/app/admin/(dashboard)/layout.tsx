import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminPinLockScreen } from "@/components/admin/AdminPinLockScreen";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  getAdminBasePath,
  getAdminSession,
  hasValidAdminTokenIgnoringIdle,
} from "@/lib/admin-auth";
import { getStoreSettings } from "@/lib/admin-store";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const basePath = getAdminBasePath();
  const [session, settings] = await Promise.all([
    getAdminSession(),
    getStoreSettings(),
  ]);
  const hasPinConfigured = Boolean(settings.adminPinHash);

  if (!session.authenticated) {
    if (hasPinConfigured) {
      const tokenCheck = await hasValidAdminTokenIgnoringIdle();
      if (tokenCheck.valid) {
        return (
          <AdminPinLockScreen
            actorEmail={tokenCheck.actorEmail}
            basePath={basePath}
          />
        );
      }
    }
    redirect(`${basePath}/login`);
  }

  return (
    <AdminShell
      actorEmail={session.actorEmail}
      basePath={basePath}
      hasPinConfigured={hasPinConfigured}
    >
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