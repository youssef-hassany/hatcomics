// Uploads Studio's reading-music tracks to R2 under studio-music/ and makes
// sure the bucket's CORS rules let the site play them through Web Audio
// (the reader's volume and crossfades need CORS for audio on another origin).
//
//   npx dotenv -e .env -- node scripts/upload-studio-music.mjs <folder of .m4a files>
//
// Track ids in lib/studio/music.ts must match the file names (five-armies.m4a).
// Existing CORS rules are kept; a Studio rule is added only if it's missing.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  GetBucketCorsCommand,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const PREFIX = "studio-music";
const ORIGINS = ["https://hat-comics.com", "https://www.hat-comics.com", "http://localhost:3000"];

const folder = process.argv[2];
if (!folder) {
  console.error("Usage: node scripts/upload-studio-music.mjs <folder of .m4a files>");
  process.exit(1);
}
const { R2_CLIENT_API, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL } = process.env;
if (!R2_CLIENT_API || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
  console.error("Missing R2_* variables. Run it through dotenv: npx dotenv -e .env -- node ...");
  process.exit(1);
}

const r2 = new S3Client({
  region: "auto",
  endpoint: R2_CLIENT_API,
  credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
});

// 1. CORS: keep whatever is there, add the Studio rule if no rule covers it.
let rules = [];
try {
  rules = (await r2.send(new GetBucketCorsCommand({ Bucket: R2_BUCKET_NAME }))).CORSRules ?? [];
} catch (e) {
  if (e.name !== "NoSuchCORSConfiguration") throw e;
}
const covered = rules.some(
  (r) => ORIGINS.every((o) => r.AllowedOrigins?.includes(o)) && r.AllowedMethods?.includes("GET")
);
if (covered) {
  console.log("CORS: already allows the site.");
} else {
  rules.push({
    AllowedOrigins: ORIGINS,
    AllowedMethods: ["GET", "HEAD"],
    AllowedHeaders: ["*"],
    ExposeHeaders: ["Content-Length", "Content-Range", "Accept-Ranges"],
    MaxAgeSeconds: 86400,
  });
  await r2.send(new PutBucketCorsCommand({ Bucket: R2_BUCKET_NAME, CORSConfiguration: { CORSRules: rules } }));
  console.log(`CORS: added a rule for ${ORIGINS.join(", ")} (${rules.length} rule(s) in total).`);
}

// 2. Tracks.
const files = readdirSync(folder).filter((f) => f.endsWith(".m4a"));
if (files.length === 0) {
  console.error(`No .m4a files in ${folder}`);
  process.exit(1);
}
for (const file of files) {
  const key = `${PREFIX}/${file}`;
  await r2.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME,
      Key: key,
      Body: readFileSync(join(folder, file)),
      ContentType: "audio/mp4",
      // Files are replaced in place when a track changes, so cache for a month, not forever.
      CacheControl: "public, max-age=2592000",
    })
  );
  console.log(`Uploaded ${R2_PUBLIC_URL ?? ""}/${key}`);
}
