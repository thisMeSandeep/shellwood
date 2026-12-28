import { Bash, InMemoryFs, defineCommand } from "just-bash/browser";
import { castleCommands } from "./castleCommands.ts";
import { HOME, type Lock, guardFiles } from "./permissions.ts";

export { HOME };

export interface ShellResult {
  command: string;
  stdout: string;
  stderr: string;
  exitCode: number;
  cwd: string;
}

export interface GameShell {
  run(command: string): Promise<ShellResult>;
  cancel(): void;
  getCwd(): string;
  exists(path: string): Promise<boolean>;
  isDirectory(path: string): Promise<boolean>;
  readFile(path: string): Promise<string>;
  lockOf(path: string): Promise<Lock>;
  /** Names that could finish the last word of a command line. Directories end with "/". */
  complete(line: string): Promise<{ line: string; options: string[] }>;
}

const TIME_LIMIT = 4000;

const man = defineCommand("man", async (args, context) => {
  const name = args[0];
  if (!name) return { stdout: "", stderr: "What manual page do you want?\nFor example, try 'man ls'.\n", exitCode: 1 };
  const help = /^[\w-]+$/.test(name) && context.exec
    ? await context.exec(`${name} --help`, { cwd: context.cwd })
    : { stdout: "", exitCode: 1 };
  if (help.exitCode !== 0 || !help.stdout) return { stdout: "", stderr: `No manual entry for ${name}\n`, exitCode: 16 };
  return { stdout: help.stdout, stderr: "", exitCode: 0 };
});

export function createGameShell(files: Record<string, string>, startDirectory: string, locks?: Record<string, string>): GameShell {
  const raw = new InMemoryFs(files);
  const guard = guardFiles(raw, locks);
  const typed: string[] = [];
  const history = defineCommand("history", async () => ({
    stdout: typed.map((command, i) => `${String(i + 1).padStart(5)}  ${command}\n`).join(""), stderr: "", exitCode: 0,
  }));
  const bash = new Bash({ fs: guard.fs, cwd: startDirectory, env: { HOME, USER: "player" }, customCommands: [...castleCommands(guard, raw), man, history] });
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

  return {
    async run(command) {
      const controller = new AbortController();
      running = controller;
      typed.push(command);
      guard.begin();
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
    },
    cancel: () => running?.abort(),
    getCwd: () => cwd,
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
}
