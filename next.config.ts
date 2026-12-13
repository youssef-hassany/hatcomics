import type { NextConfig } from "next";

// Studio's reading music lives in R2 under studio-music/ (scripts/upload-studio-music.mjs).
// Derived from the existing R2_PUBLIC_URL at build time, so no extra variable is needed.
const studioMusicUrl =
  process.env.NEXT_PUBLIC_STUDIO_MUSIC_URL ||
  (process.env.R2_PUBLIC_URL ? `${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/studio-music` : "");

const nextConfig: NextConfig = {
  env: { STUDIO_MUSIC_URL: studioMusicUrl },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.clerk.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "images.clerk.dev",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "*.clerk.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "pub-f34b4d53fd6f497180254197682d3a25.r2.dev",
      },
      {
        protocol: "https",
        hostname: "comicvine.gamespot.com",
      },
    ],
  },
};

export default nextConfig;
