// Comics live in this browser's own database until there is a server for them.
import type { Comic } from "./types";

const NAME = "hatcomics-studio";

export type ComicMeta = {
  id: string;
  title: string;
  pages: number;
  direction: "ltr" | "rtl";
  created: number;
  updated: number;
  /** First page, small. */
  cover: Blob | null;
};

/** Pictures are kept as plain bytes: private windows in Safari refuse to store a Blob. */
type Packed = { type: string; bytes: ArrayBuffer };
type StoredMeta = Omit<ComicMeta, "cover"> & { cover: Packed | Blob | null };

const pack = async (b: Blob): Promise<Packed> => ({ type: b.type, bytes: await b.arrayBuffer() });
const unpack = (p: Packed | Blob) => (p instanceof Blob ? p : new Blob([p.bytes], { type: p.type }));

let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no storage"));
    const req = indexedDB.open(NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore("comics", { keyPath: "id" });
      db.createObjectStore("meta", { keyPath: "id" });
      db.createObjectStore("files");
    };
    req.onsuccess = () => {
      const db = req.result;
      // Another tab with a newer version must be able to upgrade.
      db.onversionchange = () => {
        db.close();
        opening = null;
      };
      db.onclose = () => (opening = null);
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("blocked"));
  }).catch((e) => {
    opening = null;
    throw e;
  });
  return opening;
}

type StoreName = "comics" | "meta" | "files";

async function run<T>(stores: StoreName[], mode: IDBTransactionMode, work: (get: (s: StoreName) => IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = work((s) => tx.objectStore(s));
    tx.oncomplete = () => resolve(req ? req.result : (undefined as T));
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("storage failed"));
  });
}

export async function listComics(): Promise<ComicMeta[]> {
  const list = await run<StoredMeta[]>(["meta"], "readonly", (s) => s("meta").getAll());
  return list.map((m) => ({ ...m, cover: m.cover && unpack(m.cover) })).sort((a, b) => b.updated - a.updated);
}

export const loadComic = (id: string) => run<Comic | undefined>(["comics"], "readonly", (s) => s("comics").get(id));

/** Without a cover, the one saved before stays. */
export async function saveComic(comic: Comic, cover?: Blob | null): Promise<void> {
  const picture = cover && (await pack(cover));
  const db = await open();
  // One transaction from start to end: it still finishes when the tab is being closed.
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["comics", "meta"], "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("storage failed"));
    tx.objectStore("comics").put(comic);
    const metas = tx.objectStore("meta");
    const put = (cover: StoredMeta["cover"]) => {
      const { id, title, pages, direction, created, updated } = comic;
      metas.put({ id, title, pages: pages.length, direction, created, updated, cover } satisfies StoredMeta);
    };
    if (picture !== undefined) return put(picture);
    const old = metas.get(comic.id) as IDBRequest<StoredMeta | undefined>;
    old.onsuccess = () => put(old.result?.cover ?? null);
  });
}

const filesOf = (comic: Comic) => new Set(comic.pages.flatMap((p) => p.elements.flatMap((e) => (e.type === "image" ? [e.fileId] : []))));

export async function deleteComic(id: string): Promise<void> {
  const all = await run<Comic[]>(["comics"], "readonly", (s) => s("comics").getAll());
  const gone = all.find((c) => c.id === id);
  // Pictures used by another comic (a duplicate, say) stay.
  const used = new Set(all.filter((c) => c.id !== id).flatMap((c) => [...filesOf(c)]));
  await run<void>(["comics", "meta", "files"], "readwrite", (s) => {
    s("comics").delete(id);
    s("meta").delete(id);
    if (gone) for (const f of filesOf(gone)) if (!used.has(f)) s("files").delete(f);
  });
}

export async function saveFile(id: string, blob: Blob): Promise<void> {
  const file = await pack(blob);
  await run<IDBValidKey>(["files"], "readwrite", (s) => s("files").put(file, id));
}

export async function loadFile(id: string): Promise<Blob | undefined> {
  const file = await run<Packed | Blob | undefined>(["files"], "readonly", (s) => s("files").get(id));
  return file && unpack(file);
}

/** True when the browser is out of room for this site. */
export const isFull = (e: unknown) => e instanceof DOMException && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");
