// Commands about disk space, memory and archives, which the shell library does not have or does not have right.
import { type InMemoryFs, defineCommand } from "just-bash/browser";
import type { Guard } from "./permissions.ts";
import { type Member, isPacked, readTar, writeTar } from "./tar.ts";

/** A second disk with a fixed size. Its files are in the directory "mount". */
export interface Disk { mount: string; size: number }
export interface Memory { total: number; used: number; free: number; cache: number; available: number } // in MiB

const K = 1024, M = K * K, BLOCK = 4 * K;
const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });

/** Sizes that people can read, rounded up as du and df do: 4.0K, 196K, 1.4M. */
export function human(bytes: number): string {
  let value = bytes, unit = 0;
  while (value >= K) { value /= K; unit++; }
  const text = unit === 0 ? String(value) : value < 9.95 ? (Math.ceil(value * 10 - 1e-9) / 10).toFixed(1) : String(Math.ceil(value));
  return text + ["", "K", "M", "G"][unit];
}

/** Every file fills whole blocks of the disk, and a directory needs one too. */
export const blocksOf = (info: { isDirectory: boolean; size: number }): number => (info.isDirectory ? BLOCK : Math.ceil(info.size / BLOCK) * BLOCK);
export async function usageOf(raw: InMemoryFs, directory: string): Promise<number> {
  let sum = 0;
  for (const path of raw.getAllPaths()) if (path === directory || path.startsWith(`${directory}/`)) sum += blocksOf(await raw.lstat(path));
  return sum;
}

const help: Record<string, string> = {
  df: "df - print how much room is left on each disk\nUsage: df [OPTION]... [FILE]...\nWith a FILE, df prints only the disk that holds it.\nOptions:\n  -h            print sizes that people can read, such as 196K or 1.4M\n",
  du: "du - print how much room files and directories need\nUsage: du [OPTION]... [FILE]...\nOptions:\n  -s            only one line for each FILE\n  -h            print sizes that people can read, such as 196K or 1.4M\n  -a            also print files, not only directories\n  -c            print the sum at the end\n  -d NUMBER     do not go deeper than NUMBER directories\n",
  free: "free - print how much memory is used\nUsage: free [OPTION]\nOptions:\n  -h            print sizes that people can read\n  -m            print sizes in mebibytes\n",
  tar: "tar - put many files into one archive, and take them out\nUsage: tar -czf ARCHIVE FILE...\n       tar -tf ARCHIVE\n       tar -xzf ARCHIVE\nOptions:\n  -c            create an archive\n  -t            list what is in it\n  -x            extract the files\n  -z            use gzip, so the archive becomes smaller\n  -f ARCHIVE    the name of the archive\n  -v            print each name\n  -C DIRECTORY  go to this directory first\n",
};

export function storageCommands(guard: Guard, raw: InMemoryFs, memory: () => Memory, disk?: Disk) {
  const command = (name: string, run: Parameters<typeof defineCommand>[1]) =>
    defineCommand(name, async (args, context) => (args.includes("--help") ? ok(help[name]) : run(args, context)));

  const df = command("df", async (args, context) => {
    const flags = args.filter((a) => /^-./.test(a)), wrong = flags.find((f) => !/^-[hk]+$/.test(f) && f !== "--human-readable");
    if (wrong) return fail(`df: invalid option -- '${wrong.replace(/^-+/, "")}'\nTry 'df --help' for more information.`);
    const readable = flags.some((f) => f.includes("h"));
    const own = disk ? await usageOf(raw, disk.mount) : 0;
    const disks = [
      { name: "/dev/sda1", size: 64 * M, used: 21 * M + (await usageOf(raw, "/home")) - own, mount: "/" },
      ...(disk ? [{ name: "/dev/sdb1", size: disk.size, used: own, mount: disk.mount }] : []),
    ];
    const problems: string[] = [], wanted = new Set<string>();
    for (const path of args.filter((a) => !flags.includes(a))) {
      const full = context.fs.resolvePath(context.cwd, path);
      if (!(await context.fs.exists(full))) problems.push(`df: ${path}: No such file or directory`);
      else wanted.add(disks.findLast((d) => d.mount === "/" || full === d.mount || full.startsWith(`${d.mount}/`))!.name);
    }
    const rows = disks.filter((d) => (wanted.size || problems.length ? wanted.has(d.name) : true)).map((d) => {
      const size = (n: number) => (readable ? human(n) : String(Math.ceil(n / K)));
      return [d.name, size(d.size), size(d.used), size(Math.max(0, d.size - d.used)), `${Math.ceil((d.used / d.size) * 100)}%`, d.mount];
    });
    const table = [["Filesystem", readable ? "Size" : "1K-blocks", "Used", readable ? "Avail" : "Available", "Use%", "Mounted on"], ...rows];
    const widths = table[0].map((_, i) => Math.max(i === 0 ? 14 : i === 4 ? 4 : 5, ...table.map((r) => r[i].length)));
    const stdout = rows.length ? table.map((r) => r.map((cell, i) => (i === 0 ? cell.padEnd(widths[0]) : i === 5 ? cell : cell.padStart(widths[i]))).join(" ")).join("\n") + "\n" : "";
    return { stdout, stderr: problems.map((p) => `${p}\n`).join(""), exitCode: problems.length ? 1 : 0 };
  });

  const du = command("du", async (args, context) => {
    let summary = false, readable = false, all = false, total = false, depth = Infinity;
    const paths: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i], deep = a.match(/^(?:-d|--max-depth=)(\d*)$/);
      if (deep) { const n = deep[1] || args[++i]; if (!/^\d+$/.test(n ?? "")) return fail(`du: invalid maximum depth '${n ?? ""}'`); depth = Number(n); }
      else if (/^-[shackx]+$/.test(a)) { summary ||= a.includes("s"); readable ||= a.includes("h"); all ||= a.includes("a"); total ||= a.includes("c"); }
      else if (a.startsWith("-") && a !== "-") return fail(`du: invalid option -- '${a.replace(/^-+/, "")}'\nTry 'du --help' for more information.`);
      else paths.push(a);
    }
    if (summary) depth = 0;
    const lines: string[] = [], problems: string[] = [];
    const show = (bytes: number, name: string) => lines.push(`${readable ? human(bytes) : Math.ceil(bytes / K)}\t${name}\n`);
    const walk = async (full: string, name: string, level: number): Promise<number> => {
      const info = await context.fs.lstat(full);
      let sum = blocksOf(info);
      if (info.isDirectory) {
        const names = await context.fs.readdir(full).catch(() => { problems.push(`du: cannot read directory '${name}': Permission denied`); return [] as string[]; });
        for (const child of names.sort()) sum += await walk(`${full === "/" ? "" : full}/${child}`, `${name.replace(/\/$/, "")}/${child}`, level + 1);
      }
      if (level <= depth && (info.isDirectory || all || level === 0)) show(sum, name);
      return sum;
    };
    let sum = 0;
    for (const path of paths.length ? paths : ["."]) {
      const full = context.fs.resolvePath(context.cwd, path);
      if (await context.fs.exists(full)) sum += await walk(full, path, 0);
      else problems.push(`du: cannot access '${path}': No such file or directory`);
    }
    if (total) show(sum, "total");
    return { stdout: lines.join(""), stderr: problems.map((p) => `${p}\n`).join(""), exitCode: problems.length ? 1 : 0 };
  });

  /** The library forgets the letter when a word comes after the size, as in "2M  photos". */
  const sort = defineCommand("sort", async (args, context) => {
    const flags = args.filter((a) => /^-./.test(a)), paths = args.filter((a) => !flags.includes(a));
    if (!flags.some((f) => f.includes("h")) || flags.some((f) => !/^-[hr]+$|^--human-numeric-sort$|^--reverse$/.test(f))) return context.origCommand!(args);
    let text = "";
    const problems: string[] = [];
    if (paths.length === 0) text = context.stdin as unknown as string;
    for (const path of paths) {
      try { const part = await context.fs.readFile(context.fs.resolvePath(context.cwd, path)); text += part && !part.endsWith("\n") ? `${part}\n` : part; }
      catch { problems.push(`sort: cannot read: ${path}: No such file or directory\n`); }
    }
    if (problems.length) return { stdout: "", stderr: problems.join(""), exitCode: 2 };
    const value = (line: string) => { const [, number, unit] = line.match(/^\s*(-?[\d.]+)([KMGT]?)/i) ?? [null, "0", ""]; return Number(number) * K ** " KMGT".indexOf(unit.toUpperCase() || " "); };
    const lines = text.replace(/\n$/, "").split("\n").sort((a, b) => value(a) - value(b) || (a < b ? -1 : a > b ? 1 : 0));
    if (flags.some((f) => /^-\w*r|reverse/.test(f))) lines.reverse();
    return ok(text ? `${lines.join("\n")}\n` : "");
  });

  const free = command("free", async (args) => {
    const wrong = args.find((a) => !/^-[hmk]$/.test(a));
    if (wrong) return fail(`free: invalid option -- '${wrong.replace(/^-+/, "")}'\nTry 'free --help' for more information.`);
    const size = (n: number) => (args.includes("-h") ? (n === 0 ? "0B" : n >= 1000 ? `${(n / K).toFixed(1)}Gi` : `${n}Mi`) : String(args.includes("-m") ? n : n * K));
    const now = memory(), row = (name: string, cells: string[]) => `${name.padEnd(8)}${cells.map((c) => c.padStart(12)).join("")}\n`;
    return ok(row("", ["total", "used", "free", "shared", "buff/cache", "available"])
      + row("Mem:", [now.total, now.used, now.free, 2, now.cache, now.available].map(size)) + row("Swap:", [500, 0, 500].map(size)));
  });

  const tar = command("tar", async (args, context) => {
    let mode = "", zip = false, loud = false, archive: string | undefined, folder = context.cwd;
    const names: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const long = { "--create": "c", "--list": "t", "--extract": "x", "--gzip": "z", "--verbose": "v", "--file": "f", "--directory": "C" }[args[i].split("=")[0]];
      if (!long && !/^-\w/.test(args[i]) && !(i === 0 && /^[ctxzvf]+$/.test(args[i]))) { names.push(args[i]); continue; }
      const letters = long ?? args[i].replace(/^-/, "");
      for (let k = 0; k < letters.length; k++) {
        const letter = letters[k];
        if ("ctx".includes(letter)) { if (mode && mode !== letter) return fail("tar: You may not specify more than one '-Acdtrux' option\nTry 'tar --help' for more information.", 2); mode = letter; }
        else if (letter === "z") zip = true;
        else if (letter === "v") loud = true;
        else if (letter === "f" || letter === "C") {
          // The rest of the word is the name, or the next word is
          const value = args[i].startsWith("--") && args[i].includes("=") ? args[i].slice(args[i].indexOf("=") + 1) : args[i].startsWith("-") && !long && letters.slice(k + 1) ? letters.slice(k + 1) : args[++i];
          if (!value) return fail(`tar: option requires an argument -- '${letter}'\nTry 'tar --help' for more information.`, 2);
          if (letter === "f") archive = value;
          else {
            folder = context.fs.resolvePath(folder, value);
            if (!(await context.fs.exists(folder))) return fail(`tar: ${value}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now`, 2);
          }
          break;
        } else return fail(`tar: invalid option -- '${letter}'\nTry 'tar --help' for more information.`, 2);
      }
    }
    if (!mode) return fail("tar: You must specify one of the '-Acdtrux' options\nTry 'tar --help' for more information.", 2);
    if (!archive) return fail("tar: The name of the archive is missing. Put it after -f.", 2);
    const path = context.fs.resolvePath(context.cwd, archive), over = "tar: Exiting with failure status due to previous errors", problems: string[] = [];
    const reason = async (error: unknown, full: string) => ((error as { code?: string }).code === "ENOSPC" ? "No space left on device" : (error as { code?: string }).code === "EACCES" ? "Permission denied" : (await raw.exists(full)) ? "Is a directory" : "No such file or directory");
    const isFolder = async (full: string) => (await context.fs.exists(full)) && (await context.fs.stat(full)).isDirectory;

    if (mode === "c") {
      if (names.length === 0) return fail("tar: Cowardly refusing to create an empty archive\nTry 'tar --help' for more information.", 2);
      if (await isFolder(path)) return fail(`tar: ${archive}: Cannot open: Is a directory\ntar: Error is not recoverable: exiting now`, 2);
      const members: Member[] = [];
      const add = async (full: string, name: string): Promise<void> => {
        if (full === path) return void problems.push(`tar: ${name}: file is the archive; not dumped`);
        try {
          const info = await context.fs.stat(full), lock = await guard.lockOf(full);
          const member = { name, directory: info.isDirectory, mode: info.mode & 0o777, owner: lock.owner, group: lock.group, time: info.mtime.getTime() };
          const children = info.isDirectory ? (await context.fs.readdir(full)).sort() : [];
          members.push({ ...member, data: info.isDirectory ? new Uint8Array() : await context.fs.readFileBuffer(full) });
          for (const child of children) await add(`${full}/${child}`, `${name.replace(/\/$/, "")}/${child}`);
        } catch (error) { problems.push(`tar: ${name}: ${(error as { code?: string }).code === "EACCES" ? "Cannot open: Permission denied" : "Cannot stat: No such file or directory"}`); }
      };
      for (const name of names) await add(context.fs.resolvePath(folder, name), name.replace(/^\/+/, "").replace(/(.)\/+$/, "$1") || ".");
      try { await context.fs.writeFile(path, writeTar(members, zip)); } catch (error) { return fail(`tar: ${archive}: Cannot write: ${await reason(error, path)}\ntar: Error is not recoverable: exiting now`, 2); }
      const failed = problems.some((p) => !p.endsWith("not dumped"));
      return { stdout: loud ? members.map((m) => `${m.name}${m.directory ? "/" : ""}\n`).join("") : "", stderr: [...problems, ...(failed ? [over] : [])].map((p) => `${p}\n`).join(""), exitCode: failed ? 2 : 0 };
    }

    let bytes: Uint8Array;
    try { bytes = await context.fs.readFileBuffer(path); } catch (error) { return fail(`tar: ${archive}: Cannot open: ${await reason(error, path)}\ntar: Error is not recoverable: exiting now`, 2); }
    if (zip && !isPacked(bytes)) return fail("gzip: stdin: not in gzip format\ntar: Child returned status 1\ntar: Error is not recoverable: exiting now", 2);
    const members = readTar(bytes);
    if (!members) return fail(`tar: This does not look like a tar archive\n${over}`, 2);
    const clean = (name: string) => name.replace(/\/$/, ""), chosen = members.filter((m) => names.length === 0 || names.some((n) => clean(m.name) === clean(n) || m.name.startsWith(`${clean(n)}/`)));
    for (const name of names) if (!members.some((m) => clean(m.name) === clean(name) || m.name.startsWith(`${clean(name)}/`))) problems.push(`tar: ${name}: Not found in archive`);
    const lines: string[] = [];
    for (const m of chosen) {
      if (mode === "t" && loud) {
        const letters = [...Array(9)].map((_, i) => ((m.mode ?? 0) & (256 >> i) ? "rwx"[i % 3] : "-")).join(""), time = new Date(m.time ?? 0);
        const two = (n: number) => String(n).padStart(2, "0");
        lines.push(`${m.directory ? "d" : "-"}${letters} ${m.owner}/${m.group} ${String(m.data.length).padStart(8)} ${time.getFullYear()}-${two(time.getMonth() + 1)}-${two(time.getDate())} ${two(time.getHours())}:${two(time.getMinutes())} ${m.name}\n`);
      } else if (mode === "t" || loud) lines.push(`${m.name}\n`);
      if (mode === "t") continue;
      const full = context.fs.resolvePath(folder, clean(m.name));
      try {
        if (m.directory) { if (!(await context.fs.exists(full))) await context.fs.mkdir(full, { recursive: true }); continue; }
        const parent = full.slice(0, full.lastIndexOf("/")) || "/";
        if (!(await context.fs.exists(parent))) await context.fs.mkdir(parent, { recursive: true });
        await context.fs.writeFile(full, m.data);
        if (m.mode && m.mode !== 0o644) await context.fs.chmod(full, m.mode);
      } catch (error) { problems.push(`tar: ${m.name}: Cannot open: ${await reason(error, full)}`); }
    }
    return { stdout: lines.join(""), stderr: [...problems, ...(problems.length ? [over] : [])].map((p) => `${p}\n`).join(""), exitCode: problems.length ? 2 : 0 };
  });

  return [df, du, free, sort, tar];
}
