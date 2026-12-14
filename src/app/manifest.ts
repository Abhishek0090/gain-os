import type { MetadataRoute } from "next";
import { HOME_ROUTE } from "@/lib/routes";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GainOS",
    short_name: "GainOS",
    description: "Track meals, protein, weight, workouts and food spending for steady weight gain.",
    start_url: HOME_ROUTE,
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#f8fafc",
    categories: ["health", "fitness", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Food diary", short_name: "Diary", url: "/diary", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Weight", url: "/weight", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Workouts", url: "/workouts", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
