/**
 * Comics of any size open, because pages are read from the file one at a time.
 * The exception is a "solid" CBR, where every page depends on the ones before
 * it: it has to be unpacked whole into browser memory, so it's kept small
 * enough for most phones.
 */
export const MAX_SOLID_RAR_MB = 100;
export const MAX_SOLID_RAR_BYTES = MAX_SOLID_RAR_MB * 1024 * 1024;
