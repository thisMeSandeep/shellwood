// Pretend programs that keep running, with job control. The shell library runs every command to its end, so it has none of this.
import { type InMemoryFs, defineCommand } from "just-bash/browser";
import { lastPipe } from "./lines.ts";
import type { Guard } from "./permissions.ts";

/** A program that is already running when a stage starts. */
export interface Program {
  pid: number;
  user: string;
  name: string;
  cpu: number; // percent
  memory: number; // percent
  stubborn?: boolean; // ignores a polite "kill"
}

/** What a script does when it runs. The script file itself is only for reading. */
export interface Machine {
  says?: string[] | ((line: number) => string); // one line at a time, again and again
  once?: boolean; // says each line only once
  every?: number; // seconds between two lines, 1 if missing
  lasts?: number; // seconds until it ends; it never ends if missing
  last?: string; // the line it says at its end
  stopped?: (lines: number) => string; // what it prints after Ctrl+C
  exitCode?: number;
  cpu?: number;
  memory?: number;
  stubborn?: boolean;
}

export interface Programs {
  running?: Program[];
  machines?: Record<string, Machine>; // absolute path of a script -> what it does
}

export type Key = "Ctrl+C" | "Ctrl+Z" | "Ctrl+X" | "q";
/** Programs that fill the terminal. less shows a text, and nano changes one. */
export type FullScreen = "top" | "less" | "nano";

/** Things that happen while no command has finished. */
export type ShellEvent =
  | { type: "output"; text: string } // from the program in front
  | { type: "background"; text: string } // from a program in the background
  | { type: "screen"; text: string } // the whole picture of top, drawn again
  | { type: "open"; program: "less" | "nano"; name: string; text: string } // comes just before "front"
  | { type: "front"; program: "job" | FullScreen | null };

export interface Part { text: string; end: "" | ";" | "&" | "&&" | "||" }

interface Process extends Program {
  command: string; // the whole command, as in ps aux
  terminal: boolean;
  paused: boolean;
  started: string;
  seconds: number; // processor time
}

interface Job { number: number; process: Process; text: string; background: boolean; timer: ReturnType<typeof setInterval>; speak?: () => void; stopped?: () => string; exitCode?: number }
interface Front { stdout: string; exitCode: number; key?: Key; program: string; saved?: boolean }
interface Start { machine: Machine; name: string; command: string; text: string; user: string; write: ((text: string) => void) | null }

const SHELL_PID = 640;
const SIGNALS: Record<string, string> = { "1": "HUP", "2": "INT", "9": "KILL", "15": "TERM", "18": "CONT", "19": "STOP" };
const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });
const two = (n: number) => String(Math.floor(n)).padStart(2, "0");
/** Such as 2026-01-31. */
export const today = (date = new Date()) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
const clock = (date = new Date()) => `${two(date.getHours())}:${two(date.getMinutes())}`;

/** Splits a line at ; & && and ||. Returns null for anything that only the library should read, such as loops. */
export function splitLine(line: string): Part[] | null {
  const parts: Part[] = [];
  let text = "", quote = "";
  const push = (end: Part["end"]) => { parts.push({ text: text.trim(), end }); text = ""; };
  for (let i = 0; i < line.length; i++) {
    const ch = line[i], pair = line.slice(i, i + 2);
    if (quote) {
      text += ch;
      if (ch === "\\" && quote === '"') text += line[++i] ?? "";
      else if (ch === quote) quote = "";
    } else if (ch === "\\") text += ch + (line[++i] ?? "");
    else if (ch === '"' || ch === "'") { quote = ch; text += ch; }
    else if (/[(){}`]/.test(ch)) return null;
    else if (ch === "#" && /(^|\s)$/.test(text)) break;
    else if (pair === "&&" || pair === "||") { push(pair); i++; }
    else if (ch === ";" || (ch === "&" && line[i + 1] !== ">" && !/[<>]$/.test(text))) push(ch);
    else text += ch;
  }
  if (text.trim()) push("");
  const words = /^(if|for|while|until|case|function|then|do|done|fi|esac|time|!)(\s|$)/;
  return quote || parts.length === 0 || parts.some((p) => !p.text || words.test(p.text)) ? null : parts;
}

export function createProcesses(guard: Guard, raw: InMemoryFs, programs: Programs = {}, live?: (words: string[]) => Promise<Machine | null>) {
  const shell: Process = { pid: SHELL_PID, user: "player", name: "bash", command: "bash", cpu: 0, memory: 0.1, terminal: true, paused: false, started: "09:00", seconds: 0 };
  const table: Process[] = [
    { ...shell, pid: 1, user: "root", name: "init", command: "/sbin/init", terminal: false, seconds: 4 },
    ...(programs.running ?? []).map((p) => ({ ...p, command: p.name, terminal: false, paused: false, started: "09:00", seconds: Math.round(p.cpu * 62) })),
    shell,
  ];
  let jobs: Job[] = []; // the newest is last
  let lastPid = SHELL_PID, lastBackground = "";
  let front: { job: Job | null; screen?: FullScreen; file?: { path: string; name: string; user: string; saved: boolean }; output: string; resolve: (result: Front) => void; timer?: ReturnType<typeof setInterval> } | null = null;
  let notices = "";
  const listeners = new Set<(event: ShellEvent) => void>();
  const tell = (event: ShellEvent) => { for (const listener of listeners) listener(event); };

  // ---- Jobs
  const line = (job: Job, status: string) => {
    const mark = job === jobs.at(-1) ? "+" : job === jobs.at(-2) ? "-" : " ";
    return `[${job.number}]${mark}  ${status.padEnd(24)}${job.text}${status === "Running" ? " &" : ""}\n`;
  };
  const release = (result: Omit<Front, "stdout" | "program">, extra = "") => {
    const old = front!;
    front = null;
    clearInterval(old.timer);
    tell({ type: "front", program: null });
    old.resolve({ ...result, stdout: old.output + extra, program: old.job?.process.name ?? old.screen!, saved: old.file?.saved });
  };
  const end = (process: Process, status: "Done" | "Terminated" | "Killed" | "Interrupt") => {
    const job = jobs.find((j) => j.process === process);
    table.splice(table.indexOf(process), 1);
    if (!job) return;
    clearInterval(job.timer);
    const text = line(job, status);
    jobs = jobs.filter((j) => j !== job);
    if (front?.job === job) release(status === "Interrupt" ? { exitCode: 130, key: "Ctrl+C" } : { exitCode: job.exitCode ?? 0 }, status === "Interrupt" ? `^C\n${job.stopped?.() ?? ""}` : "");
    else notices += text;
  };
  const pause = (job: Job) => {
    job.process.paused = true;
    job.background = true;
    jobs = [...jobs.filter((j) => j !== job), job];
  };

  function start({ machine, name, command, text, user, write }: Start, background: boolean): Job {
    const { says = [], once, every = 1, lasts, last } = machine;
    const process: Process = {
      pid: (lastPid += 7), user, name, command, cpu: machine.cpu ?? 0, memory: machine.memory ?? 0.1, stubborn: machine.stubborn,
      terminal: true, paused: false, started: clock(), seconds: 0,
    };
    const say = (words: string) => {
      if (write) write(`${words}\n`);
      else if (front?.job === job) { front.output = `${front.output}${words}\n`.split("\n").slice(-300).join("\n"); tell({ type: "output", text: `${words}\n` }); }
      else tell({ type: "background", text: `${words}\n` });
    };
    let spoken = 0, passed = 0;
    const speak = () => {
      if (typeof says === "function") say(says(spoken++));
      else if (says.length && !(once && spoken >= says.length)) say(says[spoken++ % says.length]);
    };
    const timer = setInterval(() => {
      if (process.paused) return;
      passed += every;
      process.seconds += (process.cpu / 100) * every;
      if (lasts === undefined || passed < lasts - 1e-6) return speak();
      if (last) say(last);
      end(process, "Done");
    }, every * 1000);
    const job: Job = { number: Math.max(0, ...jobs.map((j) => j.number)) + 1, process, text, background, timer, stopped: machine.stopped && (() => machine.stopped!(spoken)), exitCode: machine.exitCode };
    table.push(process);
    jobs.push(job);
    if (background) lastBackground = String(process.pid);
    if (!background) job.speak = speak;
    return job;
  }

  /** Puts a job in front and waits until it ends, or until the player stops or pauses it. */
  const bringToFront = (job: Job, output = ""): Promise<Front> => new Promise((resolve) => {
    job.background = false;
    job.process.paused = false;
    front = { job, output, resolve };
    tell({ type: "front", program: "job" });
    if (output) tell({ type: "output", text: output });
    job.speak?.(); // a new program says its first line at once
    job.speak = undefined;
  });

  const findJob = (name?: string): Job | undefined => {
    if (!name || /^%?[%+]?$/.test(name)) return jobs.at(-1);
    if (name === "%-") return jobs.at(-2);
    return jobs.find((j) => String(j.number) === name.replace("%", ""));
  };

  // ---- Tables
  const listed = (own: Process) => [...table, own].sort((a, b) => a.pid - b.pid);
  const tty = (p: Process) => (p.terminal ? "pts/0" : "?").padEnd(8);
  const status = (p: Process) => (p.paused ? "T" : p.cpu > 50 || p.name === "ps" || p.name === "top" ? "R" : "S");
  const long = (seconds: number) => `${two(seconds / 3600)}:${two((seconds / 60) % 60)}:${two(seconds % 60)}`;
  const kilobytes = (p: Process) => Math.round(p.memory * 10_000);
  const self = (name: string, command: string): Process => ({ ...shell, pid: lastPid + 7, name, command, user: guard.getUser() });

  const ps = (args: string[]) => {
    const words = args.filter((a) => !a.startsWith("--sort"));
    const sort = args.find((a) => a.startsWith("--sort"))?.match(/^--sort=(-?)%?(cpu|mem|pid)$/);
    const flags = words.join("").replaceAll("-", "");
    if ((args.some((a) => a.startsWith("--sort")) && !sort) || !/^[aAuxef]*$/.test(flags)) return fail(`error: unsupported option\n\n${help.ps.trimEnd()}`);
    let rows = listed(self("ps", ["ps", ...args].join(" ")));
    if (sort) rows.sort((a, b) => (sort[1] ? -1 : 1) * (sort[2] === "cpu" ? a.cpu - b.cpu : sort[2] === "mem" ? a.memory - b.memory : a.pid - b.pid));
    const everyone = /[xAe]/.test(flags);
    if (!everyone) rows = rows.filter((p) => p.terminal);
    if (flags.includes("u")) return ok(["USER         PID %CPU %MEM     VSZ    RSS TTY      STAT START   TIME COMMAND", ...rows.map((p) => [
      p.user.padEnd(8), String(p.pid).padStart(7), p.cpu.toFixed(1).padStart(4), p.memory.toFixed(1).padStart(4), String(kilobytes(p) * 3 + 2048).padStart(7), String(kilobytes(p)).padStart(6),
      tty(p), status(p).padEnd(4), p.started, `${Math.floor(p.seconds / 60)}:${two(p.seconds % 60)}`.padStart(6), p.command].join(" "))].join("\n") + "\n");
    if (flags.includes("f")) return ok(["UID          PID    PPID  C STIME TTY          TIME CMD", ...rows.map((p) =>
      `${p.user.padEnd(8)} ${String(p.pid).padStart(7)} ${String(p.pid === 1 ? 0 : p.terminal && p !== shell ? SHELL_PID : 1).padStart(7)} ${String(Math.round(p.cpu)).padStart(2)} ${p.started} ${tty(p)} ${long(p.seconds)} ${p.command}`)].join("\n") + "\n");
    return ok(["    PID TTY          TIME CMD", ...rows.map((p) => `${String(p.pid).padStart(7)} ${tty(p)} ${long(p.seconds)} ${p.name}`)].join("\n") + "\n");
  };

  /** In MiB. Linux keeps files in most of the unused memory, and gives it back when a program needs it. */
  const memory = () => {
    const total = 1000, used = Math.round(table.reduce((sum, p) => sum + p.memory * 10, 0)), free = Math.round((total - used) * 0.1), cache = total - used - free;
    return { total, used, free, cache, available: free + Math.round(cache * 0.85) };
  };

  const top = (beat = 0): string => {
    const now = new Date(), rows = listed(self("top", "top"));
    // The numbers move a little, as they do on a real computer
    const cpu = new Map(rows.map((p) => [p, p.paused ? 0 : Math.min(99.9, p.cpu * (1 + Math.sin(beat * 2.1 + p.pid) * 0.03))]));
    const used = Math.min(99, [...cpu.values()].reduce((sum, n) => sum + n, 0)), { total, used: full, free, cache } = memory();
    const count = (letter: string) => String(rows.filter((p) => status(p) === letter).length).padStart(3);
    return [
      `top - ${clock(now)}:${two(now.getSeconds())} up 3 days,  1 user,  load average: ${(used / 100 + 0.04).toFixed(2)}`,
      `Tasks: ${String(rows.length).padStart(3)} total, ${count("R")} running, ${count("S")} sleeping, ${count("T")} stopped`,
      `%Cpu(s): ${used.toFixed(1).padStart(4)} us, ${(100 - used).toFixed(1).padStart(4)} id`,
      `MiB Mem : ${total}.0 total, ${free}.0 free, ${full}.0 used, ${cache}.0 cache`,
      "",
      "    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND",
      ...rows.sort((a, b) => cpu.get(b)! - cpu.get(a)! || a.pid - b.pid).map((p) => [
        String(p.pid).padStart(7), p.user.padEnd(8), " 20   0", String(kilobytes(p) * 3 + 2048).padStart(7), String(kilobytes(p)).padStart(6), String(Math.round(kilobytes(p) / 3)).padStart(6),
        status(p), cpu.get(p)!.toFixed(1).padStart(5), p.memory.toFixed(1).padStart(5), `${Math.floor(p.seconds / 60)}:${two(p.seconds % 60)}.00`.padStart(9), p.name].join(" ")),
    ].join("\n") + "\n";
  };

  /** top fills the terminal until the player presses q. */
  const watch = (): Promise<Front> => new Promise((resolve) => {
    let beat = 0;
    const draw = () => { front!.output = top(beat++); tell({ type: "screen", text: front!.output }); };
    front = { job: null, screen: "top", output: "", resolve, timer: setInterval(draw, 2000) };
    tell({ type: "front", program: "top" });
    draw();
  });

  /** less and nano keep the terminal until the player leaves them. */
  const show = (program: "less" | "nano", name: string, text: string, file?: { path: string; user: string }): Promise<Front> => new Promise((resolve) => {
    front = { job: null, screen: program, file: file && { ...file, name, saved: false }, output: "", resolve };
    tell({ type: "open", program, name, text });
    tell({ type: "front", program });
  });

  /** Opens "less FILE" or "COMMAND | less". Returns null if it is in the middle of something else. */
  async function openPager(text: string, cwd: string, library: (text: string) => Promise<Result>): Promise<Result | null> {
    const pipe = lastPipe(text), words = (pipe?.[1] ?? text).match(/^(sudo\s+)?(?:less|more)(?:\s+(.*))?$/);
    if (!words || /[<>]|--help/.test(text)) return null;
    const [, sudo = "", rest = ""] = words;
    const file = rest.split(/\s+/).filter((w) => w && !/^[-+]/.test(w)).join(" ");
    if (!pipe && !file) return fail("Missing filename (\"less --help\" for help)");
    if (!pipe && (await raw.exists(raw.resolvePath(cwd, file))) && (await raw.stat(raw.resolvePath(cwd, file))).isDirectory) return fail(`${file} is a directory`);
    const read = await library(pipe && !file ? pipe[0] : `${sudo}cat ${file}`);
    if (read.exitCode === 130) return read;
    if (!read.stdout && read.stderr) return { ...read, stderr: pipe && !file ? read.stderr : read.stderr.replace(/^cat: /gm, "") };
    return { ...(await show("less", file, read.stdout)), stderr: "" };
  }

  async function openEditor(text: string, cwd: string): Promise<Result | null> {
    const words = text.match(/^(sudo\s+)?nano(?:\s+(.*))?$/);
    if (!words || /[|<>]|--help/.test(text)) return null;
    const [, sudo, rest = ""] = words;
    const name = rest.split(/\s+/).filter((w) => w && !w.startsWith("-"))[0]?.replace(/^(["'])(.*)\1$/, "$2");
    if (!name) return fail("In this game, nano needs the name of a file, as in: nano notes.txt");
    const path = raw.resolvePath(cwd, name.replace(/^~(?=\/)/, "/home/player")), user = sudo ? "root" : "player";
    if (!(await raw.exists(path))) return { ...(await show("nano", name, "", { path, user })), stderr: "" };
    if ((await raw.stat(path)).isDirectory) return fail(`"${name}" is a directory`);
    try {
      return { ...(await show("nano", name, await guard.as(user, () => guard.fs.readFile(path)), { path, user })), stderr: "" };
    } catch { return fail(`Error reading ${name}: Permission denied`); }
  }

  /** Writes the text of nano into its file. */
  const save = async (text: string): Promise<string> => {
    const file = front?.file;
    if (!file) return "";
    const folder = file.path.slice(0, file.path.lastIndexOf("/")) || "/", whole = text && !text.endsWith("\n") ? `${text}\n` : text;
    if (!(await raw.exists(folder))) return `Error writing ${file.name}: No such file or directory`;
    try {
      await guard.as(file.user, () => guard.fs.writeFile(file.path, whole));
    } catch { return `Error writing ${file.name}: Permission denied`; }
    file.saved = true;
    const lines = whole.split("\n").length - 1;
    return `Wrote ${lines} line${lines === 1 ? "" : "s"}`;
  };

  // ---- Signals
  const send = (process: Process, signal: string) => {
    if (process.pid === 1 || process === shell || signal === "0") return; // these two always keep running
    const job = jobs.find((j) => j.process === process);
    if (signal === "KILL") end(process, "Killed");
    else if (signal === "CONT") process.paused = false;
    else if (signal === "STOP") { if (job) { pause(job); notices += line(job, "Stopped"); } else process.paused = true; }
    else if (!process.stubborn) end(process, "Terminated");
  };
  const mayStop = (process: Process) => guard.getUser() === "root" || guard.getUser() === process.user;
  const signalFrom = (word: string): string | null => {
    const name = word.replace(/^-/, "").toUpperCase().replace(/^SIG/, "");
    return SIGNALS[name] ?? (name === "0" || Object.values(SIGNALS).includes(name) ? name : null);
  };

  const kill = (args: string[]) => {
    if (args[0] === "-l") return ok(`${Object.entries(SIGNALS).map(([n, name]) => `${n.padStart(2)}) SIG${name}`).join("  ")}\n`);
    let signal: string | null = "TERM", targets = args;
    if (args[0] === "-s") { signal = signalFrom(args[1] ?? ""); targets = args.slice(2); }
    else if (args[0]?.startsWith("-")) { signal = signalFrom(args[0]); targets = args.slice(1); }
    if (!signal) return fail(`bash: kill: ${args[0].slice(1)}: invalid signal specification`);
    if (targets.length === 0) return fail("kill: usage: kill [-9] pid or %job ...", 2);
    const problems: string[] = [];
    for (const target of targets) {
      const job = target.startsWith("%") ? findJob(target) : undefined;
      const process = job?.process ?? table.find((p) => String(p.pid) === target);
      if (target.startsWith("%") && !job) problems.push(`bash: kill: ${target}: no such job`);
      else if (!/^%|^\d+$/.test(target)) problems.push(`bash: kill: ${target}: arguments must be process or job IDs`);
      else if (!process) problems.push(`bash: kill: (${target}) - No such process`);
      else if (!mayStop(process)) problems.push(`bash: kill: (${target}) - Operation not permitted`);
      else send(process, signal);
    }
    return problems.length ? fail(problems.join("\n")) : ok();
  };

  /** pgrep, pkill and killall look for names. */
  const byName = (command: "pgrep" | "pkill" | "killall") => (args: string[]) => {
    const flags = args.filter((a) => a.startsWith("-")), names = args.filter((a) => !a.startsWith("-"));
    if (names.length === 0) return fail(`${command}: no ${command === "killall" ? "process name" : "matching criteria"} specified\nTry '${command} --help' for more information.`, 2);
    let signal = "TERM";
    for (const flag of flags) {
      const found = signalFrom(flag);
      if (found) signal = found;
      else if (!/^-[lfax]+$/.test(flag)) return fail(`${command}: invalid option: '${flag}'`, 2);
    }
    const whole = flags.some((f) => f.includes("f") && !signalFrom(f));
    let test: (p: Process) => boolean;
    try {
      const patterns = names.map((n) => new RegExp(command === "killall" || flags.includes("-x") ? `^(${n})$` : n));
      test = (p) => patterns.some((r) => r.test(whole ? p.command : p.name));
    } catch { return fail(`${command}: invalid pattern`, 2); }
    const found = listed(shell).filter((p, i, all) => all.indexOf(p) === i && test(p));
    if (found.length === 0) return command === "killall" ? fail(`${names[0]}: no process found`) : { stdout: "", stderr: "", exitCode: 1 };
    if (command === "pgrep") return ok(found.map((p) => `${p.pid}${flags.some((f) => /[la]/.test(f)) ? ` ${flags.includes("-a") ? p.command : p.name}` : ""}\n`).join(""));
    const refused = found.filter((p) => !mayStop(p));
    for (const p of found) if (!refused.includes(p)) send(p, signal);
    return refused.length ? fail(refused.map((p) => (command === "pkill" ? `pkill: killing pid ${p.pid} failed: Operation not permitted` : `${p.name}(${p.pid}): Operation not permitted`)).join("\n")) : ok();
  };

  const listJobs = (args: string[]) => ok([...jobs].sort((a, b) => a.number - b.number).map((j) => {
    const text = line(j, j.process.paused ? "Stopped" : "Running");
    return args.includes("-p") ? `${j.process.pid}\n` : args.includes("-l") ? text.replace(/^(\[\d+\].) /, `$1 ${j.process.pid}`) : text;
  }).join(""));

  const help: Record<string, string> = {
    ps: "ps - print the running processes\nUsage: ps [OPTIONS]\nWithout options, ps prints only the processes of this terminal.\nOptions:\n  aux           all processes of all users, with details\n  -ef           all processes, in another form\n  --sort=-%cpu  the busiest process first\n  --sort=-%mem  the most memory first\n",
    top: "top - watch the running processes\nUsage: top\nThe busiest process comes first. Press q to leave.\nOptions:\n  -b            print the list once and end, for use in a pipe\n",
    jobs: "jobs - print the jobs of this terminal\nUsage: jobs [-l] [-p]\nOptions:\n  -l            also print the PID\n  -p            print only the PID\n",
    fg: "fg - bring a job to the front\nUsage: fg [%NUMBER]\nWithout a number, fg takes the job with the +.\n",
    bg: "bg - let a paused job continue in the background\nUsage: bg [%NUMBER]\nWithout a number, bg takes the job with the +.\n",
    kill: "kill - send a signal to a process\nUsage: kill [-SIGNAL] PID or %JOB ...\nWithout a signal, kill asks the process to end (15, TERM).\nOptions:\n  -9            force the process to end now (KILL)\n  -l            print the signals\n",
    pgrep: "pgrep - find processes by name and print their PIDs\nUsage: pgrep [-l] NAME\nOptions:\n  -l            also print the name\n",
    pkill: "pkill - send a signal to all processes with a name\nUsage: pkill [-SIGNAL] NAME\nPart of the name is enough, so be careful.\nOptions:\n  -9            force the processes to end now\n",
    killall: "killall - send a signal to all processes with exactly this name\nUsage: killall [-SIGNAL] NAME\nOptions:\n  -9            force the processes to end now\n",
  };
  const command = (name: string, run: (args: string[]) => { stdout: string; stderr: string; exitCode: number }) =>
    defineCommand(name, async (args) => (args[0] === "--help" ? ok(help[name]) : run(args)));

  /** Reads a simple command that starts one of the stage's scripts, or sleep. Everything else is for the library. */
  async function readStart(text: string, cwd: string): Promise<Start | { problem: string } | null> {
    const [, body, arrow, file] = text.replace(/\s*2>&1\s*$/, "").match(/^(.*?)(?:\s*(?<![\d&])(>>?)\s*([\w./~-]+))?$/)!;
    if (/[|<>$"'*?\\]/.test(body)) return null;
    let words = body.trim().split(/\s+/);
    const user = words[0] === "sudo" ? "root" : "player";
    if (user === "root") words = words.slice(1);
    const seconds = words.length === 2 && words[0] === "sleep" ? words[1].match(/^(\d*\.?\d+)([smh]?)$/) : null;
    let machine: Machine, name: string, command = words.join(" ");
    const own = await live?.(words);
    if (own) [machine, name] = [own, words[0]];
    else if (seconds || (words.length === 2 && command === "sleep infinity")) {
      const lasts = seconds ? Number(seconds[1]) * ({ m: 60, h: 3600 }[seconds[2]] ?? 1) : undefined;
      name = "sleep";
      machine = { lasts, every: lasts ? Math.min(1, Math.max(0.01, lasts)) : 1 };
    } else {
      const reads = /^(bash|sh)$/.test(words[0]) && words.length > 1;
      const path = words[reads ? 1 : 0] ?? "";
      if (!reads && !path.includes("/")) return null;
      const full = raw.resolvePath(cwd, path.replace(/^~(?=\/)/, "/home/player"));
      if (!programs.machines?.[full] || !(await raw.exists(full))) return null;
      if (!reads && !(await guard.as(user, () => guard.canEnter(full)))) return null; // the library says why
      machine = programs.machines[full];
      name = full.slice(full.lastIndexOf("/") + 1);
      command = `/bin/bash ${reads ? words.slice(1).join(" ") : command}`;
    }
    let write: Start["write"] = null;
    if (file) {
      const target = raw.resolvePath(cwd, file.replace(/^~(?=\/)/, "/home/player"));
      try {
        if (target !== "/dev/null") await (arrow === ">" ? guard.fs.writeFile(target, "") : guard.fs.appendFile(target, ""));
      } catch (error) {
        return { problem: `bash: ${file}: ${/EACCES/.test(String(error)) ? "Permission denied" : "No such file or directory"}\n` };
      }
      write = (words) => { if (target !== "/dev/null") void raw.appendFile(target, words); };
    }
    return { machine, name, command, text, user, write };
  }

  type Result = { stdout: string; stderr: string; exitCode: number; key?: Key; program?: string; saved?: boolean };

  /** Runs one part of a line, if it needs job control. Returns null if the library should run it. */
  async function run({ text, end: ending }: Part, cwd: string, library: (text: string) => Promise<Result>): Promise<Result | null> {
    const background = ending === "&";
    const move = text.match(/^(fg|bg)(?:\s+(\S+))?$/) ?? (/^%\S*$/.test(text) ? [text, "fg", text] : null);
    if (move && move[2] !== "--help") {
      const [, name, which] = move, job = findJob(which);
      if (!job) return fail(`bash: ${name}: ${which ?? "current"}: no such job`);
      if (name === "fg") return { ...(await bringToFront(job, `${job.text}\n`)), stderr: "" };
      if (!job.process.paused) return { ...fail(`bash: bg: job ${job.number} already in background`), exitCode: 0 };
      job.process.paused = false;
      return ok(`${line(job, "").slice(0, 4)} ${job.text} &\n`);
    }
    if (text === "top") return { ...(await watch()), stderr: "" };
    const screen = background ? null : (await openEditor(text, cwd)) ?? (await openPager(text, cwd, library));
    if (screen) return screen;
    const program = await readStart(text, cwd);
    if (program && "problem" in program) return { stdout: "", stderr: program.problem, exitCode: 1 };
    if (program) {
      const job = start(program, background);
      return background ? ok(`[${job.number}] ${job.process.pid}\n`) : { ...(await bringToFront(job)), stderr: "" };
    }
    if (!background) return null;
    // Other commands end at once, so they are already done when the prompt returns
    const number = Math.max(0, ...jobs.map((j) => j.number)) + 1, result = await library(text);
    lastBackground = String((lastPid += 7));
    notices += `[${number}]+  ${(result.exitCode ? `Exit ${result.exitCode}` : "Done").padEnd(24)}${text}\n`;
    return { ...result, stdout: `[${number}] ${lastBackground}\n${result.stdout}`, exitCode: 0 };
  }

  return {
    commands: [
      command("ps", ps), command("jobs", listJobs), command("kill", kill),
      command("pgrep", byName("pgrep")), command("pkill", byName("pkill")), command("killall", byName("killall")),
      command("top", (args) => (args.some((a) => /^-\w*b/.test(a)) ? ok(top()) : fail("top: failed tty get"))),
      command("fg", () => fail("bash: fg: no job control")), command("bg", () => fail("bash: bg: no job control")),
    ],
    run,
    save,
    memory,
    /** $! is the PID of the newest background job, and $$ is the shell itself. */
    fillIn: (text: string) => text.replace(/'[^']*'|\$[!$]/g, (found) => (found === "$!" ? lastBackground : found === "$$" ? String(SHELL_PID) : found)),
    /** Returns false if no program is in front. */
    press(key: Key): boolean {
      if (!front) return false;
      const { job, screen } = front;
      if (!job) { if (screen === "top" ? /q|C/.test(key) : key === (screen === "nano" ? "Ctrl+X" : "q")) release({ exitCode: 0, key }); }
      else if (key === "Ctrl+C") end(job.process, "Interrupt");
      else if (key === "Ctrl+Z") { pause(job); release({ exitCode: 148, key }, `^Z\n${line(job, "Stopped")}`); }
      return true;
    },
    listen(listener: (event: ShellEvent) => void): () => void {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    show: (text: string) => { if (text) tell({ type: "output", text }); },
    /** News about jobs, which a shell prints before its next prompt. */
    takeNotices: () => { const text = notices; notices = ""; return text; },
    find(name: string): { paused: boolean; background: boolean } | null {
      const process = table.find((p) => p.name === name);
      return process ? { paused: process.paused, background: jobs.some((j) => j.process === process && j.background) } : null;
    },
    /** Ends everything when the player leaves. A command that still waits gets no answer, because nobody listens any more. */
    stopAll() {
      clearInterval(front?.timer);
      front = null;
      for (const job of jobs) { clearInterval(job.timer); table.splice(table.indexOf(job.process), 1); }
      jobs = [];
    },
  };
}
