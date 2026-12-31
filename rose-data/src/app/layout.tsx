import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { SplashScreen } from "@/components/SplashScreen";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#160C11" },
  ],
};

export const metadata: Metadata = {
  title: "Rose Data",
  description: "Fast, pretty data bundles for MTN, Telecel & AT.",
  icons: {
    icon: "/rose-storefront-app-logo.jpg",
    apple: "/rose-storefront-app-logo.jpg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rose Data",
  },
  openGraph: {
    title: "Rose Data",
    description: "Fast, pretty data bundles for MTN, Telecel & AT.",
    type: "website",
    siteName: "Rose Data",
    images: ["/rose-logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rose Data",
    description: "Fast, pretty data bundles for MTN, Telecel & AT.",
    images: ["/rose-logo.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${playfair.variable} ${plusJakarta.variable}`}>
      <body className="font-sans bg-[var(--bg-blush)] text-[var(--plum-text)] antialiased overflow-x-clip transition-colors duration-200">
        <SplashScreen />
        {children}
        <Script src="/chat-widget.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
