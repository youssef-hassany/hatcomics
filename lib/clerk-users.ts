import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/** What a database user row is made from, taken from a Clerk user. */
export type ClerkUserInput = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  username: string | null;
  imageUrl: string | null;
};

// Builds a username from name parts when Clerk has none.
function generateUsername(
  firstName: string | null,
  lastName: string | null,
  email: string,
): string {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  let username = "";
  if (firstName && lastName) username = clean(`${firstName}${lastName}`);
  if (!username && firstName) username = clean(firstName);
  if (!username && lastName) username = clean(lastName);
  if (!username) username = clean(email.split("@")[0]);
  return username || `user${Date.now()}`;
}

async function getUniqueUsername(baseUsername: string): Promise<string> {
  let username = baseUsername;
  for (let counter = 1; await prisma.user.findUnique({ where: { username } }); counter++) {
    username = `${baseUsername}${counter}`;
  }
  return username;
}

const isUniqueError = (error: unknown, field: string) =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === "P2002" &&
  JSON.stringify(error.meta?.target ?? "").includes(field);

/**
 * Creates the database row for a Clerk user. Used by the Clerk webhook and by
 * ensureUserRow. Throws Prisma's P2002 if the id or email is already taken.
 */
export async function createUserRow(input: ClerkUserInput) {
  const base = input.username?.trim()
    ? input.username
    : generateUsername(input.firstName, input.lastName, input.email);
  const fullname =
    [input.firstName, input.lastName].filter((name) => name?.trim()).join(" ") ||
    "Comic Fan";

  // Two sign-ups can pick the same free username at once; try the next one.
  for (let attempt = 0; ; attempt++) {
    try {
      return await prisma.user.create({
        data: {
          id: input.id,
          clerkId: input.id,
          email: input.email,
          fullname,
          username: await getUniqueUsername(base),
          photo: input.imageUrl || null,
        },
      });
    } catch (error) {
      if (attempt < 3 && isUniqueError(error, "username")) continue;
      throw error;
    }
  }
}

/**
 * Makes sure a signed-in Clerk user has a database row, creating it from their
 * Clerk account if the webhook never did. Returns false when it can't: no email
 * on the account, or the email belongs to another row (an old account to merge
 * by hand).
 */
export async function ensureUserRow(clerkId: string): Promise<boolean> {
  const exists = await prisma.user.findUnique({ where: { clerkId }, select: { id: true } });
  if (exists) return true;

  const user = await (await clerkClient()).users.getUser(clerkId);
  const email =
    user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress;
  if (!email) {
    console.error("Can't create a database user without an email:", clerkId);
    return false;
  }

  try {
    await createUserRow({
      id: user.id,
      email,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      imageUrl: user.imageUrl,
    });
    console.log("Created missing database user:", clerkId);
    return true;
  } catch (error) {
    // The webhook may have created it a moment ago.
    if (await prisma.user.findUnique({ where: { clerkId }, select: { id: true } })) return true;
    if (isUniqueError(error, "email")) {
      console.error("Missing database user's email belongs to another row:", clerkId);
      return false;
    }
    throw error;
  }
}
