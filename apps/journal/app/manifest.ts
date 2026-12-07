import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Journal",
    short_name: "Journal",
    description: "A quiet place to write.",
    start_url: "/entries",
    display: "standalone",
    background_color: "#131211",
    theme_color: "#131211",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
