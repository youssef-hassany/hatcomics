// Updates saved profile photo links that no longer match Clerk. Links go stale
// when someone changes their photo and the user.updated webhook doesn't arrive;
// Clerk then deletes the old image and the saved link stops loading.
// Reports only, unless you pass --apply.
//
//   npx dotenv -e .env.production -- node scripts/refresh-clerk-photos.mjs
//   npx dotenv -e .env.production -- node scripts/refresh-clerk-photos.mjs --apply
//
// Run it with the env file whose CLERK_SECRET_KEY and DATABASE_URL belong to
// the same site. A link is only replaced by one that loads.

import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const { CLERK_SECRET_KEY, CLERK_API_URL = "https://api.clerk.com/v1" } = process.env;
if (!CLERK_SECRET_KEY) {
  console.error("Missing CLERK_SECRET_KEY. Run it through dotenv: npx dotenv -e .env.production -- node ...");
  process.exit(1);
}

async function listClerkUsers() {
  const users = [];
  for (let offset = 0; ; offset += 500) {
    const res = await fetch(`${CLERK_API_URL}/users?limit=500&offset=${offset}&order_by=created_at`, {
      headers: { Authorization: `Bearer ${CLERK_SECRET_KEY}` },
    });
    if (!res.ok) throw new Error(`Clerk API ${res.status}: ${await res.text()}`);
    const page = await res.json();
    users.push(...page);
    if (page.length < 500) return users;
  }
}

/** Whether a photo link returns an image. Only the headers are read. */
async function loads(url) {
  if (!url) return false;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    await res.body?.cancel();
    return res.ok && (res.headers.get("content-type") ?? "").startsWith("image/");
  } catch {
    return false;
  }
}

/** Run `job` over `items`, ten at a time. */
async function each(items, job) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 10 }, async () => {
      while (queue.length) await job(queue.shift());
    })
  );
}

const prisma = new PrismaClient();
try {
  const [clerkUsers, rows] = await Promise.all([
    listClerkUsers(),
    prisma.user.findMany({ select: { clerkId: true, username: true, photo: true } }),
  ]);
  const photos = new Map(clerkUsers.map((u) => [u.id, u.image_url || u.profile_image_url || null]));

  const changed = rows
    .filter((r) => photos.get(r.clerkId) && photos.get(r.clerkId) !== r.photo)
    .map((r) => ({ ...r, next: photos.get(r.clerkId) }));
  await each(changed, async (c) => {
    [c.oldLoads, c.nextLoads] = await Promise.all([loads(c.photo), loads(c.next)]);
  });
  const toUpdate = changed.filter((c) => c.nextLoads);

  console.log(`Clerk: ${clerkUsers.length} users. Database: ${rows.length} users.`);
  console.log(`Saved photo differs from Clerk: ${changed.length}`);
  for (const c of changed) {
    const before = !c.photo ? "none saved" : c.oldLoads ? "old photo still loads" : "old link is dead";
    console.log(`  @${c.username}: ${before}; ${c.nextLoads ? "new one loads" : "new one doesn't load, skipped"}`);
  }

  if (!apply) {
    console.log(toUpdate.length ? `\nNothing written. Run again with --apply to update ${toUpdate.length}.` : "\nNothing to update.");
  } else {
    let updated = 0;
    for (const c of toUpdate) {
      try {
        await prisma.user.update({ where: { clerkId: c.clerkId }, data: { photo: c.next } });
        updated++;
      } catch (error) {
        console.error(`  FAILED @${c.username}: ${error.message.split("\n").pop()}`);
      }
    }
    console.log(`\nUpdated ${updated} of ${toUpdate.length}.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
