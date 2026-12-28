import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { castle } from "../../src/content/castle/place.ts";
import { factory } from "../../src/content/factory/place.ts";
import { harbour } from "../../src/content/harbour/place.ts";
import { library } from "../../src/content/library/place.ts";
import { mines } from "../../src/content/mines/place.ts";
import { power } from "../../src/content/power/place.ts";
import { places } from "../../src/content/openPlaces.ts";
import { allChecksPass, practiceStepDone } from "../../src/game/checks.ts";
import { type GameShell, type ShellResult, createGameShell } from "../../src/shell/gameShell.ts";
import { type Key, splitLine } from "../../src/shell/processes.ts";

const allStages = places.flatMap((p) => p.stages);
const files = allStages[0].files;
const open = (start = "/home/player") => createGameShell(files, start);

const shellFor = (stage: (typeof allStages)[number], start: string) => createGameShell(stage.files, start, stage);
const isKey = (text?: string): text is Key => text === "q" || Boolean(text?.startsWith("Ctrl+"));
/** Runs a command. Then it presses the key, or lets the time pass until the command ends. */
async function play(shell: GameShell, command: string, next?: string | { edit: string }): Promise<ShellResult> {
  let inFront = false;
  const stop = shell.listen((event) => { if (event.type === "front") inFront = event.program !== null; });
  let done = false;
  const result = shell.run(command).finally(() => { done = true; });
  while (!done && !inFront) await new Promise((resolve) => setTimeout(resolve, 0));
  if (typeof next === "object") { await shell.save(next.edit); shell.press("Ctrl+X"); }
  else if (isKey(next)) shell.press(next);
  for (let i = 0; !done && i < 20; i++) await vi.advanceTimersByTimeAsync(1000);
  stop();
  return result;
}
// Programs count the seconds with setInterval, and the tests turn its clock by hand
beforeEach(() => { vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }); });
afterEach(() => { vi.useRealTimers(); });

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
  it("lists earlier commands", async () => {
    const shell = open();
    await shell.run("pwd");
    await shell.run("ls -a");
    expect((await shell.run("history")).stdout).toBe("    1  pwd\n    2  ls -a\n    3  history\n");
  });
  it("can stop a slow command and carry on", async () => {
    const shell = open();
    const slow = shell.run("sleep 30");
    setTimeout(() => shell.press("Ctrl+C"), 30);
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

describe("permissions", () => {
  const c = "/home/player/c";
  const guarded = () => createGameShell(
    { [`${c}/mine.txt`]: "mine\n", [`${c}/hers.txt`]: "hers\n", [`${c}/shared.txt`]: "shared\n", [`${c}/room/x.txt`]: "x\n", [`${c}/show/y.txt`]: "y\n" }, c,
    { locks: { [`${c}/hers.txt`]: "rosa:cooks rw-------", [`${c}/shared.txt`]: "rosa:helpers rw-rw-r--", [`${c}/room`]: "hugo:guards rwx------", [`${c}/show`]: "rosa:cooks r-xr-xr-x" } },
  );
  it.each([
    ["cat hers.txt", "cat: hers.txt: Permission denied"], ["cat < hers.txt", "bash: hers.txt: Permission denied"], ["grep h hers.txt", "grep: hers.txt: Permission denied"],
    ["echo no > hers.txt", "bash: hers.txt: Permission denied"], ["cp hers.txt copy.txt", "cp: cannot copy 'hers.txt': Permission denied"],
    ["cd room", "bash: cd: room: Permission denied"], ["ls room", "ls: room: Permission denied"], ["cat room/x.txt", "cat: room/x.txt: Permission denied"], ["rm -r room", "rm: cannot remove 'room': Permission denied"],
    ["echo no > show/z.txt", "bash: show/z.txt: Permission denied"], ["rm show/y.txt", "rm: cannot remove 'show/y.txt': Permission denied"], ["mv show/y.txt .", "mv: cannot move 'show/y.txt': Permission denied"],
    ["chmod 777 hers.txt", "chmod: changing permissions of 'hers.txt': Operation not permitted"], ["chown player hers.txt", "chown: changing ownership of 'hers.txt': Operation not permitted"],
    ["sudo chown bob mine.txt", "chown: invalid user: 'bob'"], ["mkdir /new", "mkdir: cannot create directory '/new': Permission denied"], ["cat nothing.txt", "cat: nothing.txt: No such file or directory"],
  ])("%s is refused", async (command, message) => {
    const shell = guarded(), result = await shell.run(command);
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr.trim()).toBe(message);
    expect(shell.getCwd()).toBe(c);
    expect(await shell.readFile(`${c}/hers.txt`)).toBe("hers\n");
    expect(await shell.exists(`${c}/show/y.txt`)).toBe(true);
  });
  it("gives full power for one command only", async () => {
    const shell = guarded();
    expect((await shell.run("sudo whoami; whoami")).stdout).toBe("root\nplayer\n");
    expect((await shell.run("sudo cat hers.txt")).stdout).toBe("hers\n");
    expect((await shell.run("sudo ls room")).stdout).toBe("x.txt\n");
    expect((await shell.run("sudo cat nothing.txt")).exitCode).not.toBe(0);
    expect((await shell.run("cat hers.txt")).exitCode).not.toBe(0);
  });
  it("lets a group member and a new owner work", async () => {
    const shell = guarded();
    await shell.run("echo more >> shared.txt");
    expect(await shell.readFile(`${c}/shared.txt`)).toBe("shared\nmore\n");
    await shell.run("sudo chown player hers.txt");
    expect((await shell.run("cat hers.txt")).stdout).toBe("hers\n");
    await shell.run("chmod 000 mine.txt");
    expect((await shell.run("cat mine.txt")).stderr).toContain("Permission denied");
    await shell.run("mkdir new; touch new/a.txt; mv new old");
    expect(await shell.lockOf(`${c}/old/a.txt`)).toEqual({ owner: "player", group: "player", letters: "rw-r--r--" });
  });
  it("shows real owners and permissions in ls -l, alone and in a pipe", async () => {
    const shell = guarded();
    const lines = (await shell.run("ls -l")).stdout.split("\n");
    expect(lines[1]).toMatch(/^-rw------- 1 rosa   cooks   +5 .* hers\.txt$/);
    expect(lines[2]).toMatch(/^-rw-r--r-- 1 player player  +5 .* mine\.txt$/);
    expect(lines[3]).toMatch(/^drwx------ 1 hugo   guards  +0 .* room$/);
    expect((await shell.run("ls -l | grep helpers")).stdout).toMatch(/^-rw-rw-r-- 1 rosa   helpers .* shared\.txt\n$/);
    expect((await shell.run("ls -ld show")).stdout).toMatch(/^dr-xr-xr-x 1 rosa cooks .* show\n$/);
  });
  it("does not complete names inside a closed directory", async () => {
    expect((await guarded().complete("cat room/")).options).toEqual([]);
  });
});

describe("processes", () => {
  const p = "/home/player/p", loop = "#!/bin/bash\nwhile true; do echo go; sleep 1; done\n";
  const lab = () => createGameShell({ [`${p}/go.sh`]: loop, [`${p}/slow.sh`]: loop, [`${p}/hard.sh`]: loop, [`${p}/closed.sh`]: loop }, p,
    { locks: Object.fromEntries(["go", "slow", "hard"].map((n) => [`${p}/${n}.sh`, "player:player rwxr-xr-x"])), programs: {
      running: [{ pid: 100, user: "root", name: "lights", cpu: 1, memory: 1 }, { pid: 200, user: "player", name: "toy", cpu: 60, memory: 2 }],
      machines: { [`${p}/go.sh`]: { says: ["go"] }, [`${p}/slow.sh`]: { says: ["one", "two"], once: true, lasts: 5, last: "end" }, [`${p}/hard.sh`]: { stubborn: true }, [`${p}/closed.sh`]: { says: ["no"] } },
    } });
  it("splits a line only where a shell would", () => {
    expect(splitLine("a & b && c; d || e &")!.map((x) => x.text + x.end)).toEqual(["a&", "b&&", "c;", "d||", "e&"]);
    expect(splitLine("echo 'a & b' \"c;d\" \\& 2>&1 &> x # & y")!.map((x) => x.text + x.end)).toEqual(["echo 'a & b' \"c;d\" \\& 2>&1 &> x"]);
    for (const line of ["for i in 1 2; do echo $i; done", "(a & b)", "a & & b", "&", "echo 'open", ""]) expect(splitLine(line)).toBeNull();
  });
  it("prints live, ends by itself, and stops with Ctrl+C", async () => {
    const shell = lab(), seen: string[] = [];
    shell.listen((e) => { if (e.type === "output") seen.push(e.text); });
    expect(await play(shell, "./slow.sh")).toMatchObject({ stdout: "one\ntwo\nend\n", exitCode: 0, notice: "" });
    expect(seen).toEqual(["one\n", "two\n", "end\n"]);
    expect(await play(shell, "./go.sh", "Ctrl+C")).toMatchObject({ stdout: "go\n^C\n", exitCode: 130, key: "Ctrl+C", program: "go.sh" });
    expect((await shell.run("jobs")).stdout).toBe("");
  });
  it("starts, lists, pauses and continues jobs", async () => {
    const shell = lab();
    expect((await shell.run("./go.sh &")).stdout).toBe("[1] 647\n");
    expect((await shell.run("sleep 100 &")).stdout).toBe("[2] 654\n");
    expect((await shell.run("jobs")).stdout).toBe("[1]-  Running                 ./go.sh &\n[2]+  Running                 sleep 100 &\n");
    expect((await play(shell, "fg %1", "Ctrl+Z")).stdout).toBe("./go.sh\n^Z\n[1]+  Stopped                 ./go.sh\n");
    expect(shell.findProcess("go.sh")).toEqual({ paused: true, background: true });
    expect((await shell.run("bg")).stdout).toBe("[1]+ ./go.sh &\n");
    expect(shell.findProcess("go.sh")!.paused).toBe(false);
    expect((await shell.run("kill %1")).notice).toBe("[1]+  Terminated              ./go.sh\n");
    expect((await shell.run("fg %7")).stderr).toBe("bash: fg: %7: no such job\n");
    expect((await shell.run("kill -9 $!; jobs")).notice).toContain("Killed");
    expect((await shell.run("bg")).stderr).toBe("bash: bg: current: no such job\n");
  });
  it("tells about a job that ended, before the next prompt", async () => {
    const shell = lab(), heard: string[] = [];
    shell.listen((e) => { if (e.type === "background") heard.push(e.text); });
    await shell.run("./slow.sh &");
    await vi.advanceTimersByTimeAsync(6000);
    expect(heard).toEqual(["one\n", "two\n", "end\n"]);
    expect((await shell.run("pwd")).notice).toBe("[1]+  Done                    ./slow.sh\n");
    expect(shell.takeNotices()).toBe("");
    expect(await shell.run("echo hi &")).toMatchObject({ stdout: expect.stringMatching(/^\[1\] \d+\nhi\n$/), notice: "[1]+  Done                    echo hi\n" });
  });
  it("sends signals only where the user may", async () => {
    const shell = lab();
    expect((await shell.run("kill 100")).stderr).toBe("bash: kill: (100) - Operation not permitted\n");
    expect((await shell.run("kill 999")).stderr).toBe("bash: kill: (999) - No such process\n");
    expect((await shell.run("kill toy")).stderr).toBe("bash: kill: toy: arguments must be process or job IDs\n");
    expect((await shell.run("kill")).exitCode).toBe(2);
    await shell.run("./hard.sh &");
    await shell.run("kill %1");
    expect(shell.findProcess("hard.sh")).not.toBeNull();
    await shell.run("kill -s KILL %1; kill 200");
    expect([shell.findProcess("hard.sh"), shell.findProcess("toy")]).toEqual([null, null]);
    await shell.run("sudo kill 100");
    expect(shell.findProcess("lights")).toBeNull();
    await shell.run("sudo kill -9 1 640");
    expect([shell.findProcess("init"), shell.findProcess("bash")]).not.toContain(null);
  });
  it("prints the tables of ps and top, also in a pipe", async () => {
    const shell = lab();
    const lines = (await shell.run("ps aux")).stdout.split("\n");
    expect(lines[0]).toBe("USER         PID %CPU %MEM     VSZ    RSS TTY      STAT START   TIME COMMAND");
    expect(lines[2]).toBe("root         100  1.0  1.0   32048  10000 ?        S    09:00   1:02 lights");
    expect((await shell.run("ps aux | grep toy | wc -l")).stdout.trim()).toBe("1");
    expect((await shell.run("ps")).stdout).not.toContain("toy");
    expect((await shell.run("top -b | sed -n 7p")).stdout).toMatch(/^ +200 player +20 .* R +[56]\d\.\d +2\.0 .* toy\n$/);
    expect(await play(shell, "top", "q")).toMatchObject({ exitCode: 0, key: "q", program: "top" });
    expect((await shell.run("top | head")).stderr).toContain("failed tty get");
    expect((await shell.run("man kill")).stdout).toContain("force the process to end now");
  });
  it("respects permissions, arrows and the order of a line", async () => {
    const shell = lab();
    expect((await shell.run("./closed.sh")).stderr).toContain("Permission denied");
    expect((await play(shell, "echo a; ./go.sh; echo b", "Ctrl+C")).stdout).toBe("a\ngo\n^C\n");
    expect((await play(shell, "./slow.sh && echo good || echo bad")).stdout).toBe("one\ntwo\nend\ngood\n");
    expect((await play(shell, "./slow.sh > out.txt")).stdout).toBe("");
    expect(await shell.readFile(`${p}/out.txt`)).toBe("one\ntwo\nend\n");
    expect((await shell.run("./go.sh > /no.txt &")).stderr).toBe("bash: /no.txt: Permission denied\n");
    expect((await play(shell, "cd / && sleep 3")).cwd).toBe("/");
  });
  it("ends everything when the player leaves, without an answer", async () => {
    const shell = lab();
    let answered = false;
    void shell.run("./go.sh").then(() => { answered = true; });
    await new Promise((resolve) => setTimeout(resolve, 20));
    shell.stopAll();
    await vi.advanceTimersByTimeAsync(3000);
    expect([answered, shell.findProcess("go.sh"), vi.getTimerCount()]).toEqual([false, null, 0]);
  });
});

describe("network", () => {
  const stage = (id: string) => allStages.find((s) => s.id === id)!;
  const start = (id = "net-ssh") => shellFor(stage(id), "/home/player/harbour");
  it("prints a ping live, stops it with Ctrl+C and counts the answers", async () => {
    const shell = start("net-ping"), heard: string[] = [];
    shell.listen((event) => { if (event.type === "output") heard.push(event.text); });
    const good = await play(shell, "ping -c 3 lighthouse");
    expect(heard).toHaveLength(4);
    expect(good.stdout).toContain("PING lighthouse (10.0.0.7)");
    expect(good.stdout.match(/64 bytes from lighthouse/g)).toHaveLength(3);
    expect(good.stdout).toBe((await shell.run("ping -c 3 lighthouse | cat")).stdout);
    const silent = await play(shell, "ping -c 2 west-harbour && echo yes");
    expect([silent.exitCode, silent.stdout.includes("2 packets transmitted, 0 received, 100% packet loss"), silent.stdout.includes("yes")]).toEqual([1, true, false]);
    const stopped = await play(shell, "ping lighthouse", "Ctrl+C");
    expect([stopped.key, stopped.program]).toEqual(["Ctrl+C", "ping"]);
    expect(stopped.stdout).toMatch(/\^C\n\n--- lighthouse ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss/);
    expect((await shell.run("ping nowhere")).stderr).toBe("ping: nowhere: Name or service not known\n");
    expect((await shell.run("ping -c x lighthouse")).stderr).toBe("ping: invalid argument: 'x'\n");
    expect((await play(shell, "ping -c 1 10.0.0.99")).stdout).toContain("Unreachable");
  });
  it("keeps every computer separate, and shows where the player is", async () => {
    const shell = start();
    const there = await shell.run("cd keeper && ssh player@lighthouse");
    expect([there.host, there.cwd, there.stdout.includes("Welcome to the lighthouse")]).toEqual(["lighthouse", "/home/player", true]);
    expect((await shell.run("hostname; pwd; ls")).stdout).toBe("lighthouse\n/home/player\nlamp\nshell.txt\n");
    await shell.run("cd lamp");
    expect(await shell.complete("cat log")).toEqual({ line: "cat logbook.txt ", options: ["logbook.txt"] });
    await shell.run("touch new.txt");
    expect((await shell.run("ssh player@north-harbour")).host).toBe("north-harbour");
    expect((await shell.run("ip addr")).stdout).toContain("inet 10.0.0.21/24");
    expect(await shell.run("exit")).toMatchObject({ host: "lighthouse", cwd: "/home/player/lamp", stdout: "logout\nConnection to north-harbour closed.\n" });
    expect(await shell.run("logout")).toMatchObject({ host: undefined, cwd: "/home/player/harbour/keeper" });
    expect(await shell.exists("/home/player/lamp")).toBe(false);
    expect(await shell.on("lighthouse").exists("/home/player/lamp/new.txt")).toBe(true);
    expect((await shell.run("history")).stdout).toBe("    1  cd keeper\n    2  history\n");
    expect((await shell.run("exit")).host).toBeUndefined();
  });
  it("refuses other users, unknown computers and closed doors", async () => {
    const shell = start("net-ping"), error = async (command: string) => (await shell.run(command)).stderr;
    expect(await error("ssh rosa@lighthouse")).toBe("rosa@lighthouse: Permission denied (publickey,password).\n");
    expect(await error("ssh player@moon")).toBe("ssh: Could not resolve hostname moon: Name or service not known\n");
    expect(await error("ssh player@weather-station")).toContain("Connection refused");
    expect(await error("ssh player@west-harbour")).toContain("No route to host");
    expect(await error("ssh player@lighthouse | cat")).toContain("must be the last one on its line");
    expect(shell.getCwd()).toBe("/home/player/harbour");
  });
  it("fetches pages, and never leaves the game", async () => {
    const shell = start(), run = (command: string) => shell.run(command);
    expect((await run("curl https://example.com")).stderr).toBe("curl: (6) Could not resolve host: example.com\n");
    expect((await run("curl north-harbour")).stderr).toContain("curl: (7) Failed to connect");
    expect((await run("curl weather-station/no.txt")).stdout).toContain("404");
    expect((await run("curl -f weather-station/no.txt")).exitCode).toBe(22);
    expect((await run("curl -s weather-station | grep -c today")).stdout).toBe("1\n");
    expect((await run("curl -o no/a.txt weather-station")).stderr).toContain("curl: (23)");
    expect((await run("man curl")).stdout).toContain("-o FILE");
  });
  it("copies files and directories in both directions", async () => {
    const shell = start("net-scp"), run = (command: string) => shell.run(command), there = shell.on("lighthouse");
    expect((await run("scp cargo player@lighthouse:")).stderr).toBe("scp: cargo: not a regular file\n");
    await run("scp -r cargo player@lighthouse:");
    expect(await there.exists("/home/player/cargo/ship-list.txt")).toBe(true);
    await run("scp -r player@lighthouse:lamp keeper/lamp2");
    expect((await run("ls keeper/lamp2")).stdout).toBe("logbook.txt\nparts.txt\n");
    expect((await run("scp nothing.txt player@lighthouse:")).stderr).toBe("scp: nothing.txt: No such file or directory\n");
    expect((await run("scp cargo/flag.txt player@lighthouse:no/where.txt")).stderr).toContain("dest open");
    expect((await run("scp cargo/flag.txt player@moon:")).stderr).toContain("Could not resolve hostname moon");
    expect((await run("scp cargo/flag.txt player@lighthouse:/flag.txt")).stderr).toBe("scp: cargo/flag.txt: Permission denied\n");
    await run("scp cargo/flag.txt cargo/ship-list.txt player@lighthouse:lamp");
    expect(await there.exists("/home/player/lamp/ship-list.txt")).toBe(true);
    await run("cd cargo"); await run("scp flag.txt player@lighthouse");
    expect(await shell.exists("/home/player/harbour/cargo/player@lighthouse")).toBe(true);
  });
  it("has a place on the map for every computer with files", () => {
    for (const s of harbour.stages) for (const [name, computer] of Object.entries(s.network!.computers)) if (computer.files) expect(harbour.directories).toHaveProperty([`${name}:`]);
  });
});

describe("earlier commands, short names and variables", () => {
  const h = "/home/player", world = (files: Record<string, string> = {}, history?: string[]) => createGameShell({ [`${h}/a.txt`]: "one\ntwo\nthree\n", ...files }, h, { history });
  const out = async (shell: GameShell, line: string) => (await shell.run(line)).stdout;
  it("puts earlier commands in the place of !! and !5, but not in single quotes", async () => {
    const shell = world({}, ["echo first", "wc -l a.txt"]);
    expect(await shell.run("!1")).toMatchObject({ stdout: "first\n", recalled: "echo first", command: "!1" });
    expect((await shell.run("!wc")).recalled).toBe("wc -l a.txt");
    expect((await shell.run("!! | cat")).stdout).toBe("3 a.txt\n");
    expect((await shell.run("!-4")).stdout).toBe("3 a.txt\n");
    expect((await shell.run("echo '!!' wow! \\!!")).stdout).toBe("!! wow! !!\n");
    expect((await shell.run("[ 1 != 2 ] && ls [!b]*")).stdout).toBe("a.txt\n");
    expect(await shell.run("!77")).toMatchObject({ stderr: "bash: !77: event not found\n", exitCode: 1 });
    expect((await out(shell, "history")).trim().split("\n").at(-2)).toContain("[ 1 != 2 ]"); // a wrong ! is not remembered
    expect((await out(shell, "history 2")).match(/history/g)).toHaveLength(2);
    expect((await shell.run("history -c")).exitCode).toBe(1);
  });
  it("knows aliases at the start of every command, and forgets them", async () => {
    const shell = world({ [`${h}/.bashrc`]: "alias la='ls -a'\nexport TEAM=blue\nMINE=yes\n" });
    expect(await shell.run("la")).toMatchObject({ command: "la", ran: "ls -a", stdout: expect.stringContaining(".bashrc") });
    await shell.run("alias ls='ls -r' say=echo");
    expect(await out(shell, "say ls; true && ls|cat")).toBe("ls\na.txt\n");
    expect(await out(shell, "echo '; la' \"| la\"")).toBe("; la | la\n");
    await shell.run("unalias say");
    expect((await shell.run("say hi")).exitCode).toBe(127);
    expect(await out(shell, "env | grep -E 'TEAM|MINE|ALIAS|IFS'")).toBe("TEAM=blue\n");
    expect(await out(shell, "echo $MINE $SHELL")).toBe("yes /bin/bash\n");
  });
  it("gives only exported variables to programs, and keeps the exit code", async () => {
    const shell = world({ [`${h}/say.sh`]: "echo \"[$X]\"\n" });
    await shell.run("X=\"it's here\"");
    expect(await out(shell, "echo $X; bash say.sh")).toBe("it's here\n[]\n");
    await shell.run("export X");
    expect(await out(shell, "bash say.sh")).toBe("[it's here]\n");
    await shell.run("unset X");
    expect(await out(shell, "bash say.sh; echo \"$X\"")).toBe("[]\n\n");
    await shell.run("Y=1");
    await shell.run("false");
    expect(await out(shell, "echo $?")).toBe("1\n");
    expect((await shell.run("Z=2; false")).exitCode).toBe(1);
    expect(await out(shell, "echo $Y$Z")).toBe("12\n");
  });
});

describe("less and nano", () => {
  const h = "/home/player";
  const lab = () => createGameShell({ [`${h}/a.txt`]: "one\ntwo\n", [`${h}/hers.txt`]: "hers\n", [`${h}/open.txt`]: "open\n", [`${h}/d/b.txt`]: "b\n" }, h, { locks: { [`${h}/hers.txt`]: "rosa:cooks rw-------", [`${h}/open.txt`]: "rosa:cooks r--r--r--" } });
  const opened = (shell: GameShell) => { const seen: string[] = []; shell.listen((e) => { if (e.type === "open") seen.push(`${e.program} ${e.name}: ${e.text}`); }); return seen; };
  it("shows files and pipes until q", async () => {
    const shell = lab(), seen = opened(shell);
    expect(await play(shell, "less a.txt", "q")).toMatchObject({ stdout: "", key: "q", program: "less", exitCode: 0 });
    await play(shell, "grep -h o a.txt | sort -r | less", "q");
    await play(shell, "cd d && more b.txt", "q");
    expect(seen).toEqual(["less a.txt: one\ntwo\n", "less : two\none\n", "less b.txt: b\n"]);
    expect(shell.getCwd()).toBe(`${h}/d`);
  });
  it.each([["less no.txt", "no.txt: No such file or directory"], ["less d", "d is a directory"], ["less hers.txt", "hers.txt: Permission denied"], ["less", "Missing filename"], ["nano d", "\"d\" is a directory"], ["nano hers.txt", "Error reading hers.txt: Permission denied"], ["nano", "needs the name"], ["echo a | nano", "only command"]])("%s says what is wrong", async (command, problem) => {
    const result = await lab().run(command);
    expect(result.stderr).toContain(problem);
    expect(result.exitCode).not.toBe(0);
  });
  it("passes text on when it is in the middle of a line", async () => {
    expect((await lab().run("cat a.txt | less | wc -l")).stdout).toBe("2\n");
    expect((await lab().run("less a.txt > copy.txt; cat copy.txt")).stdout).toBe("one\ntwo\n");
  });
  it("saves, makes new files, and respects permissions", async () => {
    const shell = lab(), seen = opened(shell);
    expect(await play(shell, "nano d/new.txt", { edit: "hello" })).toMatchObject({ key: "Ctrl+X", program: "nano", saved: true });
    expect(await shell.readFile(`${h}/d/new.txt`)).toBe("hello\n");
    expect((await play(shell, "nano never.txt", "Ctrl+X")).saved).toBe(false);
    expect(await shell.exists(`${h}/never.txt`)).toBe(false);
    const trying = shell.run("nano open.txt");
    while (seen.length < 3) await new Promise((r) => setTimeout(r, 0));
    expect(await shell.save("mine")).toBe("Error writing open.txt: Permission denied");
    shell.press("q");
    shell.press("Ctrl+X");
    expect((await trying).saved).toBe(false);
    await play(shell, "sudo nano open.txt", { edit: "root was here" });
    expect(await shell.readFile(`${h}/open.txt`)).toBe("root was here\n");
  });
});

describe("storage", () => {
  const inMine = (id: string, start?: string) => { const stage = allStages.find((s) => s.id === id)!; return shellFor(stage, start ?? stage.task.startDirectory); };
  const out = async (shell: GameShell, command: string) => { const r = await shell.run(command); return (r.stdout + r.stderr).trimEnd(); };

  it("df shows the full disk of the mine, and only the disk that was asked for", async () => {
    const shell = inMine("mine-df");
    expect(await out(shell, "df -h")).toMatch(/\/dev\/sda1 .* 33% \/\n\/dev\/sdb1 +4\.0M +3\.7M +\d+K +91% \/home\/player\/mines$/);
    expect((await out(shell, "df -h .")).split("\n")).toHaveLength(2);
    expect(await out(shell, "df -h ~")).toContain("/dev/sda1");
    expect(await out(shell, "df nothing")).toBe("df: nothing: No such file or directory");
    // Other stages have one ordinary disk
    expect((await out(open(), "df")).split("\n")).toHaveLength(2);
  });
  it("nothing can be saved on a full disk", async () => {
    const shell = inMine("mine-room"), full = "No space left on device";
    for (const command of ["cp west/carts.txt copy.txt", "cp -r north north2", "tar -cf north.tar north", "cat west/* west/* > big.txt"]) {
      const result = await shell.run(command);
      expect([command, result.exitCode === 0, result.stderr.includes(full)]).toEqual([command, false, true]);
    }
    expect(await out(shell, "rm -r north; cp west/carts.txt copy.txt; ls")).toContain("copy.txt");
  });
  it("du adds everything up, and sort -h understands the sizes", async () => {
    const shell = inMine("mine-du");
    expect(await out(shell, "du -sh * | sort -h")).toBe("100K\tsouth\n304K\teast\n424K\tnorth\n2.9M\twest");
    expect((await out(shell, "du -sh * | sort -rh")).split("\n")[0]).toBe("2.9M\twest");
    expect(await out(shell, "du -h west | tail -n 2")).toBe("36K\twest/ropes\n2.9M\twest");
    expect(await out(shell, "du -sh nothing")).toBe("du: cannot access 'nothing': No such file or directory");
    // sort without -h stays as it was
    expect(await out(shell, "printf '10\\n9\\n' | sort")).toBe("10\n9");
    expect(await out(shell, "printf '10\\n9\\n' | sort -n")).toBe("9\n10");
  });
  it("free shows much more available than free memory", async () => {
    const [, , , free, , , available] = (await out(inMine("mine-free"), "free")).split("\n")[1].split(/\s+/).map(Number);
    expect(free).toBeLessThan(100_000);
    expect(available).toBeGreaterThan(300 * 1024);
  });
  it("gzip makes a file smaller and gunzip brings back the same text", async () => {
    const shell = inMine("mine-gzip"), before = await out(shell, "cat autumn.txt");
    await shell.run("gzip autumn.txt");
    expect(Number(await out(shell, "wc -c < autumn.txt.gz"))).toBeLessThan(before.length / 3);
    expect(await out(shell, "zcat autumn.txt.gz")).toBe(before);
    expect(await out(shell, "gzip autumn.txt.gz")).toContain("already has .gz suffix");
    await shell.run("gunzip autumn.txt.gz");
    expect(await out(shell, "cat autumn.txt")).toBe(before);
    expect(await out(shell, "gzip ../reports")).toContain("is a directory");
    expect(await out(shell, "gzip -k spring.txt; gzip spring.txt")).not.toContain("<path>");
  });
  it("tar packs and unpacks a directory without a change", async () => {
    const shell = inMine("mine-pack");
    expect(await out(shell, "tar czf t.tar.gz tools && mkdir new && tar -xzf t.tar.gz -C new && diff tools/history.txt new/tools/history.txt && echo same")).toBe("same");
    expect(await out(shell, "tar -tzf t.tar.gz")).toBe("tools/\ntools/axe.txt\ntools/hammer.txt\ntools/history.txt\ntools/ropes/\ntools/ropes/long.txt");
    expect(await out(shell, "file t.tar.gz")).toContain("gzip compressed data");
    expect(await out(shell, "tar -czf t2.tar.gz nothing")).toContain("tar: nothing: Cannot stat: No such file or directory");
    expect(await out(shell, "tar -tf nothing.tar.gz")).toContain("Cannot open: No such file or directory");
    expect(await out(shell, "tar -xzf notes.txt")).toContain("not in gzip format");
    // The wrong order does not destroy the directory
    expect(await out(shell, "tar -czf tools t.tar.gz")).toContain("Is a directory");
    expect(await out(shell, "cat tools/axe.txt")).toContain("red handle");
  });
});

describe("help", () => {
  it("knows one line about every command that a stage teaches", async () => {
    const shell = open(), words = new Set(allStages.flatMap((s) => s.command.split(", ").map((c) => c.split(" ")[0])).filter((w) => /^[a-z]{2,}$/.test(w) && !["final", "task", "exit"].includes(w)));
    for (const word of words) expect((await shell.run(`whatis ${word}`)).stdout, word).toContain(`${word} (1)`);
    expect((await shell.run("apropos copy")).stdout).toBe((await shell.run("man -k copy")).stdout);
    expect((await shell.run("apropos copy")).stdout).toContain("cp (1)");
    expect((await shell.run("whatis nothing")).exitCode).toBe(16);
  });
});

describe("stages", () => {
  it.each(allStages)("$id: the solution completes the task, and not before the last command", async (stage) => {
    const shell = shellFor(stage, stage.task.startDirectory);
    const commands = stage.task.solution.filter((c) => typeof c === "string" && !isKey(c));
    for (const [i, command] of stage.task.solution.entries()) {
      if (typeof command !== "string" || isKey(command)) continue;
      const passed = await allChecksPass(stage.task.checks, shell, await play(shell, command, stage.task.solution[i + 1]));
      expect(passed).toBe(command === commands.at(-1));
    }
  });
  it.each(allStages.filter((s) => s.practice))("$id: every practise step works", async (stage) => {
    const shell = shellFor(stage, stage.practice!.startDirectory);
    for (const step of stage.practice!.steps) expect(practiceStepDone(step, await play(shell, step.command, step.edit === undefined ? step.key : { edit: step.edit }))).toBe(true);
  });
  it.each([...library.stages, ...factory.stages, ...castle.stages, ...power.stages, ...harbour.stages, ...mines.stages].filter((s) => s.learn.example))("$id: the example shows what the command really prints", async (stage) => {
    const { command, output, directory } = stage.learn.example!;
    expect((await shellFor(stage, directory!).run(command)).stdout.trimEnd().replace(/\w{3} [ \d]\d \d\d:\d\d/, "DATE")).toBe(output.replace(/\w{3} [ \d]\d \d\d:\d\d/, "DATE"));
  });
  it.each([
    ["nav-ls", ["ls -A"]], ["nav-ls", ["cd ..", "ls -la village"]],
    ["nav-cd", ["cd village", "cd market"]], ["nav-cd", ["cd ~/village/market"]],
    ["nav-parent", ["cd ..", "cd well"]], ["nav-parent", ["cd", "cd village/well"]],
    ["fs-mkdir", ["mkdir shelves", "cd shelves", "mkdir top"]], ["fs-touch", ["cd shelves", "touch saws.txt", "touch hammers.txt"]],
    ["fs-cp", ["mkdir tools-backup", "cp tools/hammer.txt tools/drill.txt tools-backup"]], ["fs-cp", ["cp -r tools/ tools-backup"]],
    ["fs-mv", ["cd paint", "mv brown-pant.txt brown-paint.txt", "cd ../floor", "mv saw.txt ../tools"]],
    ["fs-rm", ["rm old-boxes/*", "rmdir old-boxes", "cd floor", "rm broken-chair.txt"]],
    ["fs-many", ["cd floor", "mv chair.plan ../plans", "mv table.plan ../plans", "mv door.plan ../plans"]],
    ["fs-tidy", ["mkdir finished", "mv floor/good-chair.txt finished", "mv finished/good-chair.txt finished/chair.txt", "rm rubbish/*", "rmdir rubbish", "cd floor", "mv *.plan ../plans", "cd ..", "mkdir plans-backup", "cp plans/*.plan plans-backup"]],
    ["lib-cat", ["cd desk", "head note.txt"]], ["lib-cat", ["cat desk/*"]], ["lib-head", ["cd desk", "tail -3 visitors.txt"]],
    ["lib-grep", ["cd desk", "grep Key lost-and-found.txt"]], ["lib-grep", ["grep -n moon desk/lost-and-found.txt"]],
    ["lib-shelves", ["cd shelves", "grep -r 'secret room' ."]], ["lib-shelves", ["grep -rl secret ."]],
    ["lib-find", ["cd shelves/travel/boats", "mv moon-diary.txt ../../stars"]], ["lib-man", ["cd shelves/stars", "grep --count moon moon-diary.txt"]], ["lib-man", ["grep moon shelves/stars/moon-diary.txt | wc -l"]],
    ["lib-page", ["cd secret-room", "cat letter.txt", "cd chest", "cat silver.page", "mv silver.page ../../book-of-lights"]],
    ["fac-echo", ["echo \"Apples\" >apples.txt", "echo \"Keep cool\" >>apples.txt"]], ["fac-echo", ["echo Keep cool > apples.txt", "echo Apples > apples.txt", "echo Keep cool >> apples.txt"]],
    ["fac-pipe", ["cat office/orders.txt | tail -n 5 | grep apples"]], ["fac-pipe", ["cd office", "tail -5 orders.txt | grep apples"]],
    ["fac-count", ["grep -c apples office/orders.txt"]], ["fac-count", ["cat office/orders.txt | grep apples | wc -l"]],
    ["fac-sort", ["cd scales", "sort -n -r weights.txt"]], ["fac-sort", ["cat scales/weights.txt | sort -nr"]],
    ["fac-uniq", ["cat belt/today.txt | sort | uniq -c | sort -rn"]], ["fac-cut", ["cut -d, -f1,2 office/orders.txt | grep plums | cut -d, -f1 | sort"]],
    ["fac-errors", ["cat cutter.txt washer.txt packer.txt 2> errors.txt", "cat cutter.txt washer.txt packer.txt > good.txt"]],
    ["fac-errors", ["cd ..", "cat reports/cutter.txt reports/washer.txt reports/packer.txt 2>reports/errors.txt >reports/good.txt"]],
    ["fac-best", ["cat office/festival.txt | cut -d , -f 2 | sort | uniq -c | sort -n | tail -n 1 > best.txt"]],
    ["fac-best", ["cut -d , -f 2 office/festival.txt > fruit.txt", "sort fruit.txt | uniq -c > counted.txt", "sort -rn counted.txt | head -n 1 > best.txt"]],
    ["cas-read", ["cd hall", "ls -l", "cat candles.txt"]], ["cas-run", ["chmod 755 gate.sh", "./gate.sh"]], ["cas-run", ["cd ..", "chmod u+x gate/gate.sh", "gate/gate.sh"]],
    ["cas-who", ["chmod g-rw,o-r secret.txt"]], ["cas-who", ["chmod 600 secret.txt"]], ["cas-number", ["chmod 644 *.txt", "chmod go-r diary.txt", "chmod a+rx,u+w music.sh"]],
    ["cas-owner", ["sudo chown -R rosa:cooks kitchen"]], ["cas-rooms", ["cd rooms", "sudo chmod go-rwx kitchen guardroom", "sudo chown rosa:cooks kitchen", "sudo chown hugo:guards guardroom", "cd ..", "chmod 755 open.sh", "./open.sh"]],
    ["pow-ps", ["pgrep water-pump > pump.txt"]], ["pow-ps", ["cd ..", "ps -ef", "echo 305 >control/pump.txt"]], ["pow-top", ["ps aux --sort=-%cpu | head -n 3", "echo popcorn-maker>report.txt"]],
    ["pow-stop", ["cd ..", "tests/test-bell.sh", "Ctrl+C"]], ["pow-stop", ["bash test-bell.sh", "Ctrl+C"]], ["pow-stop", ["./test-bell.sh", "Ctrl+Z", "fg", "Ctrl+C"]],
    ["pow-jobs", ["./north-mill.sh", "Ctrl+Z", "bg", "./south-mill.sh&", "jobs -l"]], ["pow-jobs", ["./north-mill.sh & ./south-mill.sh &", "ps"]],
    ["pow-kill", ["pkill -9 whistle"]], ["pow-kill", ["killall steam-whistle", "killall -9 steam-whistle"]], ["pow-kill", ["kill -KILL $(pgrep steam-whistle)"]],
    ["pow-wheel", ["./generator.sh &", "pkill -9 right-wheel"]], ["pow-wheel", ["./generator.sh", "Ctrl+Z", "bg", "sudo kill -9 512"]],
    ["net-name", ["hostname -I > sign.txt"]], ["net-name", ["cd ..", "ip -br addr", "echo '10.0.0.5' >gate/sign.txt"]],
    ["net-ping", ["ping -c 1 10.0.0.23", "echo west-harbour>silent.txt"]], ["net-ping", ["for h in $(cat harbours.txt); do ping -c 1 $h > /dev/null || echo $h > silent.txt; done"]],
    ["net-curl", ["curl http://weather-station/tomorrow.txt > report.txt"]], ["net-curl", ["curl -O weather-station/tomorrow.txt", "mv tomorrow.txt report.txt"]],
    ["net-ssh", ["ssh lighthouse", "cd lamp", "cat *", "exit", "echo sunflower > word.txt"]], ["net-ssh", ["ssh player@lighthouse 'grep -o sunflower lamp/logbook.txt' > word.txt"]],
    ["net-scp", ["cd ..", "scp player@north-harbour:cargo.txt cargo", "scp cargo/ship-list.txt north-harbour:/home/player/arrivals/"]], ["net-scp", ["scp ship-list.txt player@north-harbour:", "ssh player@north-harbour", "mv ship-list.txt arrivals", "exit", "scp player@north-harbour:~/cargo.txt cargo.txt"]],
    ["net-connect", ["echo power on > east.txt", "scp east.txt player@lighthouse:cables/east-harbour.txt", "ping -c 2 east-harbour"]], ["net-connect", ["ssh player@lighthouse 'cp cables/north-harbour.txt cables/east-harbour.txt'", "ping east-harbour -c 3 | tail -n 5"]],
    ["fs-nano", ["echo Hammers and saws > shelf.txt", "echo Please put everything back. >> shelf.txt"]], ["fs-nano", ["sed -i s/Hamsters/Hammers/ shelf.txt"]],
    ["lib-less", ["grep Edda stand/house-book.txt | less", "q", "cd corners", "cd clock"]], ["fac-history", ["!grep -v"]], ["fac-history", ["grep -v broken stamps/switches.txt | head -n 3 > stamps/start.txt"]],
    ["pow-env", ["COLOR=green ./signal.sh"]], ["pow-env", ["COLOR=green", "export COLOR", "cat signal.sh", "./signal.sh"]], ["pow-env", ["export COLOR=green; bash signal.sh"]],
    ["pow-alias", ["echo \"alias busy='ps aux --sort=-%cpu'\" >> ~/.bashrc", "source ~/.bashrc", "busy"]], ["pow-alias", ["cd", "echo 'alias busy=\"ps aux --sort=-%cpu\"' >> .bashrc", ". .bashrc", "busy | head -n 3"]],
    ["net-curl", ["wget weather-station/tomorrow.txt", "mv tomorrow.txt report.txt"]], ["net-curl", ["wget -q -O report.txt http://weather-station/tomorrow.txt"]],
    ["nav-letter", ["cd ..", "cd hall", "ls", "cd archive", "ls", "ls -a"]],
    ["mine-df", ["cd ..", "df -h", "echo 91 >board/full.txt"]], ["mine-du", ["rm -r west/dust"]], ["mine-du", ["cd west/dust", "du -h ..", "rm *", "cd ..", "rmdir dust"]],
    ["mine-free", ["free -m", "echo 418 > memory.txt"]], ["mine-free", ["free -h | tail -n 2 | head -n 1 | tr -s ' ' | cut -d ' ' -f 7 > memory.txt"]],
    ["mine-gzip", ["cd ..", "du -h reports/*", "gzip reports/summer.txt"]], ["mine-open", ["cd ..", "file cave/*", "tar xf cave/barrel -C cave"]], ["mine-open", ["tar -xvzf barrel"]],
    ["mine-pack", ["tar -cvzf tools.tar.gz tools/", "tar -tzvf tools.tar.gz"]], ["mine-pack", ["cd ..", "tar -czf cart/tools.tar.gz -C cart tools", "tar tf cart/tools.tar.gz"]],
    ["mine-room", ["tar -czf north.tar.gz north && tar -tf north.tar.gz && rm -r north", "df"]],
  ])("%s accepts another correct solution %j", async (id, commands) => {
    const stage = allStages.find((s) => s.id === id)!;
    const shell = shellFor(stage, stage.task.startDirectory);
    let passed = false;
    for (const [i, command] of commands.entries()) if (!isKey(command)) passed = await allChecksPass(stage.task.checks, shell, await play(shell, command, commands[i + 1]));
    expect(passed).toBe(true);
  });
  it.each([
    ["fs-cp", ["mv tools tools-backup"]], ["fs-rm", ["rm -r old-boxes", "rm floor/*"]], ["fs-many", ["mv floor/* plans/"]],
    ["fs-tidy", ["cp -r plans plans-backup", "mv floor/*.plan plans/", "mkdir finished", "mv floor/good-chair.txt finished/chair.txt", "rm -r rubbish"]],
    ["lib-head", ["tail desk/visitors.txt", "cat desk/visitors.txt", "head -n 3 desk/visitors.txt"]], ["lib-grep", ["cat desk/lost-and-found.txt", "grep key desk/lost-and-found.txt"]],
    ["lib-shelves", ["ls shelves/history", "cat shelves/history/old-house.txt"]], ["lib-find", ["cp shelves/travel/boats/moon-diary.txt shelves/stars/"]],
    ["lib-man", ["grep -n moon shelves/stars/moon-diary.txt", "man grep"]], ["lib-page", ["mv shelves/nature/blue.page book-of-lights/", "mv secret-room/chest/silver.page book-of-lights/"]],
    ["fac-echo", ["echo Apples", "echo Apples > apples.txt", "echo Keep cool > apples.txt"]], ["fac-pipe", ["grep apples office/orders.txt", "tail -n 5 office/orders.txt"]],
    ["fac-count", ["wc -l office/orders.txt", "grep apples office/orders.txt"]], ["fac-sort", ["sort scales/weights.txt", "sort -r scales/weights.txt", "sort -n scales/weights.txt"]],
    ["fac-uniq", ["uniq -c belt/today.txt", "sort belt/today.txt | uniq"]], ["fac-cut", ["grep plums office/orders.txt", "cut -d , -f 1 office/orders.txt", "grep plums office/orders.txt | cut -d , -f 2"]],
    ["fac-errors", ["cat cutter.txt washer.txt packer.txt", "cat cutter.txt washer.txt packer.txt > good.txt", "cat cutter.txt washer.txt packer.txt > good.txt 2> good.txt"]],
    ["fac-best", ["cut -d , -f 2 office/festival.txt | uniq -c | sort -rn | head -n 1 > best.txt", "sort -t , -k 3 -rn office/festival.txt | head -n 1 > best.txt", "cut -d , -f 2 office/festival.txt | sort | uniq -c > best.txt"]],
    ["cas-read", ["cat hall/*", "ls -l hall", "cat hall/clock.txt"]], ["cas-run", ["./gate.sh", "cat gate.sh", "bash gate.sh", "chmod +x gate.sh"]],
    ["cas-who", ["chmod o-r secret.txt", "chmod 000 secret.txt", "chmod 400 secret.txt"]], ["cas-number", ["chmod 777 diary.txt news.txt music.sh", "chmod 644 diary.txt news.txt music.sh"]],
    ["cas-owner", ["chown rosa kitchen", "sudo chown hugo kitchen", "sudo chmod 777 kitchen"]], ["cas-rooms", ["chmod +x open.sh", "./open.sh", "sudo chmod 700 rooms/kitchen rooms/guardroom", "./open.sh", "chown rosa rooms/kitchen"]],
    ["pow-ps", ["echo 287 > pump.txt", "ps aux | grep water > pump.txt"]], ["pow-top", ["echo photo-album > report.txt", "ps aux > report.txt"]],
    ["pow-stop", ["./fan.sh", "Ctrl+C", "./test-lamp.sh", "./test-pump.sh", "Ctrl+C", "./test-bell.sh", "Ctrl+Z"]], ["pow-jobs", ["./north-mill.sh &", "jobs", "./south-mill.sh", "Ctrl+Z", "jobs"]],
    ["pow-kill", ["kill 417", "killall steam-whistle", "sudo kill 417", "kill -9 41"]], ["pow-kill", ["sudo pkill -9 't'"]],
    ["net-name", ["hostname > sign.txt", "echo 127.0.0.1 > sign.txt", "echo 10.0.0.5/24 > sign.txt"]], ["net-ping", ["ping -c 1 west-harbour", "echo east-harbour > silent.txt", "cp harbours.txt silent.txt"]],
    ["net-curl", ["curl -o report.txt weather-station/today.txt", "curl -o report.txt weather-station", "curl weather-station/tomorrow.txt"]], ["net-ssh", ["ssh player@lighthouse", "cat lamp/logbook.txt", "echo sunflower > word.txt", "exit"]],
    ["net-scp", ["scp ship-list.txt player@north-harbour", "scp ship-list.txt player@north-harbour:", "scp player@north-harbour:cargo.txt ."]],
    ["net-connect", ["ping -c 1 north-harbour", "ping -c 1 east-harbour", "ssh player@lighthouse", "echo power on > cables/east-harbour.txt", "ping -c 1 west-harbour"]],
    ["fs-nano", ["echo Hammers and saws > shelf.txt"]], ["lib-less", ["less stand/house-book.txt", "q", "cd corners/stairs"]], ["fac-history", ["history", "!!", "!12", "!99"]],
    ["pow-env", ["./signal.sh", "COLOR=green", "./signal.sh", "cat signal.sh", "echo $COLOR", "export COLOR=blue", "./signal.sh"]],
    ["pow-alias", ["alias busy='ps aux --sort=-%cpu'", "busy", "echo \"alias busy='ps aux'\" >> ~/.bashrc", "cat ~/.bashrc"]], ["net-curl", ["wget weather-station/tomorrow.txt", "wget -O report.txt weather-station/nothing.txt"]],
    ["mine-df", ["df -h .", "echo 33% > full.txt", "df -h > full.txt"]], ["mine-du", ["rm -r north", "rm -r west"]], ["mine-free", ["echo 48Mi > memory.txt", "free -h > memory.txt", "echo 1.0Gi > memory.txt"]],
    ["mine-gzip", ["gzip -k summer.txt", "gzip winter.txt"]], ["mine-gzip", ["gzip *"]], ["mine-open", ["cat barrel", "tar -tf barrel", "tar -xzf bottle", "mv barrel barrel.tar.gz"]],
    ["mine-pack", ["tar -czf tools.tar.gz tools/axe.txt", "tar -tf tools.tar.gz", "gzip tools", "mv tools tools.tar.gz", "tar -tf tools.tar.gz"]],
    ["mine-room", ["df -h", "rm -r north", "df -h"]], ["mine-room", ["tar -czf north.tar.gz north", "df -h", "tar -czf west.tar.gz west", "rm -r west", "df -h"]],
    ["pow-wheel", ["./generator.sh &", "kill 512", "pkill -9 wheel"]], ["pow-wheel", ["kill -9 512", "./generator.sh", "Ctrl+C"]],
  ])("%s refuses the wrong solution %j", async (id, commands) => {
    const stage = allStages.find((s) => s.id === id)!;
    const shell = shellFor(stage, stage.task.startDirectory);
    for (const [i, command] of commands.entries()) if (!isKey(command)) expect(await allChecksPass(stage.task.checks, shell, await play(shell, command, commands[i + 1]))).toBe(false);
  });
  it("has unique stage ids, a map point and changes that name real stages", () => {
    expect(new Set(allStages.map((s) => s.id)).size).toBe(allStages.length);
    for (const place of places) {
      const ids = place.stages.map((s) => s.id);
      expect(Object.keys(place.layout.stagePositions)).toEqual(ids);
      expect(Object.keys(place.layout.pathCorners)).toEqual(ids);
      for (const o of [...place.layout.objects, ...place.layout.lamps]) for (const id of [o.from, o.until]) if (id) expect(ids).toContain(id);
    }
  });
  it("does not accept a practise command that failed", async () => {
    const shell = open("/home/player/village");
    expect(practiceStepDone({ instruction: "", command: "cd village" }, await shell.run("cd village"))).toBe(false);
  });
  it("accepts a practise command with fewer spaces around arrows and pipes, but no other command", async () => {
    const shell = open(), step = { instruction: "", command: "ls | head -n 1 > x.txt" };
    expect(practiceStepDone(step, await shell.run("ls|head -n 1 >x.txt"))).toBe(true);
    expect(practiceStepDone(step, await shell.run("ls | head -n 1 >> x.txt"))).toBe(false);
    expect(practiceStepDone({ ...step, command: "cat no.txt" }, await shell.run("cat no.txt"))).toBe(false);
    expect(practiceStepDone({ ...step, command: "cat no.txt", fails: true }, await shell.run("cat no.txt"))).toBe(true);
  });
  it("plain ls does not reveal the hidden map", async () => {
    const stage = allStages[1];
    const shell = shellFor(stage, stage.task.startDirectory);
    expect(await allChecksPass(stage.task.checks, shell, await shell.run("ls"))).toBe(false);
  });
});
