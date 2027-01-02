import "server-only";
import { after } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { r2 } from "./r2Client";

/*
 * Deleting uploaded images from the R2 bucket, once what showed them is gone.
 * services/media.service.ts finds the images of a post, a comment and so on.
 */

/** Folders of images that belong to one thing and go away with it. */
const FOLDERS = ["comment-images", "lists", "post-images", "release-covers", "roadmaps", "thoughts"];

/** Files deleted at the same time. Banning someone can remove hundreds. */
const BATCH = 20;

/**
 * Development uses the same bucket as the live site, so only production deletes
 * files. R2_DELETE_MEDIA=true turns it on elsewhere, for a bucket of your own.
 */
const canDelete = process.env.NODE_ENV === "production" || process.env.R2_DELETE_MEDIA === "true";

/** A file's key in the bucket, or null for images that aren't ours to delete. */
function keyOf(url: string) {
  const base = `${process.env.R2_PUBLIC_URL}/`;
  if (!process.env.R2_PUBLIC_URL || !url.startsWith(base)) return null;
  const key = url.slice(base.length);
  return FOLDERS.includes(key.split("/")[0]) ? key : null;
}

/** The images uploaded for a blog post, from its HTML. Links to other images are left out. */
export function postImages(html: string) {
  const base = `${process.env.R2_PUBLIC_URL}/post-images/`;
  return [...html.matchAll(/\ssrc=(?:"([^"]*)"|'([^']*)')/gi)]
    .map((match) => (match[1] ?? match[2]).replace(/&amp;/g, "&"))
    .filter((url) => url.startsWith(base));
}

/**
 * Deletes images after the response is sent. Call it once the rows that showed
 * them are gone. `stillUsed` picks out the ones something else shows too. A file
 * that can't be deleted is logged: what the reader asked for has worked by then.
 */
export function removeMedia(urls: string[], stillUsed?: (urls: string[]) => Promise<string[]>) {
  const ours = [...new Set(urls)].filter(keyOf);
  if (!ours.length) return;

  after(async () => {
    try {
      const used = new Set(await stillUsed?.(ours));
      const keys = ours.filter((url) => !used.has(url)).map((url) => keyOf(url)!);
      if (!canDelete) {
        if (keys.length) console.log("Not production, so these images stay in R2:", keys);
        return;
      }
      for (let i = 0; i < keys.length; i += BATCH) {
        await Promise.all(
          keys.slice(i, i + BATCH).map((Key) =>
            r2
              .send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME!, Key }))
              .catch((error) => console.error(`Couldn't delete ${Key} from R2:`, error)),
          ),
        );
      }
    } catch (error) {
      console.error("Couldn't delete images from R2:", ours, error);
    }
  });
}
