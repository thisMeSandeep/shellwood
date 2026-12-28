import type { Check } from "../content/types.ts";
import type { GameShell, ShellResult } from "../shell/gameShell.ts";

export async function checkPasses(check: Check, shell: GameShell, result: ShellResult): Promise<boolean> {
  switch (check.type) {
    case "currentDirectory":
      return shell.getCwd() === check.path;
    case "exists":
      return (await shell.exists(check.path)) && (await shell.isDirectory(check.path)) === (check.kind === "directory");
    case "missing":
      return !(await shell.exists(check.path));
    case "fileContains":
      return (await shell.exists(check.path)) && (await shell.readFile(check.path)).includes(check.text);
    case "commandOutput":
      return result.exitCode === 0
        && result.command.split(/[\s;|&()]+/).includes(check.commandName)
        && result.stdout.includes(check.includes);
    case "output":
      return result.exitCode === 0
        && (check.includes ?? []).every((text) => result.stdout.includes(text))
        && !(check.excludes ?? []).some((text) => result.stdout.includes(text))
        && (check.exactly === undefined || result.stdout.trim() === check.exactly);
  }
}

/** The task is complete when every check passes after the same command. */
export async function allChecksPass(checks: Check[], shell: GameShell, result: ShellResult): Promise<boolean> {
  for (const check of checks) if (!(await checkPasses(check, shell, result))) return false;
  return true;
}

const tidy = (command: string) => command.trim().replace(/\s+/g, " ");

export function practiceStepDone(expected: string, result: ShellResult): boolean {
  return result.exitCode === 0 && tidy(result.command) === tidy(expected);
}
