# Comic creator

A comic maker at `/studio/creator`. People build pages from ready-made pieces, draw their own, or mix both, and export the result. It runs entirely in the browser: there is no database table, API route or upload behind it.

- [Status](#status)
- [Run it](#run-it)
- [What it does](#what-it-does)
- [How it is put together](#how-it-is-put-together)
- [The data](#the-data)
- [Saving](#saving)
- [Changing the comic: the store](#changing-the-comic-the-store)
- [Painting and pointer input](#painting-and-pointer-input)
- [Artwork](#artwork)
- [Fonts and Arabic](#fonts-and-arabic)
- [How to add things](#how-to-add-things)
- [Traps](#traps)
- [Known gaps](#known-gaps)
- [Test checklist](#test-checklist)
- [Adding accounts and a backend](#adding-accounts-and-a-backend)
- [Merging this branch](#merging-this-branch)

## Status

Built on 30 December 2026. Parked on the `studio-creator` branch, without a pull request, until it has been tested properly.

Goals it was built for:

- Ready-made pieces: panel dividers, speech bubbles, thought clouds, and boxes for notes or a character's inner voice.
- Good results for people who can't draw, and a comfortable drawing tool for people who can.
- Predefined drawings, such as head mock-ups of a man and a woman.
- Drawings kept as data, the way Excalidraw does it.
- No database or backend until the result has been judged.

Decisions, and why:

| Decision | Reason |
| --- | --- |
| Own canvas engine, not the Excalidraw package | Excalidraw's look and tools can't do panels, posable people, or bubbles whose tails follow a speaker |
| Excalidraw's field names for every element | The data is easy to read, and Excalidraw drawings can be pasted in |
| Comics stay in the visitor's browser (IndexedDB) | No backend until the feature has proved itself |
| Artwork is CC0 or Apache 2.0 only | It ships inside people's exported comics |

## Run it

```bash
git switch studio-creator
npm install        # three new packages, see below
npm run dev
```

Open <http://localhost:3000/studio/creator> and choose **Take one apart** for a finished two-page comic. No environment variables are needed beyond the site's usual ones.

> **Before running a production build locally:** `instrumentation.ts` deletes notifications older than 30 days from whatever database `.env` points at, as soon as a server starts in production mode. Run `next start` only from a copy of the project without that file, or with a throwaway database. Also bind it to `localhost`, not `127.0.0.1`, or Clerk's middleware redirects forever. `npm run dev` is safe.

New packages: `perfect-freehand` (pressure-sensitive ink), `roughjs` (hand-drawn wobble), `fractional-indexing` (layer order). `fflate` and `zustand` were already in the project.

## What it does

**Pages** (`/studio`, `/studio/creator`, `/studio/creator/[id]`, `/studio/reader`)

- `/studio` is now a page with two doors: make a comic, or read one.
- The reader moved from `/studio` to `/studio/reader`.
- `/studio/creator` lists the comics in this browser and starts new ones: blank, the example, or from a file.
- `/studio/creator/[id]` is the full-screen editor. It is `noindex`, because a comic exists only in the browser that made it.

**Library** (left side, or a sheet on phones)

| Drawer | Contents |
| --- | --- |
| Pages | Add, copy, move and delete pages |
| Panels | 14 layouts for ordinary pages, 5 for strips, 6 for long scrolls, plus single panel shapes |
| Ready-made | 12 filled-in panels, such as two people talking or a hero landing |
| People | Whole people, portraits, and figures with 19 starting poses. 16 expressions |
| Bubbles | 12 kinds: speech, thought, shout, whisper, inner voice, caption, note, rounded box, shaky, electric, monster, torn paper |
| Sounds | Lettering styles for sound effects and titles |
| Places | 13 backgrounds, each by day, sunset or night |
| Drawings | 314 drawings in 10 groups, all recolourable and searchable |
| Effects | 18, such as speed lines, focus lines, rain and explosions |
| Photos | Turns a photo into comic art, ink, halftone, or blue lines to trace |
| Mock-ups | Heads (man, woman, child) at any angle, and blue-pencil figures, to draw over |

**Tools:** select, draw (5 brushes, with steadying, shape tidying and a mirror), eraser, paint bucket, text, shapes, new panel, cut a panel, move around. Shortcuts are listed in the editor under `?` and in `SHORTCUTS` in `useShortcuts.ts`.

**Export:** this page as PNG, every page or every panel as PNGs in a zip, CBZ, PDF, or a `.hatcomic.json` file that can be opened again. The editor can also open the comic in the reader, which gets the exact panels instead of detecting them.

**Screen sizes** (`screen.ts`, `useLayout.ts`)

| Width | Layout |
| --- | --- |
| Under 768 px | Library and settings are sheets over the page |
| 768–1279 px | Beside the page, one at a time |
| 1280 px and up | Both open |

## How it is put together

```
app/(app)/studio/
  page.tsx                 the two doors
  creator/page.tsx         start page: what's inside, credits
  creator/[id]/page.tsx    the editor (browser only, nothing rendered on the server)
  reader/page.tsx          the reader, moved from /studio

components/studio/creator/ React: everything around the page
  CreatorHome.tsx          list of comics, new comic form, open a file
  Editor.tsx               loads the comic and lays out the screen
  StageView.tsx            the two canvases, and what floats over them
  TopBar, Toolbar, Rail    title and saving, tools, library sections
  QuickBar, ContextMenu    actions on the selection (menu contents: actions.ts)
  TypingBox.tsx            the text box laid over a bubble while typing
  SidePanel.tsx            holds the settings and data tabs
  DataPanel.tsx            the page as JSON: read, copy, edit
  drawers/                 the library
  inspector/               settings for each kind of element
  useAutosave, useShortcuts, useLayout, useArt

lib/studio/creator/        no React: data, engine, artwork, files
```

The main files in `lib/studio/creator`:

| Area | Files |
| --- | --- |
| Data | `types.ts` (every type), `elements.ts` (create, change, order, copy, delete), `restore.ts` (cleans outside data) |
| State | `store.ts` (zustand: comic, selection, tools, history, every action) |
| Drawing area | `stage.ts` (pointer input and screen painting), `transform.ts` (handles, resizing, snapping), `hit.ts` (what's under the pointer) |
| Painting | `render.ts` (whole pages), `balloons.ts`, `text.ts`, `figure.ts`, `mock.ts`, `scenes.ts`, `effects.ts`, `shapes.ts`, `ink.ts` |
| Placing | `make.ts` (where a new thing goes and how big), `library.ts` (what drawers offer), `starters.ts` (ready-made panels), `example.ts` |
| Panels | `panels.ts` (layouts, cutting, gutters), `page-ops.ts` (changing layout, joining, reading order) |
| Helpers for drawing | `tidy.ts` (rough shape to neat shape), `bucket.ts` (paint bucket) |
| Artwork, fonts, photos | `art.ts`, `catalog.ts`, `fonts.ts`, `lettering.ts`, `pictures.ts`, `photo.ts` |
| Files | `storage.ts` (IndexedDB), `projects.ts` (new, open, copy), `export.ts`, `clipboard.ts` |

`components/studio/PageLock.tsx` holds the site still behind anything full-screen. The creator and the reader both use it.

## The data

`types.ts` is the reference. A comic is a title, a reading direction and pages. A page is a size, a paper colour and a flat list of elements.

Every element has Excalidraw's base fields (`id`, `x`, `y`, `width`, `height`, `angle`, `strokeColor`, `groupIds`, `frameId`, `index`, `seed`, `version`…) with the same meaning, plus two of ours:

- `clip`: `false` lets it stick out over its panel's border.
- `guide`: a blue-pencil line. Shown while drawing, never exported.

| `type` | What it is | Main fields |
| --- | --- | --- |
| `panel` | A panel of any straight-edged shape | `points` |
| `balloon` | Bubble, cloud, caption or note | `balloon` (kind), `text`, `tail`, `speaker` |
| `text` | Loose lettering and sound effects | `text`, `effect` |
| `character` | Person (`peep`) or portrait (`head`) | `kit`, `parts`, `colors`, `castId` |
| `figure` | Posable person | `joints`, `build`, `outfit`, `head` |
| `mock` | Head to draw over | `build`, `yaw`, `pitch` |
| `drawing` | One of the 314 drawings | `asset`, `colors` |
| `scene`, `effect` | Background, comic effect | `scene` and `time`, or `effect`, `focus` and `density`; `cover` fills the panel |
| `image` | Photo | `fileId`, `crop`, `filter` |
| `freedraw`, `line`, `arrow`, `rectangle`, `ellipse`, `diamond` | Drawn things, as in Excalidraw | |

How elements relate:

- **In a panel:** `frameId` is the panel's id. Panels don't nest.
- **Layers:** `index` is a fractional key, compared as text. Always make new ones with `keysAt` or `onTop`, so that no two on a page match.
- **Bubble tails:** `speaker` ties a tail to an element. `syncTails` re-aims it after every change. A `gap` of 0 means someone placed the tip by hand.
- **Same person, many panels:** copies share a `castId`. `updateCast` gives them all the same clothes and hair but keeps each pose and expression.
- **Randomness:** wobble, buildings and spikes come from `seed`, so a page looks the same every time it is painted.
- **Bold words:** `*stars*` around them in the text.

### Files and the clipboard

- A saved file is `{ type: "hatcomics/comic", version: 1, title, direction, pages, files }`, with photos as data URLs. `version` is written but not checked when opening.
- Copying writes `{ type: "hatcomics/clipboard", elements, files }` as text.
- Excalidraw works one way: its clipboard and `.excalidraw` files can be brought in. Ours can't be pasted into Excalidraw.
- Everything from outside (files, pastes, edits in the data panel) goes through `restore.ts`. It drops unknown elements, clamps numbers, fills in defaults, and lets in only PNG, JPEG, WebP and GIF pictures.

## Saving

IndexedDB database `hatcomics-studio`, version 1:

| Store | Key | Holds |
| --- | --- | --- |
| `comics` | `id` | The whole comic |
| `meta` | `id` | Title, page count, dates and a small cover, for the list |
| `files` | `fileId` | Photos, as `{ type, bytes }` |

- `useAutosave` saves 0.8 seconds after a change, once a drag has ended. It also saves when the tab is hidden or closed, without a new cover.
- Two tabs on one comic get a warning (Web Locks). The last to save wins.
- Safari deletes a site's stored data after seven days of use without a visit to it ([WebKit](https://webkit.org/tracking-prevention/)). The start page tells people to save a file.

> **Changing the data format:** comics read from IndexedDB do **not** go through `restore.ts`; `Editor.tsx` opens them as they are. If you add a required field or rename something, comics people already made will be missing it. Give the field a fallback where it's read, or run loaded comics through `restorePage`. Never rename the ids of artwork, poses, scenes or effects.

## Changing the comic: the store

Data is never changed in place. `change(el, patch)` returns a new element with a higher `version`; painting and caching depend on that.

- **One-off changes:** `edit(page => newPage)`, `update(ids, recipe)` or `updateSelected(recipe)`. Each is one undo step. Pass the same `key` to merge quick repeats, such as a slider, into one step.
- **Drags and typing:** `begin()`, then `live(recipe)` for each movement, then `commit()` or `cancel()`. The recipe always starts from the page as it was at `begin()`, not from the previous movement.
- **After moving or resizing anything:** `settle(page, elements)` re-fits backgrounds and re-aims tails. `update` already does it.
- **Undo** keeps 200 steps in memory, and is lost when the editor closes.

## Painting and pointer input

- `paintPage` in `render.ts` draws the editor, thumbnails, covers and exports, so what's on screen is what gets saved.
- Order: loose elements below the first panel, then each panel with its clipped contents, then everything loose or sticking out.
- Finished artwork is kept as small canvases (`viaRaster`) up to a memory budget, lower on phones. The cache key must include every field that changes how an element looks.
- `Stage` has two canvases: `paper` for the comic and `over` for selections and handles. It paints only when something changed.
- Page units are not screen pixels: divide by `view.zoom` for anything that should stay the same size on screen.
- Anything clickable placed over the page needs the `data-stage-ui` attribute, or the stage takes its touches.

## Artwork

`public/studio/art/*.json` is fetched when a drawer opens or a page needs it. Sources and licences are in `public/studio/art/CREDITS.md`, and the credits on `/studio/creator` should stay visible.

| File | Format |
| --- | --- |
| `people.json` | `bodies`, `hair`, `faces`, `beards`, `glasses`. Each piece has a `label`, a `box`, a white `base`, colours `under` the ink, the `ink`, and colours `over` it |
| `heads.json` | Lists of layers `{ s: colour slot, d: path }` for each part. Hair has a `back` and a `front` |
| `props-<group>.json` | `{ b: box, p: [{ d: path, f: fill, s: stroke, w: width, o: opacity, k: clip path }] }`. The ink outline is added when painting |

The scripts that made these files from the original artwork are in [`scripts/studio-art`](../scripts/studio-art/README.md), with the steps for adding a drawing. They download the artwork themselves and rebuild every file exactly as it is in the repo. `catalog.ts` is made by them too, so change labels and search words there too, or the next run undoes them.

## Fonts and Arabic

- `fonts.ts` pairs each Latin font with an Arabic one, so one bubble can hold both. They come from `next/font/google`, so the build machine needs internet access. Browsers download a font only when a page uses it.
- Words must be measured after `needFont` resolves, or boxes come out the wrong size. `refitWords` corrects them when a font arrives late.
- `direction: "rtl"` mirrors layouts, where people stand and the order of bubbles, and is written into the CBZ and PDF.
- Sample words switch to Arabic when the title or most of the words are Arabic, or by hand in the drawers.

## How to add things

- **A drawing:** one from Noto Emoji goes through [`scripts/studio-art`](../scripts/studio-art/README.md#adding-a-drawing). For your own, add its paths to `props-<group>.json` and `[id, label, keywords]` to `PROP_CATEGORIES` in `catalog.ts`, and to `finish.cjs` in that folder, or the next run leaves it out. Update `CREDITS.md` if the source is new.
- **A pose:** `POSES` in `figure.ts`.
- **An expression:** `EXPRESSIONS` in `art.ts`, for both kits.
- **A ready-made panel:** `STARTERS` in `starters.ts`. Its `Builder` places things for you. Give words in both languages with `b.t(english, arabic)`.
- **A page layout or size:** `LAYOUTS`, `STRIP_LAYOUTS`, `TALL_LAYOUTS` or `PAGE_SIZES` in `panels.ts`.
- **A bubble kind:** `BalloonKind` in `types.ts`, then the list and shape in `balloons.ts`.
- **A background or effect:** its id in `types.ts`, then the list and painter in `scenes.ts` or `effects.ts`.
- **An export format:** a function in `export.ts` and an entry in `WAYS` in `ExportDialog.tsx`.

**A new element type** touches more places, and TypeScript won't point out all of them:

1. `types.ts`: the type, and the `ComicElement` union
2. `restore.ts`: without this it is dropped from files and pastes
3. `render.ts`: `paintElement`
4. `hit.ts`: only if a plain box isn't good enough for clicking
5. `elements.ts`: `resizeTo`, and `canSpeak` if bubbles can point at it
6. `transform.ts`: `keepsShape` and any handles of its own
7. `names.ts`: what people see it called
8. `make.ts` and `library.ts`: how it's placed, and the drawer item
9. `inspector/Inspector.tsx`: its settings
10. `art.ts`: `artFor`, if it needs an art file

## Traps

Most of these were bugs once. They look like odd code, so check here before tidying them up.

- **Photos are stored as bytes, not Blobs.** Safari's private windows refuse Blobs, and then the whole comic fails to save.
- **The page area cancels `touchstart`, `touchmove` and `touchend`.** Otherwise the browser follows a tap with a mouse click that lands on whatever just opened, once on "Delete".
- **Copying starts directly in the click**, with the text following as a promise (`writeClipboard`). Safari refuses anything later.
- **Drawer tiles are `div role="button"`.** Firefox can't start a drag from a real button.
- **The text tool acts when the finger lifts**, so zooming with two fingers doesn't leave stray text.
- **Text fields are at least 16 px on touch screens.** iPhones zoom into smaller ones.
- **In `Editor.tsx`, `useAutosave` comes before the effect that closes the comic.** Its clean-up has to save first.
- **`Modal` needs `onTop`** inside the editor, or it opens behind it.

## Known gaps

- The browser tests in [`scripts/studio-tests`](../scripts/studio-tests/README.md) are run by hand, and most print what happened instead of deciding whether it's right. Nothing runs them automatically.
- Never tried on a real iPhone, iPad, Mac or Android phone, or while signed in.
- Photos removed from a comic stay in the `files` store, even after the comic is deleted. Deleting only clears photos the comic still uses.
- The page is a canvas, so screen readers can't read it. The data panel lists everything on it as text.
- The interface is in English only; comics themselves can be in Arabic.
- Not caused by this branch: when signed out, the site's top bar is too wide between 768 and 853 px, so public pages scroll sideways.

## Test checklist

While it was being built, the final production build passed scripted tests in Chrome, and shorter runs in Firefox and in WebKitGTK (Safari's engine, on Linux). Those tests are in [`scripts/studio-tests`](../scripts/studio-tests/README.md). This list is for testing by hand before release. The first two groups matter most, because nobody has done them yet.

**Real devices**

- [ ] iPhone, Safari: make a comic, draw, type in a bubble, pinch to zoom, press and hold for the menu
- [ ] iPad, with Apple Pencil if possible: draw, and rest a hand on the screen while drawing
- [ ] Android phone, Chrome: the same as iPhone
- [ ] Mac, Safari: trackpad pinch, ⌘ shortcuts, copy and paste

**Signed in**

- [ ] Open `/studio`, the creator and the reader while signed in: nothing from the site shows over the editor

**Making a comic**

- [ ] Start from blank, the example and a ready-made panel
- [ ] Cut a panel at an angle, join two, drag the gap between two, change the layout of a filled page
- [ ] Add a person and a bubble, move the person: the tail follows
- [ ] Type a long sentence: the bubble grows and stays in its panel
- [ ] Pose a figure, change an expression, apply new clothes to every copy
- [ ] Draw a closed shape and fill it with the paint bucket
- [ ] Add a photo and try each look
- [ ] Undo and redo through all of it

**Arabic**

- [ ] A right-to-left comic with Arabic words, exported as PDF and CBZ

**Saving and exporting**

- [ ] Reload in the middle of working: nothing is lost
- [ ] Close the tab right after a change, then open the comic again
- [ ] Open the same comic in two tabs: a warning appears
- [ ] All six exports. The CBZ opens in `/studio/reader`, the PDF prints
- [ ] Save a file, open it in another browser: it looks the same, photos included
- [ ] A long comic (20 pages or more) on a phone: editing stays smooth and export finishes

**The rest of the site**

- [ ] The reader at `/studio/reader` opens CBZ and CBR files as before
- [ ] Dialogs elsewhere on the site look unchanged (`modal.tsx` was edited)

## Adding accounts and a backend

Not started, on purpose. When it's time:

- **Replace `storage.ts`.** Only it talks to the database. Keep the signatures of `listComics`, `loadComic`, `saveComic`, `deleteComic`, `saveFile` and `loadFile`, and most of the editor needs no change.
- **Autosave sends the whole comic** after each pause. That's fine locally but heavy over a network: save less often, or only the pages that changed.
- **Photos** are read through `setPictureSource`, so they can come from R2 instead. Photos from another origin need CORS headers, or the canvas can't export.
- **Never trust uploaded comics.** Pass them through `restore.ts`. It has not been tried on the server, where it turns colours that aren't hex into defaults.
- **Two devices, one comic:** the last save wins today. Compare `updated` before overwriting.
- **Comics already in people's browsers** need a way in: offer to move them on first sign-in.
- **Public comics** need reporting and moderation, and the reader can already show them page by page.
- **Rewrite the promises.** These say comics stay in the browser:
  - `app/(app)/studio/page.tsx` and `app/(app)/studio/creator/page.tsx`
  - `lib/seo.ts` and `app/llms.txt/route.ts`
  - in `components/studio/creator`: `CreatorHome.tsx`, `TopBar.tsx`, `ExportDialog.tsx`, `useShortcuts.ts`, `Editor.tsx`, and the photo note in `drawers/Library.tsx`

## Merging this branch

Pushing to `main` deploys, so merge only when it's ready to go live.

1. Bring it up to date: `git switch studio-creator && git merge main`, then `npm install`.
2. Files shared with the rest of the site, where conflicts are most likely:

   | File | Change |
   | --- | --- |
   | `app/(app)/studio/page.tsx` | Rewritten. The old contents are in `studio/reader/page.tsx`, so carry any newer edits over there |
   | `components/studio/ComicReader.tsx` | Optional `panels`, `rtl` and `startAt`; uses `PageLock` |
   | `components/ui/modal.tsx` | Optional `onTop` |
   | `components/ui/sidebar.tsx` | `/studio/*` counts as Studio |
   | `lib/seo.ts`, `lib/faq.ts`, `app/sitemap.ts`, `app/llms.txt/route.ts` | Describe the creator and the reader |
   | `package.json`, `package-lock.json` | Three packages |

3. Run `npx tsc --noEmit`, `npm run lint` and a production build (see the warning under [Run it](#run-it)).
4. Go through the [test checklist](#test-checklist).

There is no migration to run and no environment variable to set.
