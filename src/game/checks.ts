import type { Check, PracticeStep } from "../content/types.ts";
import type { GameShell, ShellResult } from "../shell/gameShell.ts";

type TextRule = { includes?: string[]; excludes?: string[]; exactly?: string };
const matches = (text: string, { includes = [], excludes = [], exactly }: TextRule) =>
  includes.every((part) => text.includes(part)) && !excludes.some((part) => text.includes(part)) && (exactly === undefined || text.trim() === exactly);

export async function checkPasses(check: Check, shell: GameShell, result: ShellResult): Promise<boolean> {
  switch (check.type) {
    case "currentDirectory":
      return shell.getCwd() === check.path;
    case "exists":
      return (await shell.exists(check.path)) && (await shell.isDirectory(check.path)) === (check.kind === "directory");
    case "missing":
      return !(await shell.exists(check.path));
    case "archive": {
      const names = (await shell.archiveNames(check.path))?.map((name) => name.replace(/^\.\//, ""));
      return Boolean(names && check.includes.every((name) => names.includes(name)));
    }
    case "fileContains":
      return (await shell.exists(check.path)) && (await shell.readFile(check.path)).includes(check.text);
    case "lock": {
      if (!(await shell.exists(check.path))) return false;
      const { owner, letters } = await shell.lockOf(check.path);
      return (!check.owner || owner === check.owner) && [...(check.letters ?? "")].every((letter, i) => letter === "?" || letter === letters[i]);
    }
    case "process": {
      const process = shell.findProcess(check.name);
      return check.running ? process !== null && !process.paused && (!check.background || process.background) : process === null;
    }
    case "key":
      return result.key === check.key && result.program === check.program;
    case "commandOutput":
      return result.exitCode === 0
        && result.command.split(/[\s;|&()]+/).includes(check.commandName)
        && result.stdout.includes(check.includes);
    case "output":
      return result.exitCode === 0 && matches(result.stdout, check);
    case "file": {
      const computer = check.on ? shell.on(check.on) : shell;
      return (await computer.exists(check.path)) && !(await computer.isDirectory(check.path)) && matches(await computer.readFile(check.path), check);
    }
  }
}

/** The task is complete when every check passes after the same command. */
export async function allChecksPass(checks: Check[], shell: GameShell, result: ShellResult): Promise<boolean> {
  for (const check of checks) if (!(await checkPasses(check, shell, result))) return false;
  return true;
}

/** Extra spaces do not matter, and neither do missing spaces around pipes, arrows and a single &. */
const tidy = (command: string) => command.replace(/\s*(2?>>?|\||(?<![&>])&(?![&>\d]))\s*/g, " $1 ").trim().replace(/\s+/g, " ");

export function practiceStepDone(step: PracticeStep, result: ShellResult): boolean {
  if (tidy(result.command) !== tidy(step.command) || result.key !== step.key) return false;
  if (step.edit !== undefined && !result.saved) return false;
  if (step.key) return true;
  const stopped = result.exitCode === 130;
  return !stopped && (result.exitCode !== 0) === Boolean(step.fails);
}
