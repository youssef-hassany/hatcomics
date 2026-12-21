/// <reference lib="webworker" />
// Opens a CBR (RAR) off the main thread and unpacks its pages when they're
// asked for. One worker stays alive per opened comic. Everything stays in the
// browser.

import { UnrarError } from "node-unrar-js";
import { getUnrar } from "node-unrar-js/esm/js/unrar.singleton";
import { byPageName, imageType } from "./imageTypes";
import { MAX_SOLID_RAR_BYTES } from "./limits";
import { RarFile } from "./rar";
import type { ArchiveErrorCode, RarRequest, RarResponse } from "./types";

let rar: RarFile | null = null;
/** Pages of a solid archive, which all have to be unpacked when it's opened. */
const unpacked = new Map<string, Blob>();

class RarError extends Error {
  code: ArchiveErrorCode;
  constructor(code: ArchiveErrorCode) {
    super(code);
    this.code = code;
  }
}

const toBlob = (name: string, chunks: Uint8Array[]) =>
  new Blob(chunks as BlobPart[], { type: imageType(name)! });

/** Open the archive and return its page names in reading order. */
async function open(file: File): Promise<string[]> {
  const res = await fetch("/unrar.wasm");
  if (!res.ok) throw new Error(`unrar.wasm: HTTP ${res.status}`);
  const unrar = await getUnrar({ wasmBinary: await res.arrayBuffer() });
  const reader = new FileReaderSync();
  rar = new RarFile(
    unrar,
    (start, end) => new Uint8Array(reader.readAsArrayBuffer(file.slice(start, end))),
    file.size
  );

  const { solid, split, files } = rar.list();
  if (split) throw new RarError("corrupt");
  const pages = files.filter((h) => imageType(h.name));
  if (pages.length === 0) throw new RarError("no-images");
  if (pages.some((h) => h.flags.encrypted)) throw new RarError("encrypted");

  const names = pages.map((h) => h.name);
  if (solid) {
    if (file.size > MAX_SOLID_RAR_BYTES) throw new RarError("rar-too-big");
    for (const { name, chunks } of rar.unpack(names)) unpacked.set(name, toBlob(name, chunks));
  }
  return names.sort(byPageName);
}

function loadPage(name: string): Blob {
  const page = unpacked.get(name);
  if (page) return page;
  if (!rar) throw new Error("No archive is open");
  return toBlob(name, rar.readFile(name));
}

self.onmessage = async ({ data }: MessageEvent<RarRequest>) => {
  const { id } = data;
  const reply = (response: RarResponse) => self.postMessage(response);
  try {
    if (data.kind === "open") reply({ id, ok: true, names: await open(data.file) });
    else reply({ id, ok: true, page: loadPage(data.name) });
  } catch (e) {
    let code: ArchiveErrorCode = "corrupt";
    if (e instanceof RarError) code = e.code;
    else if (e instanceof UnrarError && /PASSWORD/.test(e.reason)) code = "encrypted";
    else console.error("Studio: could not read archive", e);
    reply({ id, ok: false, code });
  }
};
