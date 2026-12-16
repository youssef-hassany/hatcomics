/** "Spider-Man (Miles Morales)" → "spider-man-miles-morales". Keeps non-Latin letters. */
export const slugify = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "");

/** The public page listing a character's comics. */
export const characterPath = (name: string) => `/characters/${slugify(name)}`;
