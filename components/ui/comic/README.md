# HatComics UI kit

Comic-book building blocks for the whole site: thick ink borders, hard shadows,
halftone dots, hand-lettered headlines.

## Install

1. Copy `components/comic/` into your project (so you have `components/comic/index.ts`).
2. Optional: copy `app/kit/page.tsx` to preview everything at `/kit`.
3. Make sure Tailwind scans the folder. In Tailwind v3 `content` must include
   `./components/**/*.{ts,tsx}`. Tailwind v4 and a default create-next-app setup
   already do.
4. The `@/components/comic` import needs the `@/*` path alias (default in Next.js).

Fonts are loaded inside `fonts.ts` with `next/font/google`, so nothing else to install.
Use the body font on your root layout so every page matches:

```tsx
// app/layout.tsx
import { body } from "@/components/comic";

<body className={`${body.className} bg-[#101014] text-zinc-100`}>{children}</body>
```

## Components

| Component | Use it for |
|---|---|
| `ComicButton` | Every button and button-style link. Variants: `primary`, `yellow`, `ink`, `outline`, `danger`. Pass `href` for a link. |
| `ComicPanel` | Any card or box. Fills: `yellow`, `white`, `sky`, `orange`, `red`, `ink`. |
| `ComicCoverCard` | A comic with cover, title, rating and tags. |
| `ComicBadge` | Genre, publisher and status tags. |
| `StarRating` | Display a rating, or pass `onChange` to collect one. |
| `ComicInput`, `ComicTextarea` | Forms, with label, hint and error built in. |
| `SectionHeading` | Page and section titles. |
| `HalftoneSection` | Full-width page sections (`ink`, `paper`, `orange`, `yellow`, `sky`). |
| `CaptionBox` | Intros, notes and callouts. |
| `SpeechBubble` | Quotes, tips, feature highlights. |
| `Starburst` | "New!", "Free!" stickers. |
| `EmptyState` | Empty lists and no-results screens. |
| `ComicNavbar` | Sticky top bar with active-link highlighting and a mobile menu. |

Clerk works as before, just put the kit button inside:

```tsx
<SignUpButton>
  <ComicButton>Create free account</ComicButton>
</SignUpButton>
```

## House rules (keeps it looking designed, not templated)

- **Shadows on dark pages:** black shadows vanish on dark backgrounds. Use
  `shadow="orange"` or `"light"` on `ComicPanel` there. On light/paper sections the
  default `ink` shadow is right.
- **Alternate your sections:** dark, paper, orange, dark. The color changes are what
  make the page read like turning comic pages.
- **One loud thing per section:** one tilted heading, one starburst. Not all of them.
- **Keep motion for interaction:** hover, press, focus. No fade-in on every section.
- **Headlines in the display font, reading text in Barlow.** Don't mix in a third font.
- **Error messages say what to fix**, e.g. "Add a title before posting."
- **Tailwind class merging:** `className` is appended, not merged. If you need to
  override a kit class, install `tailwind-merge` and swap it into `cn()` in `utils.ts`.

## Remote cover images

`ComicCoverCard` uses `next/image`. If the image is hosted elsewhere, add the host to
`images.remotePatterns` in `next.config`.
