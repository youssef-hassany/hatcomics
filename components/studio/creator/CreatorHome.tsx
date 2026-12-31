"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BookOpenText, CopyPlus, Download, FolderOpen, Loader2, Trash2 } from "lucide-react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import IconButton from "@/components/ui/IconButton";
import { cn, ComicButton, ComicInput, ComicPanel, display, FormMessage } from "@/components/ui/comic";
import { getTimeAgo } from "@/lib/date";
import { firstLayout, layoutsFor, PAGE_SIZES, type Layout, type PageSize } from "@/lib/studio/creator/panels";
import { deleteComic, isFull, listComics, loadComic, loadFile, saveComic, type ComicMeta } from "@/lib/studio/creator/storage";
import { Segmented } from "./controls";
import { LayoutIcon } from "./LayoutIcon";

// The drawing engine is big, so this page only loads it once something needs it.
const projects = () => import("@/lib/studio/creator/projects");
const exporter = async () => {
  const [files, { setPictureSource }] = await Promise.all([import("@/lib/studio/creator/export"), import("@/lib/studio/creator/pictures")]);
  setPictureSource(loadFile);
  return files;
};
/** Someone is about to start: have the editor ready by the time they press the button. */
const warmUp = () => {
  void projects().catch(() => {});
  void import("./Editor").catch(() => {});
};

function problem(e: unknown): string {
  if (isFull(e)) return "This browser has no room left for the site. Delete a comic you don't need, then try again.";
  if (e instanceof Error && e.name === "ChunkLoadError") return "The creator couldn't be loaded. Check your connection, then reload this page.";
  return e instanceof Error && e.message ? e.message : "Something went wrong. Try again.";
}

const noSubscription = () => () => {};

const ring = "focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-orange-500";

/** First page of a comic. Made on the spot if it was never opened. */
function Cover({ comic }: { comic: ComicMeta }) {
  const [url, setUrl] = useState<string | null>(null);
  const { id, cover, updated } = comic;
  useEffect(() => {
    let live = true;
    let made = "";
    const show = (blob: Blob) => {
      if (live) setUrl((made = URL.createObjectURL(blob)));
    };
    if (cover) show(cover);
    else
      void loadComic(id)
        .then(async (c) => {
          if (!c) return;
          const blob = await (await exporter()).coverBlob(c.pages[0]);
          show(blob);
          await saveComic(c, blob);
        })
        .catch(() => {});
    return () => {
      live = false;
      URL.revokeObjectURL(made);
    };
    // The list hands over a new copy of the same cover each time it's read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, updated, !cover]);
  // A picture made in this browser: next/image can't optimise it.
  return url ? <img src={url} alt="" className="h-full w-full object-contain" /> : null;
}

function ComicCard({ comic, onChange }: { comic: ComicMeta; onChange: () => void }) {
  const [asking, setAsking] = useState(false);
  const run = async (job: () => Promise<unknown>) => {
    try {
      await job();
    } catch (e) {
      toast.error(problem(e));
    }
    onChange();
  };
  const save = async () => {
    const [full, { download, fileName, toComicFile }] = await Promise.all([loadComic(comic.id), exporter()]);
    if (full) download(await toComicFile(full), `${fileName(full.title)}.hatcomic.json`);
  };
  return (
    <ComicPanel padding="none" shadowSize="sm" as="li" className="flex flex-col">
      <Link href={`/studio/creator/${comic.id}`} className={cn("group block", ring)}>
        <div className="flex aspect-[4/5] items-center justify-center overflow-hidden border-b-4 border-black bg-zinc-200 p-3">
          <Cover comic={comic} />
        </div>
        <div className="px-3 pt-2.5">
          <h3 dir="auto" className={cn(display.className, "truncate text-2xl leading-tight tracking-wide group-hover:text-orange-600")}>
            {comic.title}
          </h3>
          <p className="text-sm font-medium text-zinc-600">
            {comic.pages} {comic.pages === 1 ? "page" : "pages"} · changed {getTimeAgo(new Date(comic.updated))}
          </p>
        </div>
      </Link>
      <div className="mt-auto flex justify-end px-1.5 pb-1.5">
        <IconButton label={`Make a copy of ${comic.title}`} onClick={() => void run(async () => (await projects()).copyComic(comic.id, comic.cover))}>
          <CopyPlus className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Save ${comic.title} as a file`} onClick={() => void run(save)}>
          <Download className="h-4 w-4" />
        </IconButton>
        <IconButton label={`Delete ${comic.title}`} onClick={() => setAsking(true)}>
          <Trash2 className="h-4 w-4" />
        </IconButton>
      </div>
      <ConfirmModal
        isOpen={asking}
        onClose={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void run(() => deleteComic(comic.id));
        }}
        title="Delete this comic?"
        description={
          <>
            <bdi>{comic.title}</bdi> will be deleted from this browser, with its {comic.pages} {comic.pages === 1 ? "page" : "pages"}. There&rsquo;s no other copy unless you saved one as a file.
          </>
        }
        confirmLabel="Delete it"
      />
    </ComicPanel>
  );
}

function NewComic({ busy, onStart }: { busy: boolean; onStart: (job: () => Promise<string>) => void }) {
  const [title, setTitle] = useState("");
  const [size, setSize] = useState<PageSize>(PAGE_SIZES[0]);
  const [layout, setLayout] = useState<Layout>(() => firstLayout(PAGE_SIZES[0]));
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr");
  const ready = useSyncExternalStore(noSubscription, () => true, () => false);
  const layouts = useMemo(() => layoutsFor(size.width, size.height), [size]);
  const row = useRef<HTMLDivElement>(null);
  // On phones the layouts scroll sideways: start with the picked one in the middle.
  useLayoutEffect(() => {
    const el = row.current;
    const picked = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && picked) el.scrollLeft = picked.offsetLeft - el.offsetLeft - (el.clientWidth - picked.offsetWidth) / 2;
  }, [size]);
  return (
    <ComicPanel padding="none">
      {/* Until the page is ready, starting would reload it and lose the title. */}
      <form
        inert={!ready}
        onSubmit={(e) => {
          e.preventDefault();
          onStart(async () => (await projects()).newComic({ title, size, layout, direction }));
        }}
      >
        <h2 className={cn(display.className, "border-b-4 border-black bg-yellow-300 px-5 py-3 text-3xl leading-none tracking-wide")}>Start a new comic</h2>
        <div className="space-y-6 p-5">
          <div className="grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
            <ComicInput label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="You can change it later" maxLength={120} dir="auto" />
            <div>
              <p className={cn(display.className, "mb-2 text-xl tracking-wide")}>Reads from</p>
              <Segmented
                label="Reading direction"
                value={direction}
                onChange={setDirection}
                options={[
                  { value: "ltr", label: "Left to right" },
                  { value: "rtl", label: "Right to left" },
                ]}
                className="h-[60px] border-4 md:w-72"
              />
            </div>
          </div>
          <fieldset>
            <legend className={cn(display.className, "mb-2 text-xl tracking-wide")}>Page</legend>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
              {PAGE_SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={s.id === size.id}
                  onClick={() => {
                    setSize(s);
                    setLayout(firstLayout(s));
                  }}
                  className={cn("flex cursor-pointer items-center gap-3 border-2 border-black p-2.5 text-left", s.id === size.id ? "bg-yellow-300" : "bg-white hover:bg-yellow-100", ring)}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center">
                    <span className="block border-2 border-black bg-white" style={{ aspectRatio: `${s.width} / ${s.height}`, [s.width > s.height ? "width" : "height"]: "100%" }} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold leading-tight">{s.label}</span>
                    <span className="block text-xs font-medium leading-tight text-zinc-700">{s.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className={cn(display.className, "mb-2 text-xl tracking-wide")}>Panels on the first page</legend>
            <div ref={row} className="flex gap-2.5 overflow-x-auto p-1 sm:flex-wrap">
              {layouts.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  title={l.label}
                  aria-label={l.label}
                  aria-pressed={l.id === layout.id}
                  onClick={() => setLayout(l)}
                  className={cn("group h-[100px] shrink-0 cursor-pointer border-2 border-black", l.id === layout.id ? "bg-yellow-300" : "bg-white hover:bg-yellow-100", ring)}
                  style={{ aspectRatio: `${size.width} / ${size.height}`, height: size.width > size.height * 1.8 ? 64 : undefined }}
                >
                  <LayoutIcon layout={l} width={size.width} height={size.height} rtl={direction === "rtl"} />
                </button>
              ))}
            </div>
          </fieldset>
          <ComicButton type="submit" disabled={busy}>
            Start
          </ComicButton>
        </div>
      </form>
    </ComicPanel>
  );
}

/** Comics made in this browser, and ways to start another. */
export default function CreatorHome() {
  const router = useRouter();
  const [comics, setComics] = useState<ComicMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(
    () =>
      listComics().then(setComics, () => {
        setComics([]);
        setError("This browser won't let the studio save comics. Private windows and some privacy settings block it.");
      }),
    []
  );
  useEffect(() => {
    void refresh();
    // Coming back with the Back button can show an old copy of this page.
    const back = (e: PageTransitionEvent) => e.persisted && void refresh();
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [refresh]);

  const start = async (what: string, job: () => Promise<string>) => {
    if (busy) return;
    setError(null);
    setBusy(what);
    try {
      router.push(`/studio/creator/${await job()}`);
      // Ask the browser not to clear comics when it needs room. Firefox would show a question for this, so not there.
      if (!navigator.userAgent.includes("Firefox")) void navigator.storage?.persist?.();
    } catch (e) {
      setError(problem(e));
      setBusy(null);
    }
  };

  return (
    <div className="space-y-14">
      {error && <FormMessage tone="error">{error}</FormMessage>}

      {!!comics?.length && (
        <section>
          <h2 className={cn(display.className, "text-4xl leading-none tracking-wide")}>Your comics</h2>
          <p className="mb-5 mt-2 text-lg font-medium text-zinc-700">Kept only in this browser. Clearing the site&rsquo;s data deletes them, and Safari does that by itself after a week without a visit. Save a file of anything you care about.</p>
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {comics.map((c) => (
              <ComicCard key={c.id} comic={c} onChange={() => void refresh()} />
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-6" onPointerEnter={warmUp} onFocus={warmUp}>
        <NewComic busy={!!busy} onStart={(job) => void start("new", job)} />
        <div className="grid gap-5 sm:grid-cols-2">
          <button
            type="button"
            disabled={!!busy}
            onClick={() => void start("example", async () => (await projects()).newExample())}
            className={cn("flex cursor-pointer items-center gap-4 border-4 border-black bg-white p-4 text-left hover:bg-yellow-100 disabled:cursor-default", ring)}
          >
            {busy === "example" ? <Loader2 className="h-9 w-9 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <BookOpenText className="h-9 w-9 shrink-0" aria-hidden="true" />}
            <span>
              <span className={cn(display.className, "block text-2xl leading-tight tracking-wide")}>Take one apart</span>
              <span className="block font-medium text-zinc-700">Open a finished two-page comic and see how it was made.</span>
            </span>
          </button>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => input.current?.click()}
            className={cn("flex cursor-pointer items-center gap-4 border-4 border-black bg-white p-4 text-left hover:bg-yellow-100 disabled:cursor-default", ring)}
          >
            {busy === "file" ? <Loader2 className="h-9 w-9 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <FolderOpen className="h-9 w-9 shrink-0" aria-hidden="true" />}
            <span>
              <span className={cn(display.className, "block text-2xl leading-tight tracking-wide")}>Open a file</span>
              <span className="block font-medium text-zinc-700">A comic you saved from here, or an Excalidraw drawing.</span>
            </span>
          </button>
          <input
            ref={input}
            type="file"
            accept=".json,.excalidraw,application/json"
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void start("file", async () => (await projects()).openFile(file));
            }}
          />
        </div>
      </section>
    </div>
  );
}
