import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { postImages } from "@/lib/media";

/*
 * Finds the uploaded images that go away when something is deleted: its own,
 * and those of the comments the database deletes with it. Read them before
 * deleting, then hand them to removeMedia (lib/media.ts).
 */

type WithImages = { attachment: string | null; attachments: string[] };

const urlsOf = (comments: WithImages[]) =>
  comments.flatMap(({ attachment, attachments }) => (attachment ? [attachment, ...attachments] : attachments));

class MediaService {
  /** Of every comment under some content, replies included. */
  private async under(where: Prisma.CommentWhereInput) {
    const comments = await prisma.comment.findMany({
      where: { AND: [where, { OR: [{ attachment: { not: null } }, { attachments: { isEmpty: false } }] }] },
      select: { attachment: true, attachments: true },
    });
    return urlsOf(comments);
  }

  /** Of one comment or all of a user's, and of the replies to them. */
  async ofComments(by: { id: string } | { userId: string }) {
    const match = "id" in by ? Prisma.sql`id = ${by.id}` : Prisma.sql`"userId" = ${by.userId}`;
    return urlsOf(
      await prisma.$queryRaw<WithImages[]>`
        WITH RECURSIVE gone AS (
          SELECT id, attachment, attachments FROM "Comment" WHERE ${match}
          UNION
          SELECT reply.id, reply.attachment, reply.attachments
          FROM "Comment" reply JOIN gone ON reply."replyTo" = gone.id
        )
        SELECT attachment, attachments FROM gone`,
    );
  }

  /** Of blog posts and comic thoughts. */
  async ofPosts(where: Prisma.PostWhereInput) {
    const [posts, comments] = await Promise.all([
      prisma.post.findMany({ where, select: { attachments: true, content: true, comicId: true } }),
      this.under({ post: where }),
    ]);
    // A thought is plain text, so only blog posts have images in their content
    const own = posts.flatMap((post) => (post.comicId ? post.attachments : postImages(post.content)));
    return [...own, ...comments];
  }

  ofReviews(where: Prisma.ReviewWhereInput) {
    return this.under({ review: where });
  }

  async ofRoadmaps(where: Prisma.RoadmapWhereInput) {
    const [roadmaps, comments] = await Promise.all([
      prisma.roadmap.findMany({ where, select: { image: true } }),
      this.under({ roadmap: where }),
    ]);
    return [...roadmaps.flatMap(({ image }) => image ?? []), ...comments];
  }

  async ofLists(where: Prisma.ListWhereInput) {
    const [lists, comments] = await Promise.all([
      prisma.list.findMany({ where, select: { image: true } }),
      this.under({ list: where }),
    ]);
    return [...lists.flatMap(({ image }) => image ?? []), ...comments];
  }

  /** Everything that goes away with an account. */
  async ofUser(userId: string) {
    const found = await Promise.all([
      this.ofPosts({ userId }),
      this.ofReviews({ userId }),
      this.ofRoadmaps({ createdBy: userId }),
      this.ofLists({ createdBy: userId }),
      this.ofComments({ userId }),
    ]);
    return found.flat();
  }

  /**
   * The given images that a blog post still shows. Writers choose the HTML of
   * their posts, so one can show an image that was uploaded for another.
   */
  async inPosts(urls: string[]) {
    const images = urls.filter((url) => url.includes("/post-images/"));
    if (!images.length) return [];
    const posts = await prisma.post.findMany({
      // The end of a file's name has the time of its upload, which is enough to find it
      where: { OR: images.map((url) => ({ content: { contains: url.slice(url.lastIndexOf("-") + 1) } })) },
      select: { content: true },
    });
    const shown = new Set(posts.flatMap((post) => postImages(post.content)));
    return images.filter((url) => shown.has(url));
  }

  /** The given images that are still the cover of a release or a comic. */
  async onCovers(urls: string[]) {
    const [releases, comics] = await Promise.all([
      prisma.release.findMany({ where: { coverImage: { in: urls } }, select: { coverImage: true } }),
      prisma.comic.findMany({ where: { image: { in: urls } }, select: { image: true } }),
    ]);
    return [...releases.map((r) => r.coverImage), ...comics.map((c) => c.image)].filter((url) => url !== null);
  }
}

export const mediaService = new MediaService();
