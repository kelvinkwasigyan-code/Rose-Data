import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AdminPinLockScreen } from "@/components/admin/AdminPinLockScreen";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  ADMIN_IDLE_TIMEOUT_MS,
  ADMIN_PIN_IDLE_TIMEOUT_MS,
  getAdminBasePath,
  getAdminSession,
  hasValidAdminTokenIgnoringIdle,
} from "@/lib/admin-auth";
import { getStoreSettings } from "@/lib/admin-store";

async function AdminAuthGate({ children }: { children: React.ReactNode }) {
  await connection();
  const basePath = getAdminBasePath();
  const settings = await getStoreSettings();
  const hasPinConfigured = Boolean(settings.adminPinHash);
  const session = await getAdminSession(
    hasPinConfigured ? ADMIN_PIN_IDLE_TIMEOUT_MS : ADMIN_IDLE_TIMEOUT_MS
  );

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