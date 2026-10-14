import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Comipro",
    short_name: "Comipro",
    description: "Integrated digital and field services platform.",
    start_url: "/",
    display: "standalone",
    background_color: "#0f1116",
    theme_color: "#16a34a",
    icons: [
      {
        src: "/brand/comipro-official.png",
        sizes: "500x500",
        type: "image/png",
      },
    ],
  };
}
