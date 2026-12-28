import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rose Data",
    short_name: "Rose Data",
    description: "Fast, pretty data bundles for MTN, Telecel & AT.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#D64572",
    orientation: "portrait",
    icons: [
      {
        src: "/rose-storefront-app-logo.jpg",
        sizes: "192x192",
        type: "image/jpeg",
        purpose: "any",
      },
      {
        src: "/rose-storefront-app-logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
        purpose: "maskable",
      },
    ],
  };
}
