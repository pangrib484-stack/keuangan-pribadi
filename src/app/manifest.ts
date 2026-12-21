import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Keuangan pribadi",
    short_name: "Keuangan",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5fb",
    theme_color: "#4f46e5",
    icons: [{ src: "/icon", sizes: "512x512", type: "image/png" }],
  };
}
