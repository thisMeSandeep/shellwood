// A pretend network. Every computer in it is a small shell with its own files, and nothing ever leaves the game.
import { type CustomCommand, type IFileSystem, defineCommand } from "just-bash/browser";
import type { GameShell, ShellResult } from "./gameShell.ts";
import { HOME } from "./permissions.ts";
import { type Machine, type ShellEvent, splitLine, today } from "./processes.ts";

export interface Computer {
  address: string;
  delay?: number; // milliseconds until it answers a ping, 0.4 if missing
  silent?: boolean; // it is on the network, but it does not answer
  cable?: { on: string; file: string; line: string }; // it answers only while this file on another computer has this line
  pages?: Record<string, string>; // what its web server gives out: "/today.txt" -> text
  files?: Record<string, string>; // its own files. Only computers with files let the player in.
  greeting?: string; // printed after ssh
  people?: string[]; // other users who are logged in
}

export interface Network {
  name: string; // the computer of the player
  address: string;
  computers: Record<string, Computer>;
}

/** The parts of a shell that only the network uses. */
export interface LocalShell extends GameShell {
  fs: IFileSystem;
  runWhole(command: string): Promise<ShellResult>; // from start to end, without live programs
  goTo(directory: string): void;
  remember(command: string): void; // adds a line to the history
  recall(command: string): { line: string } | { problem: string }; // puts earlier commands in the place of !!
}

/** What a computer gets because it is in a network. */
export interface NetworkTools {
  commands: CustomCommand[];
  live(words: string[]): Promise<Machine | null>; // a program that prints while it runs
  people: string; // what "who" prints
}

const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });

const help: Record<string, string> = {
  hostname: "hostname - print the name of this computer\nUsage: hostname [OPTION]\nOptions:\n  -I            print the addresses of this computer\n",
  ip: "ip - print the network addresses of this computer\nUsage: ip addr\nThe address is in the line that starts with inet.\nOptions:\n  -br           a short list, as in ip -br addr\n",
  ping: "ping - ask another computer if it can hear you\nUsage: ping [-c COUNT] NAME or ADDRESS\nWithout -c, ping continues until you press Ctrl+C.\nOptions:\n  -c COUNT      stop after COUNT messages\n",
  curl: "curl - get something from a server\nUsage: curl [OPTIONS] ADDRESS\nOptions:\n  -o FILE       save it into FILE, and do not print it\n  -O            save it into a file with the same name\n  -f            fail if the page does not exist\n  -s            be silent about problems\n",
  wget: "wget - save something from a server\nUsage: wget [OPTIONS] ADDRESS\nThe file gets the same name as the page.\nOptions:\n  -O FILE       choose the name of the file\n  -q            be quiet\n",
  ssh: "ssh - work on another computer\nUsage: ssh [USER@]NAME [COMMAND]\nWith a COMMAND, ssh runs only this command there and comes back.\nType exit to leave the other computer.\n",
  scp: "scp - copy files between computers\nUsage: scp [-r] SOURCE... TARGET\nA place on another computer is USER@NAME:PATH. Without a PATH, it is your home directory there.\nOptions:\n  -r            also copy directories\n",
};

interface Ping { name: string; address: string; count: number | null; answers: boolean; delay: number }

export function connectNetwork(network: Network, open: (name: string, tools: NetworkTools) => LocalShell): GameShell {
  const shells = new Map<string, LocalShell>();
  const listeners = new Set<(event: ShellEvent) => void>();
  const visits: { name: string; back: string }[] = []; // the computers the player went to with ssh, the newest last
  const computers: Record<string, Computer> = { ...network.computers, [network.name]: { address: network.address, files: {} } };

  const shellOf = (name: string): LocalShell => {
    let shell = shells.get(name);
    if (!shell) {
      shell = open(name, toolsOf(name));
      shell.listen((event) => { for (const listener of listeners) listener(event); });
      shells.set(name, shell);
    }
    return shell;
  };
  const here = () => shellOf(visits.at(-1)?.name ?? network.name);

  /** Finds a computer by its name or address, as seen from another one. */
  const find = (word: string, from: string): string | undefined => {
    if (word === "localhost" || word === "127.0.0.1") return from;
    return Object.keys(computers).find((name) => name === word.toLowerCase() || computers[name].address === word);
  };
  const answers = async (name: string): Promise<boolean> => {
    const { silent, cable } = computers[name];
    if (silent) return false;
    if (!cable) return true;
    const shell = shellOf(cable.on);
    return (await shell.exists(cable.file)) && !(await shell.isDirectory(cable.file)) && (await shell.readFile(cable.file)).trim() === cable.line;
  };

  // ---- ping
  const readPing = async (args: string[], from: string): Promise<Ping | { problem: string }> => {
    let count: number | null = null, target = "";
    for (let i = 0; i < args.length; i++) {
      const option = args[i].match(/^-([a-zA-Z])(.*)$/);
      if (!option) { target = args[i]; continue; }
      if (!/[ciWw]/.test(option[1])) return { problem: `ping: invalid option -- '${option[1]}'` };
      const value = option[2] || (args[++i] ?? "");
      if (!value) return { problem: `ping: option requires an argument -- '${option[1]}'` };
      if (option[1] !== "c") continue;
      if (!/^\d+$/.test(value) || Number(value) < 1) return { problem: `ping: invalid argument: '${value}'` };
      count = Number(value);
    }
    if (!target) return { problem: "ping: usage error: Destination address required" };
    const name = find(target, from);
    if (!name) {
      // A number can always be asked, even if no computer has it
      return /^\d+(\.\d+){3}$/.test(target) ? { name: target, address: target, count, answers: false, delay: 0 } : { problem: `ping: ${target}: Name or service not known` };
    }
    return { name, address: computers[name].address, count, answers: name === from || (await answers(name)), delay: computers[name].delay ?? 0.4 };
  };
  const pingTime = (ping: Ping, i: number) => ping.delay * (1 + ((i * 7 + ping.name.length) % 10) / 20);
  const pingHead = (ping: Ping) => `PING ${ping.name} (${ping.address}) 56(84) bytes of data.\n`;
  const pingLine = (ping: Ping, i: number, from: string) => (ping.answers
    ? `64 bytes from ${ping.name} (${ping.address}): icmp_seq=${i + 1} ttl=64 time=${pingTime(ping, i).toFixed(2)} ms`
    : `From ${computers[from].address} icmp_seq=${i + 1} Destination Host Unreachable`);
  const pingEnd = (ping: Ping, sent: number) => {
    const times = Array.from({ length: sent }, (_, i) => pingTime(ping, i));
    const answer = ping.answers ? `${sent} received, 0% packet loss` : "0 received, 100% packet loss";
    return `\n--- ${ping.name} ping statistics ---\n${sent} packets transmitted, ${answer}, time ${Math.max(0, sent - 1) * 1001}ms`
      + (ping.answers ? `\nrtt min/avg/max = ${Math.min(...times).toFixed(2)}/${(times.reduce((a, b) => a + b, 0) / sent).toFixed(2)}/${Math.max(...times).toFixed(2)} ms` : "");
  };

  const readUrl = (url: string) => {
    const [, scheme, host = "", port, path] = url.match(/^(?:(\w+):\/\/)?([^/:]*)(?::(\d+))?(\/.*)?$/) ?? [];
    return { scheme, host, port, path } as { scheme?: string; host: string; port?: string; path?: string };
  };

  // ---- ssh and scp
  /** Checks if the player may enter a computer. The word is "user@name" or only "name". */
  const enter = async (word: string, from: string): Promise<{ name: string } | { problem: string }> => {
    const at = word.indexOf("@"), user = at < 0 ? "player" : word.slice(0, at), target = word.slice(at + 1), name = find(target, from);
    if (!name) return { problem: `ssh: Could not resolve hostname ${target}: Name or service not known` };
    if (name !== from && !(await answers(name))) return { problem: `ssh: connect to host ${target} port 22: No route to host` };
    if (!computers[name].files) return { problem: `ssh: connect to host ${target} port 22: Connection refused` };
    if (user !== "player") return { problem: `${user}@${target}: Permission denied (publickey,password).` };
    return { name };
  };
  const readSsh = (args: string[]) => {
    const rest = [...args];
    while (rest[0]?.startsWith("-")) if (/^-[pli]$/.test(rest.shift()!)) rest.shift();
    return { target: rest[0], command: rest.slice(1).join(" ") };
  };

  const copy = async (from: IFileSystem, source: string, to: IFileSystem, target: string, lines: string[]): Promise<void> => {
    if ((await from.stat(source)).isDirectory) {
      if (!(await to.exists(target))) await to.mkdir(target);
      for (const name of (await from.readdir(source)).sort()) await copy(from, `${source}/${name}`, to, `${target}/${name}`, lines);
      return;
    }
    const bytes = await from.readFileBuffer(source);
    await to.writeFile(target, bytes);
    lines.push(`${source.slice(source.lastIndexOf("/") + 1).padEnd(20)} 100% ${String(bytes.length).padStart(5)}    ${(bytes.length / 10).toFixed(1).padStart(5)}KB/s   00:00`);
  };

  function toolsOf(self: string): NetworkTools {
    const command = (name: string, run: Parameters<typeof defineCommand>[1]) =>
      defineCommand(name, async (args, context) => (args[0] === "--help" ? ok(help[name]) : run(args, context)));
    const { address } = computers[self];

    const hostname = command("hostname", async (args) => {
      if (args.length === 0) return ok(`${self}\n`);
      if (/^-[iI]$/.test(args[0])) return ok(`${address}\n`);
      return args[0].startsWith("-") ? fail(`hostname: invalid option -- '${args[0].slice(1)}'`) : fail("hostname: you must be root to change the host name");
    });

    const ip = command("ip", async (args) => {
      const words = args.filter((a) => !a.startsWith("-")), short = args.some((a) => /^-br/.test(a));
      if (words.length === 0) return fail(help.ip.trimEnd());
      if (!/^a(d(d(r(e(s(s)?)?)?)?)?)?$/.test(words[0])) return fail(`Object "${words[0]}" is unknown, try "ip addr".`);
      if (short) return ok(`lo               UNKNOWN        127.0.0.1/8\neth0             UP             ${address}/24\n`);
      return ok([
        "1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN", "    link/loopback 00:00:00:00:00:00", "    inet 127.0.0.1/8 scope host lo",
        "2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP", `    link/ether 52:54:00:0a:00:${Number(address.split(".")[3]).toString(16).padStart(2, "0")}`, `    inet ${address}/24 brd 10.0.0.255 scope global eth0`,
      ].join("\n") + "\n");
    });

    /** For pipes and scripts. A ping that the player types alone prints live. */
    const ping = command("ping", async (args) => {
      const asked = await readPing(args, self);
      if ("problem" in asked) return fail(asked.problem, 2);
      const count = Math.min(asked.count ?? 5, 100);
      const lines = Array.from({ length: count }, (_, i) => pingLine(asked, i, self));
      return { ...ok(`${pingHead(asked)}${lines.join("\n")}\n${pingEnd(asked, count)}\n`), exitCode: asked.answers ? 0 : 1 };
    });

    const curl = command("curl", async (args, context) => {
      let file: string | null = null, sameName = false, url = "", silent = false, strict = false;
      for (let i = 0; i < args.length; i++) {
        const word = args[i];
        if (word === "-o" || word === "--output") { file = args[++i] ?? ""; if (!file) return fail("curl: option -o: requires parameter", 2); }
        else if (/^-[OsSfL]+$/.test(word)) { sameName ||= word.includes("O"); silent ||= word.includes("s"); strict ||= word.includes("f"); }
        else if (word.startsWith("-")) return fail(`curl: option ${word}: is unknown\ncurl: try 'curl --help' for more information`, 2);
        else url = word;
      }
      if (!url) return fail("curl: try 'curl --help' for more information", 2);
      const problem = (code: number, text: string) => (silent ? { stdout: "", stderr: "", exitCode: code } : fail(`curl: (${code}) ${text}`, code));
      const { scheme, host, port, path } = readUrl(url);
      if (scheme && !/^https?$/.test(scheme)) return problem(1, `Protocol "${scheme}" not supported`);
      if (!host) return problem(3, "URL rejected: No host part in the URL");
      const name = find(host, self), pages = name ? computers[name].pages : undefined;
      if (!name) return problem(6, `Could not resolve host: ${host}`);
      if (!pages || (port && port !== "80") || !(await answers(name))) return problem(7, `Failed to connect to ${host} port ${port ?? 80}: Couldn't connect to server`);
      const page = pages[path ?? "/"];
      if (page === undefined && strict) return problem(22, "The requested URL returned error: 404");
      const text = page ?? "404 Not Found: this server has no page with this name.\n";
      if (sameName) { file = (path ?? "").slice((path ?? "").lastIndexOf("/") + 1); if (!file) return problem(23, "Remote file name has no length"); }
      if (!file) return ok(text);
      const full = context.fs.resolvePath(context.cwd, file), folder = full.slice(0, full.lastIndexOf("/")) || "/";
      try {
        if (!(await context.fs.exists(folder))) throw new Error("no such directory");
        await context.fs.writeFile(full, text);
        return ok();
      } catch { return problem(23, `Failure writing output to destination: ${file}`); }
    });

    const wget = command("wget", async (args, context) => {
      let file = "", url = "", quiet = false;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === "-O") { file = args[++i] ?? ""; if (!file) return fail("wget: option requires an argument -- 'O'", 2); }
        else if (args[i] === "-q") quiet = true;
        else if (args[i].startsWith("-")) return fail(`wget: unrecognized option '${args[i]}'\nTry 'wget --help' for more options.`, 2);
        else url = args[i];
      }
      if (!url) return fail("wget: missing URL\nTry 'wget --help' for more options.");
      const { scheme, host, port, path = "/" } = readUrl(url), name = find(host, self), pages = name ? computers[name].pages : undefined;
      const lines = [`--  http://${host}${path}`];
      const end = (exitCode: number, ...more: string[]) => ({ stdout: "", stderr: quiet ? "" : `${[...lines, ...more].join("\n")}\n`, exitCode });
      if (scheme && !/^https?$/.test(scheme)) return fail(`${url}: Unsupported scheme '${scheme}'.`);
      if (!name) return end(4, `Resolving ${host}... failed: Name or service not known.`, `wget: unable to resolve host address '${host}'`);
      lines.push(`Connecting to ${host} (${computers[name].address})... `);
      if (!pages || (port && port !== "80") || !(await answers(name))) { lines[1] += "failed: Connection refused."; return end(4); }
      lines[1] += "connected.";
      const text = pages[path];
      if (text === undefined) return end(8, "ERROR 404: Not Found.");
      if (file === "-") return { ...end(0), stdout: text };
      // A file that is already there is never replaced, unless the player chose its name
      const first = file || path.slice(path.lastIndexOf("/") + 1) || "index.html";
      let target = first;
      for (let n = 1; !file && (await context.fs.exists(context.fs.resolvePath(context.cwd, target))); n++) target = `${first}.${n}`;
      const full = context.fs.resolvePath(context.cwd, target);
      try {
        if (!(await context.fs.exists(full.slice(0, full.lastIndexOf("/")) || "/"))) throw new Error("no such directory");
        await context.fs.writeFile(full, text);
      } catch { return end(3, `${target}: No such file or directory`); }
      return end(0, `'${target}' saved [${text.length}/${text.length}]`);
    });

    const ssh = command("ssh", async (args) => {
      const { target, command: remote } = readSsh(args);
      if (!target) return fail(help.ssh.trimEnd(), 255);
      const entered = await enter(target, self);
      if ("problem" in entered) return fail(entered.problem, 255);
      if (!remote) return fail("ssh: In this game, ssh without a command must be the last one on its line.", 255);
      const shell = shellOf(entered.name), back = shell.getCwd();
      shell.goTo(HOME);
      const { stdout, stderr, exitCode } = await shell.runWhole(remote);
      shell.goTo(back);
      return { stdout, stderr, exitCode };
    });

    const scp = command("scp", async (args, context) => {
      const words = args.filter((a) => !a.startsWith("-")), everything = args.some((a) => /^-\w*r/.test(a));
      if (words.length < 2) return fail("usage: scp [-r] source ... target");
      const place = async (word: string): Promise<{ fs: IFileSystem; path: string; word: string } | { problem: string }> => {
        const remote = word.match(/^([^/:]+):(.*)$/);
        if (!remote) return { fs: context.fs, path: context.fs.resolvePath(context.cwd, word), word };
        const entered = await enter(remote[1], self);
        if ("problem" in entered) return { problem: `${entered.problem}\nscp: Connection closed` };
        const { fs } = shellOf(entered.name);
        return { fs, path: fs.resolvePath(HOME, remote[2].replace(/^~(?=\/|$)/, HOME) || "."), word: remote[2] || "." };
      };
      const places = await Promise.all(words.map(place)), lines: string[] = [], problems: string[] = [];
      for (const p of places) if ("problem" in p) return fail(p.problem, 255);
      const known = places as Exclude<(typeof places)[number], { problem: string }>[], target = known.pop()!;
      const isFolder = async ({ fs, path }: { fs: IFileSystem; path: string }) => (await fs.exists(path)) && (await fs.stat(path)).isDirectory;
      const intoFolder = await isFolder(target);
      if (!intoFolder && known.length > 1) return fail(`scp: ${target.word}: Not a directory`);
      for (const source of known) {
        const path = intoFolder ? target.fs.resolvePath(target.path, source.path.slice(source.path.lastIndexOf("/") + 1)) : target.path;
        const parent = path.slice(0, path.lastIndexOf("/")) || "/";
        if (!(await source.fs.exists(source.path))) problems.push(`scp: ${source.word}: No such file or directory`);
        else if (!everything && (await isFolder(source))) problems.push(`scp: ${source.word}: not a regular file`);
        else if ((!intoFolder && /\/$/.test(target.word)) || !(await target.fs.exists(parent))) problems.push(`scp: dest open "${target.word}": No such file or directory`);
        else try { await copy(source.fs, source.path, target.fs, path, lines); } catch { problems.push(`scp: ${source.word}: Permission denied`); }
      }
      return { stdout: lines.map((l) => `${l}\n`).join(""), stderr: problems.map((p) => `${p}\n`).join(""), exitCode: problems.length ? 1 : 0 };
    });

    return {
      commands: [hostname, ip, ping, curl, wget, ssh, scp],
      people: [...(computers[self].people ?? []).map((name) => `${name.padEnd(8)} tty1         ${today()} 08:30\n`), `player   ${self === network.name ? `tty1         ${today()} 09:00` : `pts/0        ${today()} 09:00 (${network.address})`}\n`].join(""),
      async live(words) {
        if (words[0] !== "ping" || words[1] === "--help") return null;
        const asked = await readPing(words.slice(1), self);
        if ("problem" in asked) return null; // the normal command says what is wrong
        const line = (i: number) => `${i ? "" : pingHead(asked)}${pingLine(asked, i, self)}`;
        return {
          says: line, every: 0.6, lasts: asked.count === null ? undefined : asked.count * 0.6,
          last: asked.count === null ? undefined : pingEnd(asked, asked.count), stopped: (lines) => `${pingEnd(asked, lines)}\n`, exitCode: asked.answers ? 0 : 1,
        };
      },
    };
  }

  const home = shellOf(network.name);
  return {
    async run(typed) {
      const found = here().recall(typed), command = "line" in found ? found.line : typed;
      const parts = splitLine(command), last = parts?.at(-1), words = last?.text.split(/\s+/) ?? [];
      const leaves = visits.length > 0 && /^(exit|logout)(\s+\d+)?$/.test(last?.text ?? "");
      const goes = words[0] === "ssh" && words[1] !== "--help" && !/[|<>$"'*?\\]/.test(last!.text) && readSsh(words.slice(1)).target !== undefined && !readSsh(words.slice(1)).command;
      const shell = here(), result: ShellResult = { command: typed, stdout: "", stderr: "", exitCode: 0, cwd: shell.getCwd() };
      if (last?.end || !(leaves || goes)) Object.assign(result, await shell.run(command), { command: typed });
      else {
        // The commands before it, then the way to another computer
        const before = parts!.slice(0, -1), joined = before.map((p, i) => `${p.text}${i < before.length - 1 ? ` ${p.end} ` : p.end === "&" ? " &" : ""}`).join("");
        if (joined) Object.assign(result, await shell.run(joined), { command: typed });
        else shell.remember(command);
        const ending = before.at(-1)?.end;
        if (result.exitCode !== 130 && !(ending === "&&" && result.exitCode) && !(ending === "||" && !result.exitCode)) {
          const add = (stdout: string, stderr: string, exitCode: number) => Object.assign(result, { stdout: result.stdout + stdout, stderr: result.stderr + stderr, exitCode });
          if (leaves) {
            const { name, back } = visits.pop()!;
            shell.stopAll();
            shell.goTo(back);
            add(`logout\nConnection to ${name} closed.\n`, "", 0);
          } else {
            const entered = await enter(readSsh(words.slice(1)).target, visits.at(-1)?.name ?? network.name);
            if ("problem" in entered) add("", `${entered.problem}\n`, 255);
            else {
              const next = shellOf(entered.name);
              visits.push({ name: entered.name, back: next.getCwd() });
              next.goTo(HOME);
              add(computers[entered.name].greeting ? `${computers[entered.name].greeting}\n` : "", "", 0);
            }
          }
        }
      }
      return { ...result, ...(command !== typed && { recalled: command }), cwd: here().getCwd(), host: visits.at(-1)?.name };
    },
    press: (key) => here().press(key),
    save: (text) => here().save(text),
    listen(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    takeNotices: () => here().takeNotices(),
    findProcess: home.findProcess,
    stopAll: () => { for (const shell of shells.values()) shell.stopAll(); },
    getCwd: () => here().getCwd(),
    exists: home.exists,
    isDirectory: home.isDirectory,
    readFile: home.readFile,
    lockOf: home.lockOf,
    archiveNames: home.archiveNames,
    complete: (line) => here().complete(line),
    on: (name) => shellOf(name),
  };
}
