import { Bash, InMemoryFs, defineCommand } from "just-bash/browser";
import { castleCommands } from "./castleCommands.ts";
import { helpCommands } from "./helpCommands.ts";
import { expandAliases, recall } from "./lines.ts";
import { type LocalShell, type Network, type NetworkTools, connectNetwork } from "./network.ts";
import { HOME, type Lock, guardFiles } from "./permissions.ts";
import { type Key, type Programs, type ShellEvent, createProcesses, splitLine, today } from "./processes.ts";
import { type Disk, storageCommands } from "./storageCommands.ts";
import { packFiles, readTar } from "./tar.ts";

export { HOME };

export interface ShellResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  cwd: string;
  key?: Key; // the key that ended or paused the program in front
  program?: string; // the name of that program
  notice?: string; // news about background jobs
  host?: string; // the other computer where the player is now
  recalled?: string; // the whole command, if the player used !! or !5
  ran?: string; // what really ran, if the player used an alias, !! or !5
  saved?: boolean; // the player saved a file in nano
}

export interface GameShell {
  run(command: string): Promise<ShellResult>;
  /** A key for the program in front. Ctrl+C also stops a slow command. */
  press(key: Key): void;
  /** Saves the file that is open in nano. Returns what nano says about it. */
  save(text: string): Promise<string>;
  /** Live output, while a program runs. Returns a function that stops listening. */
  listen(listener: (event: ShellEvent) => void): () => void;
  takeNotices(): string;
  findProcess(name: string): { paused: boolean; background: boolean } | null;
  /** Stops every program, when the player leaves. */
  stopAll(): void;
  getCwd(): string;
  exists(path: string): Promise<boolean>;
  isDirectory(path: string): Promise<boolean>;
  readFile(path: string): Promise<string>;
  lockOf(path: string): Promise<Lock>;
  /** The names in a tar archive, or null if the file is not one. */
  archiveNames(path: string): Promise<string[] | null>;
  /** Names that could finish the last word of a command line. Directories end with "/". */
  complete(line: string): Promise<{ line: string; options: string[] }>;
  /** The shell of another computer in the network. */
  on(computer: string): GameShell;
}

const TIME_LIMIT = 4000;
/** Commands that may start a program, or move one between the front and the background. */
const MOVES = /^(sudo\s+)?(\S*\/\S+|(ba)?sh|sleep|fg|bg|top|ping|nano|less|more|%\S*)(\s|$)|\|\s*(less|more)(\s[^|]*)?$/;

/** What a stage gives to its shell, besides the files. */
export interface World {
  locks?: Record<string, string>;
  programs?: Programs;
  network?: Network;
  history?: string[]; // commands that somebody typed here before
  disk?: Disk;
  archives?: Record<string, Record<string, string>>; // packed files, and what is in them
}

export function createGameShell(files: Record<string, string>, startDirectory: string, world: World = {}): GameShell {
  const { network } = world;
  if (!network) return createLocalShell(files, startDirectory, world);
  return connectNetwork(network, (name, tools) => (name === network.name
    ? createLocalShell(files, startDirectory, world, tools)
    : createLocalShell({ [`${HOME}/.profile`]: "", ...network.computers[name].files }, HOME, {}, tools)));
}

/** Variables that belong to the library and not to the player. */
const INTERNAL = new Set(["IFS", "OSTYPE", "MACHTYPE", "HOSTTYPE", "HOSTNAME", "OPTIND", "SHELLOPTS", "BASHOPTS", "?", "_"]);
/** Lines that may change which variables a program gets. */
const CHANGES = /=|(^|[\s;&|])(export|declare|typeset|unset|source|\.)\s/;
const inQuotes = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;

/** The shell of one computer. */
function createLocalShell(files: Record<string, string>, startDirectory: string, world: World, tools?: NetworkTools): LocalShell {
  const raw = new InMemoryFs({ ...files, ...Object.fromEntries(Object.entries(world.archives ?? {}).map(([path, inside]) => [path, packFiles(inside)])) });
  const guard = guardFiles(raw, world.locks, world.disk);
  const processes = createProcesses(guard, raw, world.programs, tools?.live);
  const typed: string[] = [...(world.history ?? [])];
  /** "history 5" prints only the last 5 lines. */
  const history = defineCommand("history", async ([last]) => {
    if (last === "--help") return { stdout: "history - list the commands that were typed\nUsage: history [NUMBER]\nWith a NUMBER, only the last ones are printed.\n", stderr: "", exitCode: 0 };
    if (last !== undefined && !/^\d+$/.test(last)) return { stdout: "", stderr: `bash: history: ${last}: numeric argument required\n`, exitCode: 1 };
    const lines = typed.map((command, i) => `${String(i + 1).padStart(5)}  ${command}\n`);
    return { stdout: lines.slice(last === undefined ? 0 : Math.max(0, lines.length - Number(last))).join(""), stderr: "", exitCode: 0 };
  });
  /** Without a command, env prints only what programs get. The library would also print its own variables. */
  const env = (name: "env" | "printenv") => defineCommand(name, async (args, context) => {
    const given = Object.entries((context as unknown as { exportedEnv: Record<string, string> }).exportedEnv ?? {}).filter(([key]) => !INTERNAL.has(key));
    return args.length ? context.origCommand!(args) : { stdout: given.map(([key, value]) => `${key}=${value}\n`).join(""), stderr: "", exitCode: 0 };
  });
  /** Runs after a line of the player, and remembers which variables programs get. It passes the exit code on. */
  const remember = defineCommand("__remember", async (_, context) => {
    exported = new Set(Object.keys((context as unknown as { exportedEnv: Record<string, string> }).exportedEnv ?? {}));
    return { stdout: "", stderr: "", exitCode: Number((context.env as unknown as Map<string, string>).get("?") ?? 0) };
  });
  const people = tools?.people ?? `player   tty1         ${today()} 09:00\n`;
  const bash = new Bash({ fs: guard.fs, cwd: startDirectory, env: { HOME, USER: "player" }, customCommands: [...castleCommands(guard, raw), ...processes.commands, ...helpCommands(people), ...storageCommands(guard, raw, processes.memory, world.disk), ...(tools?.commands ?? []), history, env("env"), env("printenv"), remember] });
  void raw.chmod("/tmp", 0o777).catch(() => undefined); // everyone may use /tmp
  let cwd = startDirectory;
  // Each exec() starts fresh, so the variables (with PWD and OLDPWD) are carried to the next command.
  let variables: Record<string, string> = { HOME, USER: "player", SHELL: "/bin/bash", OLDPWD: startDirectory };
  let exported = new Set(Object.keys(variables)); // programs get only these
  let readSettings = `${HOME}/.bashrc` in files; // a new shell reads this file first
  let running: AbortController | null = null;

  const isDirectory = async (path: string) => {
    try {
      return (await raw.stat(path)).isDirectory;
    } catch {
      return false;
    }
  };

  /** Runs a whole command in the library, from its start to its end. */
  const exec = async (command: string): Promise<ShellResult> => {
    const controller = new AbortController();
    running = controller;
    const timer = setTimeout(() => controller.abort(), TIME_LIMIT);
    try {
      const names = Object.keys(variables), code = variables["?"] ?? "0";
      const own = names.filter((n) => !exported.has(n) && !INTERNAL.has(n) && /^[A-Za-z_]\w*$/.test(n)).map((n) => `${n}=${inQuotes(variables[n])}`);
      const line = `${own.length ? `${own.join(";")};(exit ${code})\n` : ""}${command}${CHANGES.test(command) && !/\\$/.test(command) ? "\n__remember" : ""}`;
      const result = await bash.exec(line, { cwd, env: Object.fromEntries(names.filter((n) => exported.has(n) || n === "?").map((n) => [n, variables[n]])), signal: controller.signal });
      const stderr = guard.explain(result.stderr).replace("<path> already exists", "the new file already exists"), next = result.env.PWD ?? cwd;
      if (next !== cwd && !(await guard.canEnter(next))) {
        return { command, stdout: result.stdout, stderr: `${stderr}bash: cd: ${command.match(/\bcd\s+([^\s;&|]+)/)?.[1] ?? next}: Permission denied\n`, exitCode: 1, cwd };
      }
      variables = result.env;
      cwd = next;
      if (controller.signal.aborted) return { command, stdout: result.stdout, stderr: "Command stopped.\n", exitCode: 130, cwd };
      return { command, stdout: result.stdout, stderr, exitCode: result.exitCode, cwd };
    } catch (error) {
      if ((error as { code?: string }).code === "ENOSPC" || String(error).includes("ENOSPC")) return { command, stdout: "", stderr: "bash: write error: No space left on device\n", exitCode: 1, cwd };
      const stderr = controller.signal.aborted ? "Command stopped.\n" : `${error instanceof Error ? error.message : String(error)}\n`;
      return { command, stdout: "", stderr, exitCode: 130, cwd };
    } finally {
      clearTimeout(timer);
      running = null;
    }
  };

  /** The library gives all variables to a script that starts with "./", and only the exported ones to "bash ./script". The second is right. */
  const asProgram = async (text: string): Promise<string> => {
    const word = text.match(/^[\w.~/-]*\/[\w./-]+(?=\s|$)/)?.[0];
    const full = word && raw.resolvePath(cwd, word.replace(/^~(?=\/)/, HOME));
    return full && !/^\/(usr|bin)\//.test(full) && (await raw.exists(full)) && !(await isDirectory(full)) && (await guard.canEnter(full)) ? `bash ${text}` : text;
  };

  const shell: LocalShell = {
    async run(command) {
      guard.begin();
      if (readSettings) { readSettings = false; await exec("source ~/.bashrc"); }
      const found = recall(command, typed);
      if ("problem" in found) return { command, stdout: "", stderr: found.problem, exitCode: 1, cwd, notice: processes.takeNotices() };
      typed.push(found.line);
      const aliases = Object.fromEntries(Object.entries(variables).filter(([name]) => name.startsWith("BASH_ALIAS_")).map(([name, text]) => [name.slice(11), text]));
      const full = expandAliases(found.line, aliases), line = processes.fillIn(full), parts = splitLine(line);
      const result: ShellResult = { command, stdout: "", stderr: "", exitCode: 0, cwd };
      if (found.line !== command) result.recalled = found.line;
      if (full !== command) result.ran = full;
      // Only lines that start or move programs are read in parts. The library reads all others in one piece.
      if (!parts?.some((p) => p.end === "&" || MOVES.test(p.text))) Object.assign(result, await exec(line), { command });
      else for (const [i, part] of parts.entries()) {
        const before = parts[i - 1]?.end;
        if ((before === "&&" && result.exitCode !== 0) || (before === "||" && result.exitCode === 0)) continue;
        const own = await processes.run(part, cwd, exec), next = own ?? (await exec(await asProgram(part.text)));
        if (!own && i < parts.length - 1) processes.show(next.stdout);
        result.stdout += next.stdout;
        result.stderr += next.stderr;
        Object.assign(result, { exitCode: next.exitCode, key: next.key, program: next.program, saved: next.saved });
        if (next.exitCode === 130 || next.key === "Ctrl+Z") break;
      }
      return { ...result, cwd, notice: processes.takeNotices() };
    },
    press(key) { if (!processes.press(key) && key === "Ctrl+C") running?.abort(); },
    save: processes.save,
    listen: processes.listen,
    takeNotices: processes.takeNotices,
    findProcess: processes.find,
    stopAll: processes.stopAll,
    getCwd: () => cwd,
    fs: guard.fs,
    runWhole(command) { guard.begin(); return exec(command); },
    goTo(directory) { cwd = directory; variables = { ...variables, PWD: directory, OLDPWD: directory }; },
    remember: (command) => { typed.push(command); },
    recall: (command) => recall(command, typed),
    on: () => shell,
    exists: (path) => raw.exists(path),
    isDirectory,
    readFile: (path) => raw.readFile(path),
    lockOf: guard.lockOf,
    archiveNames: async (path) => ((await raw.exists(path)) && !(await isDirectory(path)) ? (readTar(await raw.readFileBuffer(path))?.map((m) => m.name) ?? null) : null),
    async complete(line) {
      const word = line.match(/\S*$/)?.[0] ?? "";
      const slash = word.lastIndexOf("/") + 1;
      const folder = word.slice(0, slash);
      const start = word.slice(slash);
      const target = bash.fs.resolvePath(cwd, folder.replace(/^~(?=\/)/, HOME) || ".");
      if (!(await isDirectory(target))) return { line, options: [] };
      const names = (await guard.fs.readdir(target).catch(() => [] as string[])).filter((n) => n.startsWith(start) && (start.startsWith(".") || !n.startsWith("."))).sort();
      const options = await Promise.all(names.map(async (n) => ((await isDirectory(bash.fs.resolvePath(target, n))) ? `${n}/` : n)));
      if (options.length === 0) return { line, options };
      let shared = options[0];
      for (const option of options) while (!option.startsWith(shared)) shared = shared.slice(0, -1);
      const end = options.length === 1 && !shared.endsWith("/") ? " " : "";
      return { line: line.slice(0, line.length - start.length) + shared + end, options };
    },
  };
  return shell;
}
