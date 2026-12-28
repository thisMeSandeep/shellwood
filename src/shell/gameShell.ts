import { Bash, InMemoryFs, defineCommand } from "just-bash/browser";
import { castleCommands } from "./castleCommands.ts";
import { type LocalShell, type Network, type NetworkTools, connectNetwork } from "./network.ts";
import { HOME, type Lock, guardFiles } from "./permissions.ts";
import { type Key, type Programs, type ShellEvent, createProcesses, splitLine } from "./processes.ts";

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
}

export interface GameShell {
  run(command: string): Promise<ShellResult>;
  /** A key for the program in front. Ctrl+C also stops a slow command. */
  press(key: Key): void;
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
  /** Names that could finish the last word of a command line. Directories end with "/". */
  complete(line: string): Promise<{ line: string; options: string[] }>;
  /** The shell of another computer in the network. */
  on(computer: string): GameShell;
}

const TIME_LIMIT = 4000;
/** Commands that may start a program, or move one between the front and the background. */
const MOVES = /^(sudo\s+)?(\S*\/\S+|(ba)?sh|sleep|fg|bg|top|ping|%\S*)(\s|$)/;

const man = defineCommand("man", async (args, context) => {
  const name = args[0];
  if (!name) return { stdout: "", stderr: "What manual page do you want?\nFor example, try 'man ls'.\n", exitCode: 1 };
  const help = /^[\w-]+$/.test(name) && context.exec
    ? await context.exec(`${name} --help`, { cwd: context.cwd })
    : { stdout: "", exitCode: 1 };
  if (help.exitCode !== 0 || !help.stdout) return { stdout: "", stderr: `No manual entry for ${name}\n`, exitCode: 16 };
  return { stdout: help.stdout, stderr: "", exitCode: 0 };
});

export function createGameShell(files: Record<string, string>, startDirectory: string, locks?: Record<string, string>, programs?: Programs, network?: Network): GameShell {
  if (!network) return createLocalShell(files, startDirectory, locks, programs);
  return connectNetwork(network, (name, tools) => (name === network.name
    ? createLocalShell(files, startDirectory, locks, programs, tools)
    : createLocalShell({ [`${HOME}/.profile`]: "", ...network.computers[name].files }, HOME, undefined, undefined, tools)));
}

/** The shell of one computer. */
function createLocalShell(files: Record<string, string>, startDirectory: string, locks?: Record<string, string>, programs?: Programs, tools?: NetworkTools): LocalShell {
  const raw = new InMemoryFs(files);
  const guard = guardFiles(raw, locks);
  const processes = createProcesses(guard, raw, programs, tools?.live);
  const typed: string[] = [];
  const history = defineCommand("history", async () => ({
    stdout: typed.map((command, i) => `${String(i + 1).padStart(5)}  ${command}\n`).join(""), stderr: "", exitCode: 0,
  }));
  const bash = new Bash({ fs: guard.fs, cwd: startDirectory, env: { HOME, USER: "player" }, customCommands: [...castleCommands(guard, raw), ...processes.commands, ...(tools?.commands ?? []), man, history] });
  void raw.chmod("/tmp", 0o777).catch(() => undefined); // everyone may use /tmp
  let cwd = startDirectory;
  // Each exec() starts fresh, so the variables (with PWD and OLDPWD) are carried to the next command.
  let env: Record<string, string> = { HOME, USER: "player", OLDPWD: startDirectory };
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
      const result = await bash.exec(command, { cwd, env, signal: controller.signal });
      const stderr = guard.explain(result.stderr), next = result.env.PWD ?? cwd;
      if (next !== cwd && !(await guard.canEnter(next))) {
        return { command, stdout: result.stdout, stderr: `${stderr}bash: cd: ${command.match(/\bcd\s+([^\s;&|]+)/)?.[1] ?? next}: Permission denied\n`, exitCode: 1, cwd };
      }
      env = { ...env, ...result.env };
      cwd = next;
      if (controller.signal.aborted) return { command, stdout: result.stdout, stderr: "Command stopped.\n", exitCode: 130, cwd };
      return { command, stdout: result.stdout, stderr, exitCode: result.exitCode, cwd };
    } catch (error) {
      const stderr = controller.signal.aborted ? "Command stopped.\n" : `${error instanceof Error ? error.message : String(error)}\n`;
      return { command, stdout: "", stderr, exitCode: 130, cwd };
    } finally {
      clearTimeout(timer);
      running = null;
    }
  };

  const shell: LocalShell = {
    async run(command) {
      typed.push(command);
      guard.begin();
      const line = processes.fillIn(command), parts = splitLine(line);
      const result: ShellResult = { command, stdout: "", stderr: "", exitCode: 0, cwd };
      // Only lines that start or move programs are read in parts. The library reads all others in one piece.
      if (!parts?.some((p) => p.end === "&" || MOVES.test(p.text))) Object.assign(result, await exec(line), { command });
      else for (const [i, part] of parts.entries()) {
        const before = parts[i - 1]?.end;
        if ((before === "&&" && result.exitCode !== 0) || (before === "||" && result.exitCode === 0)) continue;
        const own = await processes.run(part, cwd, exec), next = own ?? (await exec(part.text));
        if (!own && i < parts.length - 1) processes.show(next.stdout);
        result.stdout += next.stdout;
        result.stderr += next.stderr;
        Object.assign(result, { exitCode: next.exitCode, key: next.key, program: next.program });
        if (next.exitCode === 130 || next.key === "Ctrl+Z") break;
      }
      return { ...result, cwd, notice: processes.takeNotices() };
    },
    press(key) { if (!processes.press(key) && key === "Ctrl+C") running?.abort(); },
    listen: processes.listen,
    takeNotices: processes.takeNotices,
    findProcess: processes.find,
    stopAll: processes.stopAll,
    getCwd: () => cwd,
    fs: guard.fs,
    runWhole(command) { guard.begin(); return exec(command); },
    goTo(directory) { cwd = directory; env = { ...env, PWD: directory, OLDPWD: directory }; },
    remember: (command) => { typed.push(command); },
    on: () => shell,
    exists: (path) => raw.exists(path),
    isDirectory,
    readFile: (path) => raw.readFile(path),
    lockOf: guard.lockOf,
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
