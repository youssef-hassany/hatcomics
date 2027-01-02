import type { NextConfig } from "next";

// Studio's reading music lives in R2 under studio-music/ (scripts/upload-studio-music.mjs).
// Derived from the existing R2_PUBLIC_URL at build time, so no extra variable is needed.
const studioMusicUrl =
  process.env.NEXT_PUBLIC_STUDIO_MUSIC_URL ||
  (process.env.R2_PUBLIC_URL ? `${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/studio-music` : "");

const nextConfig: NextConfig = {
  env: { STUDIO_MUSIC_URL: studioMusicUrl },
  // Because of middleware.ts, Next cuts request bodies off at 10 MB unless told
  // otherwise. A comic thought can have ten images of 10 MB (constants/media.ts).
  experimental: { middlewareClientMaxBodySize: "110mb" },
  // Comic thoughts used to be called "book club". A new Book Club feature will
  // want these addresses, so only links to a single old thought (by its id) are
  // permanent: browsers remember permanent redirects. Drop the others then.
  async redirects() {
    return [
      { source: "/book-club/:id(c[a-z0-9]{24})", destination: "/comic-thoughts/:id", permanent: true },
      { source: "/book-club", destination: "/comic-thoughts", permanent: false },
      { source: "/comics/:id/book-club", destination: "/comics/:id/comic-thoughts", permanent: false },
    ];
  },
  // The mobile app still calls the old API addresses.
  async rewrites() {
    return [
      { source: "/api/book-club/:path*", destination: "/api/comic-thoughts/:path*" },
      { source: "/api/comics/:id/book-club", destination: "/api/comics/:id/comic-thoughts" },
    ];
  },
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
