import { makeThumbnail } from "./imageJobs";
import type { ComicPage } from "./types";

/** Full-size page URLs kept around: the current page, its neighbours and a little history. */
const KEEP_PAGES = 5;
/** Thumbnails handed to the worker at once; the rest wait so the order can change. */
const THUMBS_AT_ONCE = 2;

/**
 * Object URLs for one opened comic. Full pages are made on demand and only the
 * last few are kept; thumbnails are small and kept until the reader closes.
 * Safe to keep using after dispose(): it just starts empty again.
 */
export class PageStore {
  private pages: ComicPage[];
  private full = new Map<number, Promise<string>>();
  private recent: number[] = [];
  private thumbs = new Map<number, Promise<string | null>>();
  private waiting = new Map<number, (url: string | null) => void>();
  private stack: number[] = [];
  private making = 0;

  constructor(pages: ComicPage[]) {
    this.pages = pages;
  }

  /** URL of a full-size page. Rejects if the page can't be read. */
  url(i: number): Promise<string> {
    let url = this.full.get(i);
    if (!url) {
      url = this.pages[i].load().then((blob) => URL.createObjectURL(blob));
      url.catch(() => this.full.delete(i)); // let a later try read it again
      this.full.set(i, url);
    }
    this.recent = [i, ...this.recent.filter((n) => n !== i)];
    for (const old of this.recent.splice(KEEP_PAGES)) {
      this.full.get(old)?.then(URL.revokeObjectURL, () => {});
      this.full.delete(old);
    }
    return url;
  }

  /**
   * URL of a small thumbnail, or null if one couldn't be made. Requests wait in
   * a stack, newest first, so after a fast scroll the thumbnails you stopped on
   * are made before the ones you flew past.
   */
  thumb(i: number): Promise<string | null> {
    let url = this.thumbs.get(i);
    if (!url) {
      url = new Promise((resolve) => this.waiting.set(i, resolve));
      this.thumbs.set(i, url);
    }
    // Asking again moves it to the top.
    if (this.waiting.has(i)) this.stack = [...this.stack.filter((n) => n !== i), i];
    this.pump();
    return url;
  }

  /** Drop a thumbnail that scrolled away before it was started. */
  cancelThumb(i: number) {
    if (!this.waiting.has(i)) return;
    this.waiting.delete(i);
    this.thumbs.delete(i);
    this.stack = this.stack.filter((n) => n !== i);
  }

  private pump() {
    while (this.making < THUMBS_AT_ONCE && this.stack.length) {
      const i = this.stack.pop()!;
      const resolve = this.waiting.get(i)!;
      this.waiting.delete(i);
      this.making++;
      makeThumbnail(this.pages[i])
        .then((blob) => resolve(blob ? URL.createObjectURL(blob) : null))
        .finally(() => {
          this.making--;
          this.pump();
        });
    }
  }

  dispose() {
    for (const url of [...this.full.values(), ...this.thumbs.values()]) {
      url.then((u) => u && URL.revokeObjectURL(u), () => {});
    }
    this.waiting.forEach((resolve) => resolve(null));
    this.full.clear();
    this.thumbs.clear();
    this.waiting.clear();
    this.stack = [];
    this.recent = [];
  }
}
