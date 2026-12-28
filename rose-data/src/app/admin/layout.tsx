import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rose Data Operations — Admin Console",
  description: "Protected operations console for Rose Data.",
  manifest: "/admin-manifest.json",
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
