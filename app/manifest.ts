import type { MetadataRoute } from "next";

// Lets the site be added to the home screen. iOS only allows Web Push for
// sites opened from the home screen, so this is required for push on iPhone.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HatComics - هات كوميكس",
    short_name: "HatComics",
    description: "Comic book reviews, lists, roadmaps and comic thoughts.",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    background_color: "#101014",
    theme_color: "#101014",
    icons: [
      { src: "/hatcomics.png", sizes: "1024x1024", type: "image/png" },
    ],
  };
}
