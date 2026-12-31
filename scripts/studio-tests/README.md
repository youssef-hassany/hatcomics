# Browser tests for the comic creator

Scripts that use the creator in real browsers the way a person would: clicking, dragging, typing, exporting.

**They mostly print what happened instead of deciding whether it's right.** A test that can't find a button, or whose page crashes, stops early and is listed at the end. For the rest, read what it printed and look at the screenshots.

## Running them

Start the site, then:

```bash
SITE=http://localhost:3000 scripts/studio-tests/run.sh /tmp/studio-tests              # all of them, about 15 minutes
SITE=http://localhost:3000 scripts/studio-tests/run.sh /tmp/studio-tests mouse1 undo1 # only these
scripts/studio-tests/run.sh /tmp/studio-tests stress                                  # random editing, no site needed
```

The first run downloads Playwright and its browsers. Screenshots (`shots/`), exported files and logs go into the folder you name. Nothing is added to the site's `package.json`.

- With a development server the first run waits up to a minute or two while the site builds the pages.
- They run two at a time. More than that slows an ordinary computer enough to make tests fail.
- `reopen`, `behind` and `notfound` open files that `export1` makes, so run that one first. The full run does.
- Many tests click at fixed places on a 1366×768 screen. If you move things in the editor, expect to update them.
- To test a production build, build it from a copy **without `instrumentation.ts`**. In production mode that file deletes old notifications from the database in `.env`.

## What's here

| Tests | What they cover |
| --- | --- |
| `sweep-<width>` | Every drawer, tool and settings panel at that window width: does anything stick out or lie under something else? |
| `size-<width>` `tools-<width>` | Whether the library, settings and tools leave the page usable at that width |
| `load1` `labels` | Opening time; labels that don't fit. On phones and tablets `labels` lists the names of the drawing tools, which show only an icon there |
| `mouse1` `mouse2` `tools1` `draw1` `bucket2` `fold1` `plus1` `right1` `nudge1` `nudge2` | Moving, resizing, turning, drawing tools, paint, the right-click menu |
| `panels2` `join1` `page1` `pages1` | Panels and pages |
| `people1` `people2` `cast1` `photo1` | Characters, posable figures, photos |
| `copy1` `copy2` `ffcopy` `select1` `select2` `select3` | Copy and paste, also from Excalidraw, and what's selected afterwards |
| `undo1` to `undo7` | One change, one undo |
| `keys1` `mac1` `behind` | Keyboard only, key names on a Mac, what the keyboard can reach behind a dialog |
| `phone1` `phone2` `phone3` `small1` `small2` `small3` `several` `several2` `pinch1` `hold1` `fields` | Phones, tablets and touch |
| `rtl` | An Arabic comic, right to left, typed with Arabic keys |
| `export1` `reopen` `home1` `row1` `back1` `leave1` `notfound` | Export, opening files, the start page, leaving and coming back |
| `ff1` | A short run in Firefox |
| `heavy` `monkey` | A crowded page; random gestures with every tool |

`stress/` makes 12,000 random edits straight in the creator's code. After each one it checks that the comic still makes sense, and at the end that undo, redo and saving give the same comic back. It does decide by itself: the answer should be "no problems".

## WebKit, the engine Safari uses

Linux only. Needs `mutter`, `WebKitWebDriver`, and WebKitGTK 4.1 with its Python bindings. In one terminal, start a hidden desktop, so nothing takes over your own mouse and keyboard:

```bash
scripts/studio-tests/webkit/display.sh
```

In another:

```bash
SITE=http://localhost:3000 scripts/studio-tests/webkit/wk.sh /tmp/studio-tests w2          # computer
SITE=http://localhost:3000 scripts/studio-tests/webkit/wk.sh /tmp/studio-tests w4 390x760 1 # phone, by touch
```

This is close to Safari, but it isn't Safari: test on a real iPhone before release.
