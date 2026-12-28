import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Rose Data Operations — Admin Console",
  description: "Protected operations console for Rose Data.",
  manifest: "/admin-manifest.json",
  icons: {
    icon: "/rose-admin-logo.jpg",
    apple: "/rose-admin-logo.jpg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rose Ops",
  },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
