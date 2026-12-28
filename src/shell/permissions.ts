// Owners and permissions for the pretend file system. Every command goes through this guard.
import type { IFileSystem, InMemoryFs } from "just-bash/browser";
import { type Disk, blocksOf, usageOf } from "./storageCommands.ts";

export const HOME = "/home/player";

/** Everyone in Shellwood, with their groups. The first group is their own. */
export const people: Record<string, string[]> = {
  root: ["root"],
  player: ["player", "helpers"],
  rosa: ["rosa", "cooks"],
  hugo: ["hugo", "guards"],
  iris: ["iris", "musicians"],
};
export const groupNames = [...new Set(Object.values(people).flat())];

export interface Lock {
  owner: string;
  group: string;
  letters: string; // such as "rw-r--r--"
}

const READ = 4, WRITE = 2, RUN = 1;
export const toLetters = (mode: number): string => [...Array(9)].map((_, i) => (mode & (256 >> i) ? "rwx"[i % 3] : "-")).join("");
export const toMode = (letters: string): number => [...letters].reduce((mode, letter, i) => (letter === "-" ? mode : mode | (256 >> i)), 0);

const parentOf = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";
type Code = "EACCES" | "EPERM" | "ENOSPC";
const reasons: Record<Code, string> = { EACCES: "Permission denied", EPERM: "Operation not permitted", ENOSPC: "No space left on device" };
const problem = (code: Code, path: string) =>
  Object.assign(new Error(`${code}: ${reasons[code].toLowerCase()}, open '${path}'`), { code });

/** Nothing can be saved on a full "disk". "locks" gives some paths an owner, a group and permissions: { "/home/player/a.txt": "rosa:cooks rw-r-----" }. */
export function guardFiles(raw: InMemoryFs, locks: Record<string, string> = {}, disk?: Disk) {
  const owners = new Map<string, { owner: string; group: string }>();
  let user = "player";
  let refused: { path: string; code: Code }[] = [];

  const clean = (path: string) => raw.resolvePath("/", path);
  const inside = (path: string) => raw.getAllPaths().filter((p) => p.startsWith(`${path}/`));
  const ownerOf = (path: string) => owners.get(path) ?? (path === HOME || path.startsWith(`${HOME}/`) ? { owner: "player", group: "player" } : { owner: "root", group: "root" });
  const own = (path: string, owner = user) => { owners.set(path, { owner, group: people[owner][0] }); };
  const modeOf = async (path: string) => (await raw.stat(path)).mode & 0o777;

  /** What the current user may do with something that exists: a sum of READ, WRITE and RUN. */
  const rights = async (path: string): Promise<number> => {
    const mode = await modeOf(path);
    if (user === "root") return (await raw.stat(path)).isDirectory || mode & 0o111 ? 7 : READ | WRITE;
    const { owner, group } = ownerOf(path);
    return (owner === user ? mode >> 6 : people[user].includes(group) ? mode >> 3 : mode) & 7;
  };
  const refuse = (path: string, code: Code = "EACCES") => { refused.push({ path, code }); return problem(code, path); };
  /** Every directory above a path must let the user through. */
  const reach = async (path: string) => {
    for (let at = parentOf(path); at !== "/"; at = parentOf(at)) if ((await raw.exists(at)) && !((await rights(at)) & RUN)) throw refuse(path);
  };
  const need = async (path: string, right: number) => {
    await reach(path);
    if ((await raw.exists(path)) && ((await rights(path)) & right) !== right) throw refuse(path);
  };
  /** Making, moving and deleting change the directory around a file. */
  const needParent = async (path: string) => {
    await reach(path);
    const parent = parentOf(path);
    if ((await raw.exists(parent)) && ((await rights(parent)) & (WRITE | RUN)) !== (WRITE | RUN)) throw refuse(path);
  };
  const needWrite = async (path: string) => { if (await raw.exists(path)) await need(path, WRITE); else await needParent(path); };
  /** Stops a change if the disk has no room for this many bytes in "path". */
  const needRoom = async (path: string, bytes: number, extra = 0) => {
    if (!disk || !path.startsWith(`${disk.mount}/`)) return;
    const old = (await raw.exists(path)) ? await raw.stat(path) : null, before = old && !old.isDirectory ? old.size : 0;
    const grows = blocksOf({ isDirectory: false, size: bytes + extra * before }) - blocksOf({ isDirectory: false, size: before });
    if (grows > 0 && (await usageOf(raw, disk.mount)) + grows > disk.size) throw refuse(path, "ENOSPC");
  };
  const lengthOf = (content: string | Uint8Array) => (typeof content === "string" ? new TextEncoder().encode(content).length : content.length);
  const created = async <T>(path: string, change: () => Promise<T>): Promise<T> => {
    const before = new Set(raw.getAllPaths());
    const result = await change();
    if (!before.has(path)) for (const p of raw.getAllPaths()) if (!before.has(p)) own(p);
    return result;
  };
  const forget = (path: string) => { for (const p of [path, ...owners.keys()]) if (p === path || p.startsWith(`${path}/`)) owners.delete(p); };

  const guarded: Partial<IFileSystem> = {
    async readFile(path, options) { await need(clean(path), READ); return raw.readFile(path, options); },
    async readFileBytes(path) { await need(clean(path), READ); return raw.readFileBytes(path); },
    async readFileBuffer(path) { await need(clean(path), READ); return raw.readFileBuffer(path); },
    async writeFile(path, content, options) {
      await needWrite(clean(path));
      await needRoom(clean(path), lengthOf(content));
      return created(clean(path), () => raw.writeFile(path, typeof content === "string" ? explain(content) : content, options));
    },
    async appendFile(path, content, options) {
      await needWrite(clean(path));
      await needRoom(clean(path), lengthOf(content), 1);
      return created(clean(path), () => raw.appendFile(path, typeof content === "string" ? explain(content) : content, options));
    },
    async exists(path) { try { await reach(clean(path)); } catch { return false; } return raw.exists(path); },
    async stat(path) { await reach(clean(path)); return seen(path, await raw.stat(path)); },
    async lstat(path) { await reach(clean(path)); return seen(path, await raw.lstat(path)); },
    async readdir(path) { await need(clean(path), READ); return raw.readdir(path); },
    async readdirWithFileTypes(path) { await need(clean(path), READ); return raw.readdirWithFileTypes(path); },
    async mkdir(path, options) { await needParent(clean(path)); return created(clean(path), () => raw.mkdir(path, options)); },
    async createExclusive(path, options) { await needParent(clean(path)); return created(clean(path), () => raw.createExclusive(path, options)); },
    async rm(path, options) {
      const target = clean(path);
      await needParent(target);
      // To empty a directory, the user must be allowed to change it
      for (const p of [target, ...inside(target)]) if (inside(p).length > 0) await need(p, READ | WRITE | RUN);
      await raw.rm(path, options);
      forget(target);
    },
    async cp(from, to, options) {
      const source = clean(from), target = clean(to);
      for (const p of [source, ...inside(source)]) await need(p, READ);
      await needWrite(target);
      await needRoom(target, await usageOf(raw, source));
      return created(target, () => raw.cp(from, to, options));
    },
    async mv(from, to) {
      const source = clean(from), target = clean(to);
      await needParent(source);
      await needParent(target);
      const moved = [source, ...inside(source)].map((p) => [target + p.slice(source.length), ownerOf(p)] as const);
      await raw.mv(from, to);
      forget(source); forget(target);
      for (const [p, lock] of moved) owners.set(p, lock);
    },
    async chmod(path, mode) {
      const target = clean(path);
      await reach(target);
      if (user !== "root" && (await raw.exists(target)) && ownerOf(target).owner !== user) throw refuse(target, "EPERM");
      return raw.chmod(path, mode);
    },
    async utimes(path, atime, mtime) { await needWrite(clean(path)); return raw.utimes(path, atime, mtime); },
  };

  /** The shell and "test" look at the owner's letters, so show them what the current user may do. */
  const seen = async <T extends { mode: number }>(path: string, info: T): Promise<T> => {
    if (ownerOf(clean(path)).owner === user) return info;
    const mine = await rights(clean(path));
    return { ...info, mode: (info.mode & (mine & RUN ? ~0o700 : ~0o711)) | (mine << 6) };
  };

  /** The library says "No such file" for everything it cannot open. This gives the real reason. */
  function explain(text: string): string {
    if (refused.length === 0) return text;
    return text.split("\n").map((line) => {
      const plain = line.replace(/EACCES: permission denied, \w+ '[^']*'/, "Permission denied").replace(/EPERM: operation not permitted, \w+ '[^']*'/, "Operation not permitted").replace(/ENOSPC: no space left on device, \w+ '[^']*'/, "No space left on device");
      const name = plain.match(/^[\w.-]+: (?:cannot \w+ )?'?(.+?)'?: No such file or directory$/)?.[1];
      const reason = name && refused.find((r) => r.path === clean(name) || r.path.endsWith(`/${name.replace(/^(\.\.?\/)+|\/$/g, "")}`));
      if (!reason) return plain;
      return reason.code === "EPERM" ? plain.replace("cannot access", "changing permissions of").replace("No such file or directory", reasons.EPERM) : plain.replace("No such file or directory", reasons[reason.code]);
    }).join("\n");
  }

  for (const [path, text] of Object.entries(locks)) {
    const [who, letters] = text.split(" "), [owner, group] = who.split(":");
    owners.set(path, { owner, group });
    void raw.chmod(path, toMode(letters)); // the change itself happens at once
  }

  return {
    fs: new Proxy(raw, { get: (target, key) => {
      const own = guarded[key as keyof IFileSystem] ?? Reflect.get(target, key);
      return typeof own === "function" ? (own as (...args: unknown[]) => unknown).bind(target) : own;
    } }) as unknown as IFileSystem,
    explain,
    getUser: () => user,
    /** Starts a new command as the player. */
    begin: () => { user = "player"; refused = []; },
    async as<T>(name: string, action: () => Promise<T>): Promise<T> {
      const before = user;
      user = name;
      try { return await action(); } finally { user = before; }
    },
    async canEnter(path: string): Promise<boolean> {
      try { await need(clean(path), RUN); return true; } catch { return false; }
    },
    async lockOf(path: string): Promise<Lock> {
      return { ...ownerOf(clean(path)), letters: toLetters(await modeOf(path)) };
    },
    /** Only root may give a file away. An owner may choose one of their own groups. */
    async setOwner(path: string, owner: string | undefined, group: string | undefined, everything: boolean): Promise<void> {
      const target = clean(path);
      await reach(target);
      const now = ownerOf(target);
      if (user !== "root" && (owner || now.owner !== user || !group || !people[user].includes(group))) throw refuse(target, "EPERM");
      for (const p of everything ? [target, ...inside(target)] : [target]) {
        const old = ownerOf(p);
        owners.set(p, { owner: owner ?? old.owner, group: group ?? old.group });
      }
    },
  };
}

export type Guard = ReturnType<typeof guardFiles>;
