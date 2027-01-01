import type { Role } from "@/types/User";

/** Every role, with what it lets someone do. Keep in step with the role checks in lib/api-auth.ts. */
export const ROLES: Record<Role, { label: string; can: string }> = {
  owner: { label: "Owner", can: "Everything, including choosing the admins." },
  admin: {
    label: "Admin",
    can: "Use the dashboard, ban people who aren't admins, delete any comment, and add or edit comics, releases and reading links.",
  },
  translator: { label: "Translator", can: "Add reading links to comics." },
  content_creator: { label: "Content creator", can: "Nothing extra. It's a label on their profile." },
  seller: { label: "Seller", can: "Nothing extra. It's a label on their profile." },
  user: { label: "User", can: "Nothing extra. This is what everyone starts with." },
};

/**
 * The roles this person may give and take away. Only the owner decides who is an
 * admin, and nobody can become or stop being the owner here.
 */
export function rolesManagedBy(role: Role | undefined): Role[] {
  if (role === "owner") return ["admin", "translator", "content_creator", "seller", "user"];
  if (role === "admin") return ["translator", "content_creator", "seller", "user"];
  return [];
}
