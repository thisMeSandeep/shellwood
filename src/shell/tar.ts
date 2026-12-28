// Reads and writes real tar archives, as bytes.
import { gunzipSync, gzipSync } from "./zlib.ts";

export interface Member { name: string; data: Uint8Array; directory?: boolean; mode?: number; owner?: string; group?: string; time?: number }

const BLOCK = 512;
const encode = (text: string) => new TextEncoder().encode(text), decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
export const isPacked = (bytes: Uint8Array): boolean => bytes[0] === 0x1f && bytes[1] === 0x8b;

function header({ name, data, directory, mode, owner = "player", group = "player", time = 0 }: Member): Uint8Array {
  const block = new Uint8Array(BLOCK), put = (at: number, text: string) => block.set(encode(text), at);
  const number = (at: number, length: number, value: number) => put(at, value.toString(8).padStart(length - 1, "0"));
  put(0, directory ? `${name.replace(/\/$/, "")}/` : name);
  number(100, 8, mode ?? (directory ? 0o755 : 0o644)); number(108, 8, 1000); number(116, 8, 1000); number(124, 12, directory ? 0 : data.length); number(136, 12, Math.floor(time / 1000));
  put(148, "        "); put(156, directory ? "5" : "0"); put(257, "ustar"); put(263, "00"); put(265, owner); put(297, group);
  put(148, `${block.reduce((sum, byte) => sum + byte, 0).toString(8).padStart(6, "0")}\0 `);
  return block;
}

export function writeTar(members: Member[], packed: boolean): Uint8Array {
  const parts = members.flatMap((m) => [header(m), m.directory ? new Uint8Array() : m.data, new Uint8Array(m.directory ? 0 : (BLOCK - (m.data.length % BLOCK)) % BLOCK)]);
  parts.push(new Uint8Array(BLOCK * 2));
  const all = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let at = 0;
  for (const part of parts) { all.set(part, at); at += part.length; }
  return packed ? gzipSync(all) : all;
}

/** Returns null if this is not a tar archive. */
export function readTar(bytes: Uint8Array): Member[] | null {
  let all = bytes;
  if (isPacked(bytes)) try { all = gunzipSync(bytes); } catch { return null; }
  if (all.length < BLOCK * 2 || (all[0] && decode(all.subarray(257, 262)) !== "ustar")) return null;
  const members: Member[] = [];
  for (let at = 0; at + BLOCK <= all.length && all[at];) {
    const text = (from: number, length: number) => decode(all.subarray(at + from, at + from + length)).split("\0")[0];
    const size = parseInt(text(124, 12), 8) || 0, directory = text(156, 1) === "5";
    members.push({ name: text(0, 100), data: all.slice(at + BLOCK, at + BLOCK + size), directory, mode: parseInt(text(100, 8), 8), owner: text(265, 32), group: text(297, 32), time: parseInt(text(136, 12), 8) * 1000 });
    at += BLOCK + Math.ceil(size / BLOCK) * BLOCK;
  }
  return members;
}

/** Makes an archive for a stage. The files of a directory come after it. */
export function packFiles(files: Record<string, string>): Uint8Array {
  const directories = new Set(Object.keys(files).flatMap((path) => path.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/"))));
  return writeTar([...[...directories].map((name) => ({ name, directory: true, data: new Uint8Array() })), ...Object.entries(files).map(([name, text]) => ({ name, data: encode(text) }))].sort((a, b) => (a.name < b.name ? -1 : 1)), true);
}
