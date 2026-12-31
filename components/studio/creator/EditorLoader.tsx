"use client";

import dynamic from "next/dynamic";

/** The creator only makes sense in a browser: nothing of it is rendered on the server. */
const Editor = dynamic(() => import("./Editor"), {
  ssr: false,
  loading: () => <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black text-lg font-semibold text-zinc-400">Opening the studio…</div>,
});

export default function EditorLoader({ id }: { id: string }) {
  return <Editor id={id} />;
}
