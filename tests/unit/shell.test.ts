import { describe, expect, it } from "vitest";
import { castle } from "../../src/content/castle/place.ts";
import { factory } from "../../src/content/factory/place.ts";
import { library } from "../../src/content/library/place.ts";
import { places } from "../../src/content/openPlaces.ts";
import { allChecksPass, practiceStepDone } from "../../src/game/checks.ts";
import { createGameShell } from "../../src/shell/gameShell.ts";

const allStages = places.flatMap((p) => p.stages);
const files = allStages[0].files;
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
  it("lists earlier commands", async () => {
    const shell = open();
    await shell.run("pwd");
    await shell.run("ls -a");
    expect((await shell.run("history")).stdout).toBe("    1  pwd\n    2  ls -a\n    3  history\n");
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

describe("permissions", () => {
  const c = "/home/player/c";
  const guarded = () => createGameShell(
    { [`${c}/mine.txt`]: "mine\n", [`${c}/hers.txt`]: "hers\n", [`${c}/shared.txt`]: "shared\n", [`${c}/room/x.txt`]: "x\n", [`${c}/show/y.txt`]: "y\n" }, c,
    { [`${c}/hers.txt`]: "rosa:cooks rw-------", [`${c}/shared.txt`]: "rosa:helpers rw-rw-r--", [`${c}/room`]: "hugo:guards rwx------", [`${c}/show`]: "rosa:cooks r-xr-xr-x" },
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

describe("stages", () => {
  it.each(allStages)("$id: the solution completes the task, and not before the last command", async (stage) => {
    const shell = createGameShell(stage.files, stage.task.startDirectory, stage.locks);
    for (const [i, command] of stage.task.solution.entries()) {
      const passed = await allChecksPass(stage.task.checks, shell, await shell.run(command));
      expect(passed).toBe(i === stage.task.solution.length - 1);
    }
  });
  it.each(allStages.filter((s) => s.practice))("$id: every practise step works", async (stage) => {
    const shell = createGameShell(stage.files, stage.practice!.startDirectory, stage.locks);
    for (const step of stage.practice!.steps) expect(practiceStepDone(step, await shell.run(step.command))).toBe(true);
  });
  it.each([...library.stages, ...factory.stages, ...castle.stages].filter((s) => s.learn.example))("$id: the example shows what the command really prints", async (stage) => {
    const { command, output, directory } = stage.learn.example!;
    expect((await createGameShell(stage.files, directory!, stage.locks).run(command)).stdout.trimEnd().replace(/\w{3} [ \d]\d \d\d:\d\d/, "DATE")).toBe(output.replace(/\w{3} [ \d]\d \d\d:\d\d/, "DATE"));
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
    ["nav-letter", ["cd ..", "cd hall", "ls", "cd archive", "ls", "ls -a"]],
  ])("%s accepts another correct solution %j", async (id, commands) => {
    const stage = allStages.find((s) => s.id === id)!;
    const shell = createGameShell(stage.files, stage.task.startDirectory, stage.locks);
    let passed = false;
    for (const command of commands) passed = await allChecksPass(stage.task.checks, shell, await shell.run(command));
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
  ])("%s refuses the wrong solution %j", async (id, commands) => {
    const stage = allStages.find((s) => s.id === id)!;
    const shell = createGameShell(stage.files, stage.task.startDirectory, stage.locks);
    for (const command of commands) expect(await allChecksPass(stage.task.checks, shell, await shell.run(command))).toBe(false);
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
    const shell = createGameShell(stage.files, stage.task.startDirectory, stage.locks);
    expect(await allChecksPass(stage.task.checks, shell, await shell.run("ls"))).toBe(false);
  });
});
