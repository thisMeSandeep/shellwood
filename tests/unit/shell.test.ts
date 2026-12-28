import { describe, expect, it } from "vitest";
import { navigationStages } from "../../src/content/navigation.ts";
import { allChecksPass, practiceStepDone } from "../../src/game/checks.ts";
import { createGameShell } from "../../src/shell/gameShell.ts";

const files = navigationStages[0].files;
const open = (start = "/home/player") => createGameShell(files, start);

describe("shell", () => {
  it("keeps the directory between commands", async () => {
    const shell = open();
    await shell.run("cd village");
    await shell.run("cd market");
    expect((await shell.run("pwd")).stdout).toBe("/home/player/village/market\n");
  });
  it("supports cd -, cd and variables across commands", async () => {
    const shell = open();
    await shell.run("cd village/well");
    await shell.run("cd ../market");
    await shell.run("pwd");
    await shell.run("cd -");
    expect(shell.getCwd()).toBe("/home/player/village/well");
    await shell.run("cd");
    expect(shell.getCwd()).toBe("/home/player");
    await shell.run("X=5");
    expect((await shell.run("echo $X")).stdout).toBe("5\n");
  });
  it("stays in place after a failed cd", async () => {
    const shell = open();
    const result = await shell.run("cd nowhere");
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toContain("No such file or directory");
    expect(shell.getCwd()).toBe("/home/player");
  });
  it("has whoami and man", async () => {
    const shell = open();
    expect((await shell.run("whoami")).stdout).toBe("player\n");
    expect((await shell.run("man ls")).stdout).toBe((await shell.run("ls --help")).stdout);
    expect((await shell.run("man nothing")).exitCode).not.toBe(0);
  });
  it("can stop a slow command and carry on", async () => {
    const shell = open();
    const slow = shell.run("sleep 30");
    setTimeout(() => shell.cancel(), 30);
    expect((await slow).exitCode).toBe(130);
    expect((await shell.run("pwd")).stdout).toBe("/home/player\n");
  });
  it("completes names", async () => {
    const shell = open();
    expect((await shell.complete("cd vi")).line).toBe("cd village/");
    expect((await shell.complete("cat village/market/a")).line).toBe("cat village/market/apples.txt ");
    expect((await shell.complete("cd ~/village/")).options).toEqual(["market/", "well/"]);
    expect((await shell.complete("cat .d")).line).toBe("cat .diary.txt ");
    expect((await shell.complete("cd zzz")).line).toBe("cd zzz");
  });
});

describe("stages", () => {
  it.each(navigationStages)("$id: the solution completes the task, and not before the last command", async (stage) => {
    const shell = createGameShell(stage.files, stage.task.startDirectory);
    for (const [i, command] of stage.task.solution.entries()) {
      const passed = await allChecksPass(stage.task.checks, shell, await shell.run(command));
      expect(passed).toBe(i === stage.task.solution.length - 1);
    }
  });
  it.each(navigationStages.filter((s) => s.practice))("$id: every practise step works", async (stage) => {
    const shell = createGameShell(stage.files, stage.practice!.startDirectory);
    for (const step of stage.practice!.steps) expect(practiceStepDone(step.command, await shell.run(step.command))).toBe(true);
  });
  it.each([
    ["nav-ls", ["ls -A"]], ["nav-ls", ["cd ..", "ls -la village"]],
    ["nav-cd", ["cd village", "cd market"]], ["nav-cd", ["cd ~/village/market"]],
    ["nav-parent", ["cd ..", "cd well"]], ["nav-parent", ["cd", "cd village/well"]],
    ["nav-letter", ["cd ..", "cd hall", "ls", "cd archive", "ls", "ls -a"]],
  ])("%s accepts another correct solution %j", async (id, commands) => {
    const stage = navigationStages.find((s) => s.id === id)!;
    const shell = createGameShell(stage.files, stage.task.startDirectory);
    let passed = false;
    for (const command of commands) passed = await allChecksPass(stage.task.checks, shell, await shell.run(command));
    expect(passed).toBe(true);
  });
  it("does not accept a practise command that failed", async () => {
    const shell = open("/home/player/village");
    expect(practiceStepDone("cd village", await shell.run("cd village"))).toBe(false);
  });
  it("plain ls does not reveal the hidden map", async () => {
    const stage = navigationStages[1];
    const shell = createGameShell(stage.files, stage.task.startDirectory);
    expect(await allChecksPass(stage.task.checks, shell, await shell.run("ls"))).toBe(false);
  });
});
