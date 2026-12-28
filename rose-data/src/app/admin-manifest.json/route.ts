import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getAdminBasePath } from "@/lib/admin-auth";

export async function GET() {
  await connection();
  const basePath = getAdminBasePath();

  return NextResponse.json(
    {
      name: "Rose Data Operations",
      short_name: "Rose Ops",
      description: "Rose Data Admin & Fulfillment Operations Console",
      id: basePath,
      start_url: basePath,
      scope: basePath,
      display: "standalone",
      background_color: "#FFF7F9",
      theme_color: "#D64572",
      icons: [
        {
          src: "/rose-admin-logo.jpg",
          sizes: "192x192",
          type: "image/jpeg",
          purpose: "any",
        },
        {
          src: "/rose-admin-logo.jpg",
          sizes: "512x512",
          type: "image/jpeg",
          purpose: "maskable",
        },
      ],
    },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }
  );
}
