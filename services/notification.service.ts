import { prisma } from "@/lib/db";
import { NotificationType, EntityType, BroadcastType } from "@prisma/client";
import { sendPush } from "@/lib/push";

const NOTIFICATION_MAX_AGE_DAYS = 30;

export class NotificationService {
  // Individual notification methods
  async createLikeNotification(
    recipientId: string,
    actorId: string,
    entityType: EntityType,
    entityId: string,
    url: string,
  ) {
    if (recipientId === actorId) return; // Don't notify yourself

    let type: NotificationType;
    switch (entityType) {
      case EntityType.POST:
        type = NotificationType.LIKE_POST;
        break;
      case EntityType.COMMENT:
        type = NotificationType.LIKE_COMMENT;
        break;
      case EntityType.REVIEW:
        type = NotificationType.LIKE_REVIEW;
        break;
      case EntityType.ROADMAP:
        type = NotificationType.LIKE_ROADMAP;
        break;
      case EntityType.LIST:
        type = NotificationType.LIKE_LIST;
        break;
      default:
        type = NotificationType.LIKE_POST;
    }

    const batchKey = `${type.toLowerCase()}_${entityId}`;

    // Count everyone else who likes it now, so the text matches the like count
    // people see. The owner's own like is left out.
    const others = await prisma.like.count({
      where: {
        [`${entityType.toLowerCase()}Id`]: entityId,
        userId: { notIn: [actorId, recipientId] },
      },
    });

    await this.createOrUpdateBatchedNotification({
      recipientId,
      actorId,
      type,
      entityType,
      entityId,
      batchKey,
      message: this.withOthers(others, this.generateLikeMessage(entityType)),
      url,
    });
  }

  async createCommentNotification(
    recipientId: string,
    actorId: string,
    entityType: EntityType,
    entityId: string,
    url: string,
  ) {
    if (recipientId === actorId) return;

    let type: NotificationType;
    switch (entityType) {
      case EntityType.POST:
        type = NotificationType.COMMENT_POST;
        break;
      case EntityType.REVIEW:
        type = NotificationType.COMMENT_REVIEW;
        break;
      case EntityType.ROADMAP:
        type = NotificationType.COMMENT_ROADMAP;
        break;
      case EntityType.LIST:
        type = NotificationType.COMMENT_LIST;
        break;
      default:
        type = NotificationType.COMMENT_POST;
    }

    const batchKey = `comment_${entityType.toLowerCase()}_${entityId}`;

    // Count the other people who commented, however many comments each wrote.
    // Replies are left out: they notify the person replied to instead.
    const others = await prisma.comment.findMany({
      where: {
        [`${entityType.toLowerCase()}Id`]: entityId,
        replyTo: null,
        userId: { notIn: [actorId, recipientId] },
      },
      distinct: ["userId"],
      select: { userId: true },
    });

    await this.createOrUpdateBatchedNotification({
      recipientId,
      actorId,
      type,
      entityType,
      entityId,
      batchKey,
      message: this.withOthers(
        others.length,
        `commented on your ${entityType.toLowerCase()}`,
      ),
      url: url,
    });
  }

  async createReplyNotification(
    recipientId: string,
    actorId: string,
    commentId: string,
    replyId: string,
    url: string,
  ) {
    if (recipientId === actorId) return;

    // Don't batch replies - they're usually more personal
    await prisma.userNotification.create({
      data: {
        recipientId,
        actorId,
        type: NotificationType.REPLY_COMMENT,
        entityType: EntityType.COMMENT,
        entityId: replyId,
        message: "replied to your comment",
        url,
      },
    });

    this.pushToRecipient(recipientId, actorId, "replied to your comment", url);
  }

  // Batched notification logic
  private async createOrUpdateBatchedNotification(data: {
    recipientId: string;
    actorId: string;
    type: NotificationType;
    entityType: EntityType;
    entityId: string;
    batchKey: string;
    message: string;
    url?: string;
  }) {
    const BATCH_WINDOW_MINUTES = 60; // Group actions within 1 hour
    const cutoffTime = new Date(Date.now() - BATCH_WINDOW_MINUTES * 60 * 1000);

    // Try to find existing notification to batch with
    const existingNotification = await prisma.userNotification.findFirst({
      where: {
        recipientId: data.recipientId,
        batchKey: data.batchKey,
        createdAt: { gte: cutoffTime },
        readAt: null, // Only batch unread notifications
      },
      include: {
        actor: { select: { id: true, username: true } },
      },
    });

    if (existingNotification) {
      // Update existing notification with new count and actor
      await prisma.userNotification.update({
        where: { id: existingNotification.id },
        data: {
          actorId: data.actorId, // Most recent actor becomes primary
          batchCount: { increment: 1 },
          lastBatchedAt: new Date(),
          message: data.message,
        },
      });
    } else {
      // Create new notification
      await prisma.userNotification.create({
        data: {
          recipientId: data.recipientId,
          actorId: data.actorId,
          type: data.type,
          entityType: data.entityType,
          entityId: data.entityId,
          batchKey: data.batchKey,
          message: data.message,
          url: data.url,
        },
      });

      // Push only when the notification is new; later likes/comments that
      // fold into it would otherwise buzz the phone for every action.
      this.pushToRecipient(
        data.recipientId,
        data.actorId,
        data.message,
        data.url,
        data.batchKey,
      );
    }
  }

  // Push helpers (fire-and-forget: they never delay or fail the request)
  private pushToRecipient(
    recipientId: string,
    actorId: string,
    message: string,
    url?: string,
    tag?: string,
  ) {
    prisma.user
      .findUnique({ where: { id: actorId }, select: { username: true } })
      .then((actor) =>
        sendPush([recipientId], {
          title: "HatComics",
          body: `${actor?.username ?? "Someone"} ${message}`,
          url,
          tag,
        }),
      )
      .catch((error) => console.error("Push notification failed:", error));
  }

  private pushToFollowers(authorId: string, what: string, url: string) {
    Promise.all([
      prisma.user.findUnique({
        where: { id: authorId },
        select: { username: true },
      }),
      prisma.follow.findMany({
        where: { followingId: authorId },
        select: { followerId: true },
      }),
    ])
      .then(([author, follows]) =>
        sendPush(
          follows.map((f) => f.followerId),
          {
            title: "HatComics",
            body: `${author?.username ?? "Someone you follow"} published a new ${what}`,
            url,
          },
        ),
      )
      .catch((error) => console.error("Push notification failed:", error));
  }

  // Broadcast notification methods
  async notifyFollowersOfNewPost(
    authorId: string,
    postId: string,
    url: string,
  ) {
    await prisma.broadcastNotification.create({
      data: {
        title: "New post from someone you follow",
        content: `Check out the latest post!`,
        type: BroadcastType.FOLLOWER_POST,
        targetCriteria: {
          type: "followers",
          userId: authorId,
          entityId: postId,
        },
        url: url ? url : `/posts/${postId}`,
      },
    });

    this.pushToFollowers(authorId, "post", url ? url : `/posts/${postId}`);
  }

  async notifyFollowersOfNewReview(
    authorId: string,
    reviewId: string,
    url: string,
  ) {
    await prisma.broadcastNotification.create({
      data: {
        title: "New review from someone you follow",
        content: `Check out the latest review!`,
        type: BroadcastType.FOLLOWER_REVIEW,
        targetCriteria: {
          type: "followers",
          userId: authorId,
          entityId: reviewId,
        },
        url: url ? url : `/reviews/${reviewId}`,
      },
    });

    this.pushToFollowers(authorId, "review", url ? url : `/reviews/${reviewId}`);
  }

  async notifyFollowersOfNewRoadmap(
    authorId: string,
    roadmapId: string,
    url: string,
  ) {
    await prisma.broadcastNotification.create({
      data: {
        title: "New roadmap from someone you follow",
        content: `Check out the latest roadmap!`,
        type: BroadcastType.FOLLOWER_ROADMAP,
        targetCriteria: {
          type: "followers",
          userId: authorId,
          entityId: roadmapId,
        },
        url: url ? url : `/roadmaps/${roadmapId}`,
      },
    });

    this.pushToFollowers(authorId, "roadmap", url ? url : `/roadmaps/${roadmapId}`);
  }

  async notifyFollowersOfNewList(
    authorId: string,
    listId: string,
    url: string | undefined,
  ) {
    await prisma.broadcastNotification.create({
      data: {
        title: "New list from someone you follow",
        content: `Check out the latest list!`,
        type: BroadcastType.FOLLOWER_LIST,
        targetCriteria: {
          type: "followers",
          userId: authorId,
          entityId: listId,
        },
        url: url ? url : `/lists/${listId}`,
      },
    });

    this.pushToFollowers(authorId, "list", url ? url : `/lists/${listId}`);
  }

  async createAdminAnnouncement(title: string, content: string, url: string) {
    await prisma.broadcastNotification.create({
      data: {
        title,
        content,
        type: BroadcastType.ADMIN_ANNOUNCEMENT,
        targetCriteria: { type: "all" },
        url,
      },
    });

    sendPush("all", { title, body: content, url });
  }

  // Get user notifications with batching info
  async getUserNotifications(userId: string, limit: number = 20) {
    console.log(limit);

    const individualNotifications = await prisma.userNotification.findMany({
      where: { recipientId: userId },
      include: {
        actor: {
          select: {
            id: true,
            username: true,
            photo: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      // take: limit,
    });

    // Get broadcast notifications the user should see
    const allBroadcasts = await prisma.broadcastNotification.findMany({
      where: {
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      include: {
        reads: {
          where: { userId },
        },
      },
      orderBy: { createdAt: "desc" },
      // take: limit,
    });

    // Filter broadcasts based on target criteria
    const followedSince = await this.getFollowedSince(userId);
    const relevantBroadcasts = allBroadcasts.filter((broadcast) =>
      this.isBroadcastRelevant(broadcast, followedSince),
    );

    return {
      individual: individualNotifications.map(
        this.formatIndividualNotification,
      ),
      broadcast: relevantBroadcasts.map((b) => ({
        ...b,
        isRead: b.reads.length > 0,
      })),
    };
  }

  async getUnreadCount(userId: string): Promise<number> {
    const [individualCount, unreadBroadcastIds] = await Promise.all([
      prisma.userNotification.count({
        where: { recipientId: userId, readAt: null },
      }),
      this.getUnreadBroadcastIds(userId),
    ]);
    return individualCount + unreadBroadcastIds.length;
  }

  async markNotificationAsRead(userId: string, notificationId: string) {
    await prisma.userNotification.updateMany({
      where: {
        id: notificationId,
        recipientId: userId,
      },
      data: { readAt: new Date() },
    });
  }

  /** Who this user follows, and when each follow started. */
  private async getFollowedSince(userId: string): Promise<Map<string, Date>> {
    const follows = await prisma.follow.findMany({
      where: { followerId: userId },
      select: { followingId: true, createdAt: true },
    });
    return new Map(follows.map((f) => [f.followingId, f.createdAt]));
  }

  /**
   * Follower broadcasts only count from the moment of the follow; otherwise
   * following someone would deliver everything they ever published.
   */
  private isBroadcastRelevant(
    broadcast: { targetCriteria: unknown; createdAt: Date },
    followedSince: Map<string, Date>,
  ): boolean {
    const criteria = broadcast.targetCriteria as any;
    if (criteria.type === "all") return true;
    if (criteria.type === "followers" && criteria.userId) {
      const since = followedSince.get(criteria.userId);
      return since !== undefined && broadcast.createdAt >= since;
    }
    return false;
  }

  // Shared helper: IDs of unread broadcasts that are relevant to this user
  private async getUnreadBroadcastIds(userId: string): Promise<string[]> {
    const [broadcasts, followedSince] = await Promise.all([
      prisma.broadcastNotification.findMany({
        where: {
          AND: [
            { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
            { reads: { none: { userId } } }, // unread, filtered in the DB
          ],
        },
        select: { id: true, targetCriteria: true, createdAt: true },
      }),
      this.getFollowedSince(userId),
    ]);

    return broadcasts
      .filter((b) => this.isBroadcastRelevant(b, followedSince))
      .map((b) => b.id);
  }

  async markAllAsRead(userId: string) {
    const unreadBroadcastIds = await this.getUnreadBroadcastIds(userId);

    await prisma.$transaction([
      prisma.userNotification.updateMany({
        where: { recipientId: userId, readAt: null },
        data: { readAt: new Date() },
      }),
      prisma.userBroadcastRead.createMany({
        data: unreadBroadcastIds.map((id) => ({
          userId,
          broadcastNotificationId: id,
        })),
        skipDuplicates: true,
      }),
    ]);
  }

  async markBroadcastAsRead(userId: string, broadcastId: string) {
    await prisma.userBroadcastRead.upsert({
      where: {
        userId_broadcastNotificationId: {
          userId,
          broadcastNotificationId: broadcastId,
        },
      },
      create: {
        userId,
        broadcastNotificationId: broadcastId,
      },
      update: {
        readAt: new Date(),
      },
    });
  }

  // Helper methods
  private generateLikeMessage(entityType: EntityType): string {
    switch (entityType) {
      case EntityType.POST:
        return "liked your post";
      case EntityType.COMMENT:
        return "liked your comment";
      case EntityType.REVIEW:
        return "liked your review";
      case EntityType.ROADMAP:
        return "liked your roadmap";
      case EntityType.LIST:
        return "liked your list";
      default:
        return "liked your content";
    }
  }

  /** Follows the username: "liked your post" or "and 2 others liked your post". */
  private withOthers(others: number, action: string): string {
    if (others < 1) return action;
    return `and ${others} ${others === 1 ? "other" : "others"} ${action}`;
  }

  private formatIndividualNotification(notification: any) {
    return {
      id: notification.id,
      type: notification.type,
      entityType: notification.entityType,
      entityId: notification.entityId,
      message: notification.message,
      readAt: notification.readAt,
      createdAt: notification.createdAt,
      actor: notification.actor,
      batchCount: notification.batchCount,
      isRead: !!notification.readAt,
      url: notification.url,
    };
  }

  /**
   * Delete every notification older than NOTIFICATION_MAX_AGE_DAYS, read or
   * not, announcements included. Who read a broadcast is deleted with it.
   * Runs from instrumentation.ts.
   */
  async deleteOldNotifications() {
    const cutoff = new Date(
      Date.now() - NOTIFICATION_MAX_AGE_DAYS * 24 * 60 * 60 * 1000,
    );
    const where = { createdAt: { lt: cutoff } };

    const [individual, broadcast] = await prisma.$transaction([
      prisma.userNotification.deleteMany({ where }),
      prisma.broadcastNotification.deleteMany({ where }),
    ]);

    return individual.count + broadcast.count;
  }
}

export const notificationService = new NotificationService();
