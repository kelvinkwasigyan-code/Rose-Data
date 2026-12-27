import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rose Data — Instant Ghana Data Bundles",
  description:
    "Effortless, instant MTN, Telecel, and AT data bundles in Ghana. Pay seamlessly with MoMo or Paystack and track every order live.",
  openGraph: {
    title: "Rose Data — Instant Ghana Data Bundles",
    description:
      "Effortless, instant MTN, Telecel, and AT data bundles in Ghana. Pay seamlessly with MoMo or Paystack.",
    type: "website",
    siteName: "Rose Data",
  },
  twitter: {
    card: "summary_large_image",
    title: "Rose Data — Instant Ghana Data Bundles",
    description:
      "Effortless, instant MTN, Telecel, and AT data bundles in Ghana. Pay seamlessly with MoMo or Paystack.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFF7F9] text-[#2E1A22] overflow-x-hidden selection:bg-[#D64572]/15 selection:text-[#2E1A22]">
        {children}
      </body>
    </html>
  );
}
