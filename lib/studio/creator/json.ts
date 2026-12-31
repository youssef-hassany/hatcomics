// Prints elements as JSON that's pleasant to read: points stay on one line.

type Options = {
  /** Cut long lists of points short. For looking at, not for copying. */
  short?: boolean;
};

const flat = (v: unknown[]) => v.every((x) => typeof x === "number" || (Array.isArray(x) && x.every((y) => typeof y === "number")));

/** Two decimals are plenty on screen, and stop numbers jumping about while dragging. */
const num = (n: number, short?: boolean) => String(short ? Math.round(n * 100) / 100 : n);

function inline(list: unknown[], short?: boolean): string {
  const show = short && list.length > 6 ? list.slice(0, 4) : list;
  const parts = show.map((x) => (Array.isArray(x) ? `[${x.map((n) => num(n as number, short)).join(", ")}]` : num(x as number, short)));
  if (show.length < list.length) parts.push(`… ${list.length - show.length} more`);
  return `[${parts.join(", ")}]`;
}

export function printData(value: unknown, options: Options = {}, indent = ""): string {
  const deeper = `${indent}  `;
  if (typeof value === "number") return num(value, options.short);
  if (typeof value === "string") return options.short && value.length > 200 ? JSON.stringify(`${value.slice(0, 60)}… ${Math.round(value.length / 1024)} KB`) : JSON.stringify(value);
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) {
    if (!value.length) return "[]";
    if (flat(value)) return inline(value, options.short);
    return `[\n${value.map((v) => deeper + printData(v, options, deeper)).join(",\n")}\n${indent}]`;
  }
  const entries = Object.entries(value).filter(([, v]) => v !== undefined);
  if (!entries.length) return "{}";
  return `{\n${entries.map(([k, v]) => `${deeper}${JSON.stringify(k)}: ${printData(v, options, deeper)}`).join(",\n")}\n${indent}}`;
}

export type Token = { text: string; kind: "key" | "string" | "number" | "word" | "plain" };

/** Split JSON into coloured pieces. */
export function tokens(json: string): Token[] {
  const out: Token[] = [];
  const re = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:e[+-]?\d+)?)|\b(true|false|null)\b/gi;
  let at = 0;
  for (const m of json.matchAll(re)) {
    if (m.index > at) out.push({ text: json.slice(at, m.index), kind: "plain" });
    if (m[1]) {
      out.push({ text: m[1], kind: m[2] ? "key" : "string" });
      if (m[2]) out.push({ text: m[2], kind: "plain" });
    } else out.push({ text: m[0], kind: m[3] ? "number" : "word" });
    at = m.index + m[0].length;
  }
  if (at < json.length) out.push({ text: json.slice(at), kind: "plain" });
  return out;
}
