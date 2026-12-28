import type { Metadata } from "next";
import { RoseDataStorefront } from "@/components/RoseDataStorefront";

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
};

export default function Home() {
  return <RoseDataStorefront />;
}