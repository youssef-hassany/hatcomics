"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Copy, Lock, Pencil } from "lucide-react";
import { toast } from "sonner";
import { cn, display, FormMessage } from "@/components/ui/comic";
import { writeClipboard } from "@/lib/studio/creator/clipboard";
import { byIndex, childrenOf, panelsOf } from "@/lib/studio/creator/elements";
import { filesFor } from "@/lib/studio/creator/export";
import { printData, tokens, type Token } from "@/lib/studio/creator/json";
import { describe } from "@/lib/studio/creator/names";
import { readingOrder } from "@/lib/studio/creator/page-ops";
import { restoreElements } from "@/lib/studio/creator/restore";
import { pageOf, replaceElements, select, selectedOf, setTool, toggleSelected, useCreator } from "@/lib/studio/creator/store";
import type { ComicElement } from "@/lib/studio/creator/types";
import { focusRing, PaperButton } from "./controls";
import { useCalmComic } from "./drawers/parts";

const COLORS: Record<Token["kind"], string | undefined> = {
  key: "text-sky-300",
  string: "text-yellow-200",
  number: "text-orange-300",
  word: "text-fuchsia-300",
  plain: undefined,
};

/** More than this is slow to colour and nobody reads it on screen. */
const MOST = 60_000;

function Code({ text }: { text: string }) {
  const shown = text.length > MOST ? `${text.slice(0, MOST)}\n… ${Math.round((text.length - MOST) / 1024)} KB more. Copy it to see everything.` : text;
  const parts = useMemo(() => tokens(shown), [shown]);
  return (
    <pre tabIndex={0} aria-label="Data" className={cn("min-h-0 flex-1 overflow-auto bg-[#101014] p-3 font-mono text-xs leading-relaxed text-zinc-300", focusRing)}>
      {parts.map((t, i) => (
        <span key={i} className={COLORS[t.kind]}>
          {t.text}
        </span>
      ))}
    </pre>
  );
}

/** Everything on the page, by panel. The quickest way to something hidden behind other things. */
function Layers() {
  const comic = useCalmComic();
  const pageId = useCreator((s) => s.pageId);
  const selection = useCreator((s) => s.selection);
  const page = comic?.pages.find((p) => p.id === pageId);
  const groups = useMemo(() => {
    if (!page) return [];
    const top = (list: ComicElement[]) => [...list].sort(byIndex).reverse();
    const loose = page.elements.filter((e) => e.type !== "panel" && !e.frameId);
    return [
      ...(loose.length ? [{ id: null, title: "On the page", items: top(loose) }] : []),
      ...readingOrder(panelsOf(page), comic!.direction === "rtl").map((p, i) => ({ id: p.id as string | null, title: `Panel ${i + 1}`, items: top(childrenOf(page, p.id)) })),
    ];
  }, [page, comic]);
  const pick = (id: string, more: boolean) => {
    setTool("select");
    if (more) toggleSelected(id);
    else select([id]);
  };
  const row = "flex w-full cursor-pointer items-center gap-2 px-3 py-1 text-left text-sm";
  return (
    <div className="max-h-[34%] shrink-0 overflow-y-auto border-b-4 border-black bg-white py-1.5 text-black" role="group" aria-label="Everything on this page">
      {groups.map((g) => (
        <div key={g.id ?? "loose"} className="py-0.5">
          {g.id ? (
            <button type="button" onClick={(e) => pick(g.id!, e.shiftKey)} aria-pressed={selection.includes(g.id)} className={cn(row, "font-bold", selection.includes(g.id) ? "bg-yellow-300" : "hover:bg-yellow-100", focusRing)}>
              {g.title}
            </button>
          ) : (
            <p className="px-3 py-1 text-sm font-bold">{g.title}</p>
          )}
          {g.items.map((el) => (
            <button key={el.id} type="button" onClick={(e) => pick(el.id, e.shiftKey)} aria-pressed={selection.includes(el.id)} className={cn(row, "pl-6 font-medium", selection.includes(el.id) ? "bg-yellow-300" : "hover:bg-yellow-100", focusRing)}>
              <span className="min-w-0 flex-1 truncate" dir="auto">
                {describe(el)}
              </span>
              {el.locked && <Lock className="h-3 w-3 shrink-0 opacity-60" aria-label="Locked" />}
              <code className="shrink-0 text-xs opacity-50">{el.type}</code>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

const wrap = (elements: ComicElement[], files: Record<string, unknown> = {}) => ({ type: "hatcomics/clipboard", elements, files });

/** The page as data: every element is plain JSON, in the shape Excalidraw uses. */
export default function DataPanel() {
  const page = useCreator(pageOf);
  const selection = useCreator((s) => s.selection);
  const items = useMemo(() => (selection.length ? selectedOf(page, selection) : [...page.elements].sort(byIndex)), [page, selection]);
  const [draft, setDraft] = useState<{ text: string; ids: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const text = useMemo(() => (draft ? "" : printData(wrap(items), { short: true })), [items, draft]);

  const copy = async () => {
    try {
      await writeClipboard(filesFor([{ elements: items }]).then((files) => printData(wrap(items, files))));
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("The browser didn't allow copying. Select the text and copy it yourself.");
    }
  };

  const apply = () => {
    if (!draft) return;
    let raw: unknown;
    try {
      raw = JSON.parse(draft.text);
    } catch (e) {
      setError(`This isn't valid JSON: ${(e as Error).message}`);
      return;
    }
    const list = Array.isArray(raw) ? raw : (raw as { elements?: unknown })?.elements;
    if (!Array.isArray(list)) return setError('Keep the "elements" list: that\'s where the drawings are.');
    const next = restoreElements(list);
    if (next.length < list.length) return setError(`${list.length - next.length} of these elements can't be read. Check their "type", and that x, y, width and height are numbers.`);
    replaceElements(draft.ids, next);
    setDraft(null);
    setError(null);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b-2 border-zinc-300 px-4 py-3">
        <h2 className={cn(display.className, "text-2xl leading-none tracking-wide")}>{selection.length ? (items.length === 1 ? "This one, as data" : `${items.length} things, as data`) : "The page, as data"}</h2>
        <p className="mt-1.5 text-sm font-medium leading-snug text-zinc-700">Every drawing is plain JSON with the same basic fields as Excalidraw. Paste it on any page to get it back. Excalidraw drawings can be pasted too.</p>
      </div>
      {!draft && <Layers />}
      {draft ? (
        <textarea
          value={draft.text}
          onChange={(e) => {
            setDraft({ ...draft, text: e.target.value });
            setError(null);
          }}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-label="Edit the data"
          className="min-h-0 flex-1 resize-none bg-[#101014] p-3 font-mono text-xs leading-relaxed text-zinc-100 [@media(pointer:coarse)]:text-base focus:outline-none focus:ring-[3px] focus:ring-inset focus:ring-orange-500"
        />
      ) : (
        <Code text={text} />
      )}
      {error && (
        <div className="shrink-0 px-3 pt-3">
          <FormMessage tone="error">{error}</FormMessage>
        </div>
      )}
      <div className="flex shrink-0 gap-2 border-t-4 border-black p-3">
        {draft ? (
          <>
            <PaperButton active className="flex-1" onClick={apply}>
              Apply
            </PaperButton>
            <PaperButton
              className="flex-1"
              onClick={() => {
                setDraft(null);
                setError(null);
              }}
            >
              Cancel
            </PaperButton>
          </>
        ) : (
          <>
            <PaperButton className="flex-1" onClick={copy} disabled={!items.length}>
              {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </PaperButton>
            <PaperButton className="flex-1" onClick={() => setDraft({ text: printData(wrap(items)), ids: items.map((e) => e.id) })}>
              <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
            </PaperButton>
          </>
        )}
      </div>
    </div>
  );
}
