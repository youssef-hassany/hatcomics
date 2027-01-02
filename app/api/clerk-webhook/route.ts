import { Webhook } from "svix";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createUserRow } from "@/lib/clerk-users";
import { removeMedia } from "@/lib/media";
import { mediaService } from "@/services/media.service";

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET || "";

// Type for Clerk user event data
interface ClerkUserEvent {
  id: string;
  email_addresses: Array<{
    email_address: string;
    id: string;
  }>;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  image_url?: string;
  profile_image_url?: string;
}

// Type for the webhook event
interface WebhookEvent {
  type: string;
  data: ClerkUserEvent;
}

export async function POST(req: Request) {
  console.log("🔔 Webhook received");

  try {
    const payload = await req.text();
    const headersList = await headers();

    // Convert headers to a plain object that svix expects
    const heads: Record<string, string> = {};
    headersList.forEach((value, key) => {
      heads[key] = value;
    });

    console.log("📋 Webhook headers:", heads);
    console.log("📦 Webhook payload length:", payload.length);

    if (!WEBHOOK_SECRET) {
      console.error("❌ CLERK_WEBHOOK_SECRET not found");
      return new NextResponse("Webhook secret not configured", { status: 500 });
    }

    const wh = new Webhook(WEBHOOK_SECRET);

    let evt: WebhookEvent;
    try {
      evt = wh.verify(payload, heads) as WebhookEvent;
      console.log("✅ Webhook verification successful");
      console.log("📧 Event type:", evt.type);
    } catch (err) {
      console.error("❌ Webhook verification failed:", err);
      return new NextResponse("Invalid webhook signature", { status: 400 });
    }

    const eventType = evt.type;
    const data = evt.data;

    if (eventType === "user.created") {
      console.log("👤 Processing user.created event");

      const {
        id,
        email_addresses,
        first_name,
        last_name,
        username,
        image_url,
        profile_image_url,
      } = data;

      const email = email_addresses[0]?.email_address;

      if (!email) {
        console.error("❌ No email found for user:", id);
        return new NextResponse("No email found", { status: 400 });
      }

      console.log("📧 Processing user:", {
        id,
        email,
        first_name,
        last_name,
        username,
      });

      try {
        // Check if user already exists
        const existingUser = await prisma.user.findUnique({
          where: { clerkId: id },
        });

        if (existingUser) {
          console.log("👤 User already exists in database:", id);
          return new NextResponse("User already exists", { status: 200 });
        }

        const newUser = await createUserRow({
          id,
          email,
          firstName: first_name,
          lastName: last_name,
          username,
          // Profile photo from social auth providers
          imageUrl: image_url || profile_image_url || null,
        });

        console.log("✅ User created successfully:", newUser);

        return new NextResponse("User created", { status: 200 });
      } catch (error) {
        console.error("❌ Failed to create user in database:", error);

        // Check if it's a unique constraint error
        if (
          error instanceof Error &&
          (error.message.includes("Unique constraint") ||
            error.message.includes("unique constraint"))
        ) {
          console.error("❌ Username or email already exists in database");
          return new NextResponse("User already exists", { status: 409 });
        }

        return new NextResponse("Database error", { status: 500 });
      }
    }

    // Handle user updates (profile changes)
    if (eventType === "user.updated") {
      console.log("🔄 Processing user.updated event");

      const {
        id,
        email_addresses,
        first_name,
        last_name,
        image_url,
        profile_image_url,
      } = data;

      const email = email_addresses[0]?.email_address;

      if (!email) {
        console.error("❌ No email found for user:", id);
        return new NextResponse("No email found", { status: 400 });
      }

      try {
        // Get the current user from database first
        const existingUser = await prisma.user.findUnique({
          where: { clerkId: id },
        });

        if (!existingUser) {
          console.error("❌ User not found in database for update:", id);
          return new NextResponse("User not found", { status: 404 });
        }

        // Create full name from Clerk data
        const clerkFullName =
          [first_name, last_name]
            .filter((name) => name && name.trim() !== "")
            .join(" ") || "Comic Fan";

        // Get profile photo from social auth providers
        const photoUrl = image_url || profile_image_url || null;

        // Prepare update data - only include fullname if it actually changed in Clerk
        // or if the user never had a custom fullname (still has the default generated one)
        const updateData: any = {
          email,
          photo: photoUrl,
        };

        // Only update fullname if:
        // 1. The user's current fullname matches what would be generated from Clerk names
        // 2. OR the user has the default "Comic Fan" fallback
        // This preserves any custom fullname the user set in your app
        const currentGeneratedName = [first_name, last_name]
          .filter((name) => name && name.trim() !== "")
          .join(" ");

        if (
          existingUser.fullname === "Comic Fan" ||
          (currentGeneratedName &&
            existingUser.fullname === currentGeneratedName)
        ) {
          updateData.fullname = clerkFullName;
        }

        const updatedUser = await prisma.user.update({
          where: { clerkId: id },
          data: updateData,
        });

        console.log("✅ User updated successfully:", updatedUser);

        return new NextResponse("User updated", { status: 200 });
      } catch (error) {
        console.error("❌ Failed to update user in database:", error);

        if (
          error instanceof Error &&
          error.message.includes("Record to update not found")
        ) {
          console.error("❌ User not found in database for update:", id);
          return new NextResponse("User not found", { status: 404 });
        }

        return new NextResponse("Database error", { status: 500 });
      }
    }

    // Handle user deletion
    if (eventType === "user.deleted") {
      console.log("🗑️ Processing user.deleted event");

      const { id } = data;

      try {
        // Delete the user from the database, and the images of all they posted
        const user = await prisma.user.findUnique({
          where: { clerkId: id },
          select: { id: true },
        });
        const media = user ? await mediaService.ofUser(user.id) : [];
        const deletedUser = await prisma.user.delete({
          where: { clerkId: id },
        });

        // Delete the user posts
        await prisma.post.deleteMany({
          where: {
            userId: deletedUser.id,
          },
        });

        // Delete the user Reviews
        await prisma.review.deleteMany({
          where: {
            userId: deletedUser.id,
          },
        });

        removeMedia(media, (urls) => mediaService.inPosts(urls));

        console.log("✅ User deleted successfully:", deletedUser);

        return new NextResponse("User deleted", { status: 200 });
      } catch (error) {
        console.error("❌ Failed to delete user from database:", error);

        if (
          error instanceof Error &&
          error.message.includes("Record to delete does not exist")
        ) {
          console.error("❌ User not found in database for deletion:", id);
          return new NextResponse("User not found", { status: 404 });
        }

        return new NextResponse("Database error", { status: 500 });
      }
    }

    console.log("ℹ️ Unhandled event type:", eventType);
    return new NextResponse("Event processed", { status: 200 });
  } catch (error) {
    console.error("❌ Webhook processing error:", error);
    return new NextResponse("Internal server error", { status: 500 });
  }
}
