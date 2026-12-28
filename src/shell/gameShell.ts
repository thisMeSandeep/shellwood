import { Bash, defineCommand } from "just-bash/browser";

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
  /** Names that could finish the last word of a command line. Directories end with "/". */
  complete(line: string): Promise<{ line: string; options: string[] }>;
}

export const HOME = "/home/player";
const TIME_LIMIT = 4000;

const whoami = defineCommand("whoami", async () => ({ stdout: "player\n", stderr: "", exitCode: 0 }));
const man = defineCommand("man", async (args, context) => {
  const name = args[0];
  if (!name) return { stdout: "", stderr: "What manual page do you want?\nFor example, try 'man ls'.\n", exitCode: 1 };
  const help = /^[\w-]+$/.test(name) && context.exec
    ? await context.exec(`${name} --help`, { cwd: context.cwd })
    : { stdout: "", exitCode: 1 };
  if (help.exitCode !== 0 || !help.stdout) return { stdout: "", stderr: `No manual entry for ${name}\n`, exitCode: 16 };
  return { stdout: help.stdout, stderr: "", exitCode: 0 };
});

export function createGameShell(files: Record<string, string>, startDirectory: string): GameShell {
  const typed: string[] = [];
  const history = defineCommand("history", async () => ({
    stdout: typed.map((command, i) => `${String(i + 1).padStart(5)}  ${command}\n`).join(""), stderr: "", exitCode: 0,
  }));
  const bash = new Bash({ files, cwd: startDirectory, env: { HOME, USER: "player" }, customCommands: [whoami, man, history] });
  let cwd = startDirectory;
  // Each exec() starts fresh, so the variables (with PWD and OLDPWD) are carried to the next command.
  let env: Record<string, string> = { HOME, USER: "player", OLDPWD: startDirectory };
  let running: AbortController | null = null;

  const isDirectory = async (path: string) => {
    try {
      return (await bash.fs.stat(path)).isDirectory;
    } catch {
      return false;
    }
  };

  return {
    async run(command) {
      const controller = new AbortController();
      running = controller;
      typed.push(command);
      const timer = setTimeout(() => controller.abort(), TIME_LIMIT);
      try {
        const result = await bash.exec(command, { cwd, env, signal: controller.signal });
        env = { ...env, ...result.env };
        cwd = result.env.PWD ?? cwd;
        if (controller.signal.aborted) return { command, stdout: result.stdout, stderr: "Command stopped.\n", exitCode: 130, cwd };
        return { command, stdout: result.stdout, stderr: result.stderr, exitCode: result.exitCode, cwd };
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
    exists: (path) => bash.fs.exists(path),
    isDirectory,
    readFile: (path) => bash.fs.readFile(path),
    async complete(line) {
      const word = line.match(/\S*$/)?.[0] ?? "";
      const slash = word.lastIndexOf("/") + 1;
      const folder = word.slice(0, slash);
      const start = word.slice(slash);
      const target = bash.fs.resolvePath(cwd, folder.replace(/^~(?=\/)/, HOME) || ".");
      if (!(await isDirectory(target))) return { line, options: [] };
      const names = (await bash.fs.readdir(target)).filter((n) => n.startsWith(start) && (start.startsWith(".") || !n.startsWith("."))).sort();
      const options = await Promise.all(names.map(async (n) => ((await isDirectory(bash.fs.resolvePath(target, n))) ? `${n}/` : n)));
      if (options.length === 0) return { line, options };
      let shared = options[0];
      for (const option of options) while (!option.startsWith(shared)) shared = shared.slice(0, -1);
      const end = options.length === 1 && !shared.endsWith("/") ? " " : "";
      return { line: line.slice(0, line.length - start.length) + shared + end, options };
    },
  };
}
