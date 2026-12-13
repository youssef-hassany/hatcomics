/// <reference lib="webworker" />
// Unpacks a CBR (RAR) off the main thread. RAR can't be read page by page the
// way a zip can, so the whole archive is unpacked here (see limits.ts).
// Everything stays in the browser.

import { createExtractorFromData, UnrarError } from "node-unrar-js";
import { byPageName, imageType } from "./imageTypes";
import type { ArchiveErrorCode, WorkerResponse } from "./types";

let wasm: Promise<ArrayBuffer> | null = null;

self.onmessage = async (event: MessageEvent<File>) => {
  try {
    wasm ??= fetch("/unrar.wasm").then((r) => {
      if (!r.ok) throw new Error(`unrar.wasm: HTTP ${r.status}`);
      return r.arrayBuffer();
    });
    const extractor = await createExtractorFromData({
      wasmBinary: await wasm,
      data: await event.data.arrayBuffer(),
    });
    const { files } = extractor.extract({
      files: (h) => !h.flags.directory && imageType(h.name) !== null,
    });
    const pages: { name: string; blob: Blob }[] = [];
    // The generator must be read to the end so the archive gets closed.
    for (const file of files) {
      if (!file.extraction) continue;
      const name = file.fileHeader.name;
      pages.push({ name, blob: new Blob([file.extraction as BlobPart], { type: imageType(name)! }) });
    }
    pages.sort((a, b) => byPageName(a.name, b.name));
    self.postMessage(
      (pages.length ? { ok: true, pages } : { ok: false, code: "no-images" }) satisfies WorkerResponse
    );
  } catch (e) {
    let code: ArchiveErrorCode = "corrupt";
    if (e instanceof UnrarError && /PASSWORD/.test(e.reason)) code = "encrypted";
    else console.error("Studio: could not read archive", e);
    self.postMessage({ ok: false, code } satisfies WorkerResponse);
  }
};
