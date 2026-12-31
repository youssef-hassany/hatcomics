# Artwork scripts for the comic creator

These turn the original free artwork into the files in `public/studio/art` and into `lib/studio/creator/catalog.ts`.

```bash
scripts/studio-art/run.sh /tmp/studio-art
```

It takes about a minute. The artwork and the tools are downloaded into the folder you name, at fixed versions, and nothing is added to the site's `package.json`. The results also stay in that folder, under `result/`: **the app's own files are never overwritten**. The last step prints how each new file differs from the one the app uses. With nothing changed, every file should say "the same".

Chromium for Playwright is needed for two of the clean-up steps: `npx playwright install chromium`.

## Steps

You can run one step again without the others, for example `run.sh /tmp/studio-art props finish`.

| Step | Scripts | What it does |
| --- | --- | --- |
| `people` | `build-people.cjs`, `regions.cjs`, `preview.cjs` | Open Peeps: finds the areas of each figure and traces them into colour slots. The slow step |
| `heads` | `build-heads.mjs` | Lorelei portraits and the inked hands from Notionists |
| `props` | `build-props.cjs` | Noto Emoji drawings, with gradients turned into flat colours. Runs twice: the second pass keeps the crops |
| `finish` | `finish.cjs`, `heads-box.cjs`, `fix-strays.mjs`, `fix-by-hand.mjs`, `fix-crops.mjs`, `compare.cjs` | Names and groups everything, measures it, repairs the drawings that came out wrong, then compares |

`sheets/` in the work folder gets pictures of the results, to check by eye.

## Adding a drawing

1. Add its Noto name to a group in `CATS` in `build-props.cjs`. If it should have a better label or search words, add them to `LABEL` and `MORE` in `finish.cjs`.
2. Run `run.sh <folder> props finish` (all four steps the first time) and look at the pictures in `sheets/`.
3. Copy the changed files from `result/` into `public/studio/art`, and `catalog.ts` into `lib/studio/creator`.

Drawings that use masks are skipped and listed as such. Don't rename a drawing: comics people have saved refer to it by that name.

## Adding a person's part

The numbers in `build-people.cjs`, such as `top:[1,3,4]`, are areas of the drawing. To see them, set `STUDIO_ART_WORK` to the work folder and run, for example, `node regions.cjs pose/bust Hoodie 1`. It writes a numbered picture to `sheets/`.
