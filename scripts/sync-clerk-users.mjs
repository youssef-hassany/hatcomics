// Finds Clerk users that have no row in the database (their user.created
// webhook failed) and adds them the way app/api/clerk-webhook/route.ts does.
// Reports only, unless you pass --apply.
//
//   npx dotenv -e .env.production -- node scripts/sync-clerk-users.mjs
//   npx dotenv -e .env.production -- node scripts/sync-clerk-users.mjs --apply
//
// Run it with the env file whose CLERK_SECRET_KEY and DATABASE_URL belong to
// the same site, or it will compare one site's accounts with another's database.
// Users whose email already belongs to another row are listed, not added:
// decide by hand whether that row is their old account.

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

// Same rules as the webhook: Clerk username, else names, else email prefix.
function baseUsername(u, email) {
  if (u.username?.trim()) return u.username;
  const clean = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (u.first_name && u.last_name) {
    const both = clean(`${u.first_name}${u.last_name}`);
    if (both) return both;
  }
  for (const part of [u.first_name, u.last_name, email.split("@")[0]]) {
    if (part && clean(part)) return clean(part);
  }
  return `user${Date.now()}`;
}

const primaryEmail = (u) =>
  (u.email_addresses.find((e) => e.id === u.primary_email_address_id) ?? u.email_addresses[0])
    ?.email_address;

const prisma = new PrismaClient();
try {
  const clerkUsers = await listClerkUsers();
  const rows = await prisma.user.findMany({ select: { clerkId: true, email: true, username: true } });
  const known = new Set(rows.map((r) => r.clerkId));
  const emails = new Map(rows.map((r) => [r.email.toLowerCase(), r]));
  const usernames = new Set(rows.map((r) => r.username));
  const clerkIds = new Set(clerkUsers.map((u) => u.id));

  const missing = clerkUsers.filter((u) => !known.has(u.id));
  const toAdd = [];
  const conflicts = [];
  const noEmail = [];
  for (const u of missing) {
    const email = primaryEmail(u);
    if (!email) noEmail.push(u);
    else if (emails.has(email.toLowerCase())) conflicts.push({ u, email, row: emails.get(email.toLowerCase()) });
    else toAdd.push({ u, email });
  }

  console.log(`Clerk: ${clerkUsers.length} users. Database: ${rows.length} users.`);
  console.log(`Missing from the database: ${missing.length}`);
  console.log(`  can be added: ${toAdd.length}`);
  console.log(`  email already used by another row: ${conflicts.length}`);
  console.log(`  no email on the account: ${noEmail.length}`);
  const orphans = rows.filter((r) => !clerkIds.has(r.clerkId)).length;
  if (orphans) console.log(`In the database but not in Clerk (deleted accounts): ${orphans}`);

  for (const { u, email, row } of conflicts) {
    console.log(`\n  CONFLICT ${u.id} ${email}: the row for @${row.username} (${row.clerkId}) has this email`);
  }
  for (const u of noEmail) console.log(`\n  NO EMAIL ${u.id} (${u.first_name ?? ""} ${u.last_name ?? ""})`);

  if (!apply) {
    console.log(toAdd.length ? "\nNothing written. Run again with --apply to add them." : "\nNothing to add.");
  } else {
    let added = 0;
    for (const { u, email } of toAdd) {
      const base = baseUsername(u, email);
      let username = base;
      for (let n = 1; usernames.has(username); n++) username = `${base}${n}`;
      try {
        await prisma.user.create({
          data: {
            id: u.id,
            clerkId: u.id,
            email,
            username,
            fullname: [u.first_name, u.last_name].filter((s) => s?.trim()).join(" ") || "Comic Fan",
            photo: u.image_url || u.profile_image_url || null,
            createdAt: new Date(u.created_at),
          },
        });
        usernames.add(username);
        added++;
        console.log(`  added @${username} (${u.id})`);
      } catch (error) {
        console.error(`  FAILED ${u.id} ${email}: ${error.message.split("\n").pop()}`);
      }
    }
    console.log(`\nAdded ${added} of ${toAdd.length}.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
