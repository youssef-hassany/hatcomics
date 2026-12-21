// Reads a CBR (RAR) from the file itself instead of loading it into memory.
// unrar runs as WebAssembly and asks for bytes synchronously, so this only
// works in a worker (FileReaderSync). See archive.worker.ts.

import { Extractor, type FileHeader, type SeekMethod } from "node-unrar-js";

const ARCHIVE = "archive.rar";
const ARCHIVE_FD = 1;
const PAGE_FD = 2;

/** Reads up to this size are headers; larger ones are page data. */
const SMALL_READ = 4096;
/** How much page data is read from the file at once. */
const WINDOW = 1024 * 1024;

/** Reads a range of the file, however the platform does it. */
export type ReadRange = (start: number, end: number) => Uint8Array;

/**
 * The archive's bytes. unrar walks every file header to find a page, so small
 * reads are kept (a few KB per page): after the first pass that walk doesn't
 * touch the file. Page data goes through one reused window.
 */
class ArchiveBytes {
  pos = 0;
  readonly size: number;
  private readRange: ReadRange;
  private blocks = new Map<number, Uint8Array>();
  private window: Uint8Array = new Uint8Array(0);
  private windowStart = 0;

  constructor(readRange: ReadRange, size: number) {
    this.readRange = readRange;
    this.size = size;
  }

  private block(n: number): Uint8Array {
    let bytes = this.blocks.get(n);
    if (!bytes) {
      const start = n * SMALL_READ;
      bytes = this.readRange(start, Math.min(this.size, start + SMALL_READ));
      this.blocks.set(n, bytes);
    }
    return bytes;
  }

  /** Copies up to `size` bytes from the current position into `target`. */
  readInto(target: Uint8Array, at: number, size: number): number {
    const end = Math.min(this.size, this.pos + size);
    const total = Math.max(0, end - this.pos);
    const small = size <= SMALL_READ;
    while (this.pos < end) {
      let part: Uint8Array;
      if (small) {
        const n = Math.floor(this.pos / SMALL_READ);
        const from = this.pos - n * SMALL_READ;
        part = this.block(n).subarray(from, from + end - this.pos);
      } else {
        if (this.pos < this.windowStart || this.pos >= this.windowStart + this.window.length) {
          this.windowStart = this.pos;
          this.window = this.readRange(this.pos, Math.min(this.size, this.pos + WINDOW));
        }
        const from = this.pos - this.windowStart;
        part = this.window.subarray(from, from + end - this.pos);
      }
      if (part.length === 0) throw new Error("The file ended early");
      target.set(part, at);
      at += part.length;
      this.pos += part.length;
    }
    return total;
  }
}

/** A RAR archive whose files are unpacked one at a time. */
export class RarFile extends Extractor {
  protected _filePath = ARCHIVE;
  private bytes: ArchiveBytes;
  private output: Uint8Array[] = [];
  private written = 0;

  /** `unrar` is the loaded WebAssembly module, from getUnrar(). */
  constructor(unrar: any, readRange: ReadRange, size: number) {
    super(unrar);
    this.bytes = new ArchiveBytes(readRange, size);
    unrar.extractor = this; // where the module looks for the callbacks below
  }

  /**
   * Every file in the archive. `solid` means each one depends on those before
   * it; `split` means this is only one part of a larger archive.
   */
  list(): { solid: boolean; split: boolean; files: FileHeader[] } {
    const { arcHeader, fileHeaders } = this.getFileList();
    const files = [...fileHeaders].filter((h) => !h.flags.directory);
    const solid = arcHeader.flags.solid || files.some((h) => h.flags.solid);
    return { solid, split: arcHeader.flags.volume, files };
  }

  /** Unpack one file. In a solid archive this has to unpack the ones before it too. */
  readFile(name: string): Uint8Array[] {
    // Read to the end, not just the first item, so the archive gets closed.
    const [file] = [...this.unpack([name])];
    if (!file) throw new Error(`Not in the archive: ${name}`);
    return file.chunks;
  }

  /** Unpack several files in one pass, in the order they're stored. */
  *unpack(names: string[]): Generator<{ name: string; chunks: Uint8Array[] }> {
    // The library's generator closes the archive once it has been read to the end.
    for (const { fileHeader } of this.extract({ files: names }).files) {
      const chunks = this.output;
      this.output = [];
      yield { name: fileHeader.name, chunks };
    }
  }

  // Callbacks from the WebAssembly module.

  protected open(name: string): number {
    if (name !== ARCHIVE) return 0; // e.g. the next part of a split archive
    this.bytes.pos = 0;
    return ARCHIVE_FD;
  }

  protected create(): number {
    this.output = [];
    this.written = 0;
    return PAGE_FD;
  }

  protected closeFile(): void {}

  protected read(fd: number, buf: number, size: number): number {
    return fd === ARCHIVE_FD ? this.bytes.readInto(this.unrar.HEAPU8, buf, size) : -1;
  }

  protected write(fd: number, buf: number, size: number): boolean {
    if (fd !== PAGE_FD) return false;
    this.output.push(this.unrar.HEAPU8.slice(buf, buf + size));
    this.written += size;
    return true;
  }

  protected tell(fd: number): number {
    return fd === ARCHIVE_FD ? this.bytes.pos : this.written;
  }

  protected seek(fd: number, pos: number, method: SeekMethod): boolean {
    if (fd !== ARCHIVE_FD) return false;
    const from = method === "SET" ? 0 : method === "CUR" ? this.bytes.pos : this.bytes.size;
    // The library counts back from the end with a positive number.
    const next = method === "END" ? from - pos : from + pos;
    if (next < 0 || next > this.bytes.size) return false;
    this.bytes.pos = next;
    return true;
  }
}
