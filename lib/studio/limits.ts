/**
 * CBZ pages are read from the file one at a time, so a CBZ of any size is fine.
 * CBR (RAR) is still unpacked whole in browser memory, which takes several
 * times the file's size at its peak: 100 MB covers one issue at full digital
 * quality and keeps that peak low enough for most phones.
 */
export const MAX_RAR_MB = 100;
export const MAX_RAR_BYTES = MAX_RAR_MB * 1024 * 1024;
