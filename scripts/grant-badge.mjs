// Puts an avatar frame in a user's badge inventory. Creates the frame's
// BadgeDefinition row the first time. The user then wears it from the Badges tab
// on their profile. Running it twice for the same user changes nothing.
//
//   npx dotenv -e .env -- node scripts/grant-badge.mjs doctor-doom <username>

import { PrismaClient } from "@prisma/client";
import { AVATAR_FRAMES, isAvatarFrame } from "../lib/avatar-frames.ts";

const [name, username] = process.argv.slice(2);
if (!name || !username || !isAvatarFrame(name)) {
  console.error("Usage: node scripts/grant-badge.mjs <frame> <username>");
  console.error(`Frames: ${Object.keys(AVATAR_FRAMES).join(", ")}`);
  process.exit(1);
}

const prisma = new PrismaClient();
try {
  const user = await prisma.user.findUnique({ where: { username }, select: { id: true } });
  if (!user) throw new Error(`No user called "${username}"`);

  const { title } = AVATAR_FRAMES[name];
  // Frames are drawn in code, so there is no image url.
  const definition = await prisma.badgeDefinition.upsert({
    where: { name },
    create: { name, title, url: "" },
    update: {},
  });
  await prisma.badge.upsert({
    where: { userId_badgeDefId: { userId: user.id, badgeDefId: definition.id } },
    create: { userId: user.id, badgeDefId: definition.id },
    update: {},
  });
  console.log(`@${username} has the ${title} frame.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
