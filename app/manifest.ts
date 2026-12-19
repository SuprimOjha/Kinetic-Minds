import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kinetic Trace",
    short_name: "Kinetic Trace",
    description: "Community environmental evidence and accountability for Nepal.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f9f8",
    theme_color: "#101c18",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
