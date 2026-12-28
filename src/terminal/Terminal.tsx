import { flushSync } from "react-dom";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type GameShell, HOME, type ShellResult } from "../shell/gameShell.ts";
import type { FullScreen, Key } from "../shell/processes.ts";
import { Editor, Pager } from "./FullScreen.tsx";

interface Props {
  shell: GameShell;
  plainPrompt?: boolean;
  network?: boolean; // the stage has other computers, so the phone needs @ and :
  finished: boolean; // the step is complete, so the next button gets the focus
  onResult: (result: ShellResult) => void;
}

/** Without a prompt, it is something that a background program said. */
interface Entry { prompt?: string; command: string; recalled?: string; ran?: string; stdout: string; stderr: string; failed?: boolean; notice?: string }

/** Very long output would make the page slow, so the terminal keeps only its last lines. */
const lastLines = (text: string) => text.slice(-200_000).split("\n").slice(-1500).join("\n");

/** On another computer, the prompt shows its name. */
export function promptFor(cwd: string, plain?: boolean, host?: string): string {
  if (plain) return "$";
  const short = cwd === HOME || cwd.startsWith(`${HOME}/`) ? `~${cwd.slice(HOME.length)}` : cwd;
  return `player${host ? `@${host}` : ""}:${short}$`;
}

/** Writes the columns of a table with the smallest gaps. `left` is the only column after the first that begins at the left. */
function align(table: string, left: number, without?: number): string {
  const rows = table.trimEnd().split("\n").map((l) => l.trim().split(/\s+/).filter((_, i) => i !== without));
  const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => (r[i] ?? "").length)));
  return `${rows.map((r) => r.map((cell, i) => (i === 0 || (left && i === left) ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join(" ").trimEnd()).join("\n")}${table.endsWith("\n") ? "\n" : ""}`;
}

/** Makes wide output fit on a narrow screen. Help pages show each explanation below its option, so the columns do not break. */
function fitTable(command: string, text: string): string {
  const narrow = matchMedia("(max-width: 760px)").matches;
  // The tables of ps and top lose the columns that no stage explains
  if (narrow && /(^|[\s;|&])(ps|top)(\s|$)/.test(command)) {
    return text.replace(/^(\S+ +\d+ +[\d.]+ +[\d.]+) +\d+ +\d+ \S+ +(\S+ +)\d\d:\d\d /gm, "$1 $2").replace(/ +VSZ +RSS TTY +STAT START/, " STAT")
      .replace(/^( +\d+ \S+ +)20   0 +\d+ +\d+ +\d+ (?=[RST] )/gm, "$1").replace("PR  NI    VIRT    RES    SHR ", "");
  }
  // df and free keep all their numbers, with smaller gaps. Only "shared" is left out, because no stage explains it.
  if (narrow && /(^|[\s;|&])(df|free)(\s|$)/.test(command)) {
    return text.replace(/^(Filesystem .*\n)(\S+( +\d\S*){4} .*\n?)+/gm, (table) => align(table.replace("Available", "Avail").replace("Mounted on", "Mounted_on"), 5).replace("Mounted_on", "Mounted on"))
      .replace(/^ +total .*\n(\w+: .*\n?)+/gm, (table) => align(table.replace(/^ +total/, "- total"), 0, 4).replace(/^-/, " "));
  }
  // The lines of ping and ip lose what no stage explains
  if (narrow && /(^|[\s;|&])(ping|ip)(\s|$)/.test(command)) {
    return text.replace(/^(64 bytes from \S+) \([\d.]+\)(: icmp_seq=\d+) ttl=64/gm, "$1$2").replace(/(% packet loss), time \d+ms/g, "$1").replace(/> mtu \d+ state/g, "> state");
  }
  if (narrow && /(^|[\s;|&])tar\s/.test(command)) return text.replace(/^([-dl][rwx-]{9}) \S+\/\S+ /gm, "$1 "); // without the owner
  // ls -l loses the gap that all its lines have before the size
  if (isWideTable(command) && narrow) {
    const gap = /^([-dl][rwx-]{9} .*?)( +)([\d.]+[KMG]? \w{3} [ \d]\d )/gm;
    const extra = Math.min(...[...text.matchAll(gap)].map((m) => m[2].length - 1));
    return text.replace(gap, (_, start: string, spaces: string, end: string) => start + spaces.slice(extra) + end);
  }
  if (!/(^|[\s;|])man\s|--help/.test(command) || !narrow) return text;
  return text.replace(/^ *(-.*?\S) {2,}(\S.*)$/gm, "  $1\n      $2");
}

/** Some commands print wide lines. On a narrow screen they become smaller and stay whole. */
export const isWideTable = (command: string): boolean => /\bls\s(.*\s)?-[a-zA-Z0-9]*l|(^|[\s;|&])(ps|top|jobs|fg|ping|ip|scp|df|free)(\s|$)|(^|[\s;|&])tar\s+-?[a-z]*v/.test(command);
const tableClass = (command: string) => (isWideTable(command) ? "wide-table" : undefined);

export function Terminal({ shell, plainPrompt, network, finished, onResult }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [line, setLine] = useState("");
  const [busy, setBusy] = useState(false);
  const [front, setFront] = useState<"job" | FullScreen | null>(null); // the program that runs now, if it needs its own keys
  const [live, setLive] = useState<{ command: string; text: string } | null>(null); // what the running command has printed so far
  const [open, setOpen] = useState<{ program: "less" | "nano"; name: string; text: string } | null>(null); // it fills the terminal
  const [cwd, setCwd] = useState(shell.getCwd());
  const [host, setHost] = useState<string>();
  const history = useRef<string[]>([]);
  const historyIndex = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const prompt = promptFor(cwd, plainPrompt, host);

  useEffect(() => { output.current?.scrollTo(0, output.current.scrollHeight); }, [entries, busy, live]);
  useEffect(() => shell.listen((event) => {
    if (event.type === "open") setOpen(event);
    if (event.type === "front") { setFront(event.program); if (!event.program) setOpen(null); }
    if (event.type === "output") setLive((old) => old && { ...old, text: `${old.text}${event.text}`.split("\n").slice(-300).join("\n") });
    if (event.type === "screen") setLive((old) => old && { ...old, text: event.text });
    if (event.type === "background") setEntries((old) => [...old, { command: "", stdout: event.text, stderr: "" }]);
  }), [shell]);
  useEffect(() => { if (!busy && !finished) input.current?.focus({ preventScroll: true }); }, [busy, finished]);

  const run = async () => {
    const command = line;
    setLine("");
    if (!command.trim()) return setEntries((old) => [...old, { prompt, command: "", stdout: "", stderr: "", notice: shell.takeNotices() }]);
    history.current.push(command);
    historyIndex.current = history.current.length;
    if (command.trim() === "clear") return setEntries([]);
    setBusy(true);
    setLive({ command, text: "" });
    const result = await shell.run(command);
    if (result.recalled) history.current[history.current.length - 1] = result.recalled;
    setLive(null);
    setEntries((old) => [...old, { prompt, command, recalled: result.recalled, ran: result.ran, stdout: lastLines(result.stdout), stderr: result.stderr, failed: result.exitCode !== 0, notice: result.notice }]);
    setCwd(result.cwd);
    setHost(result.host);
    setBusy(false);
    onResult(result);
  };

  const browse = (step: number) => {
    const index = Math.max(0, Math.min(history.current.length, historyIndex.current + step));
    historyIndex.current = index;
    setLine(history.current[index] ?? "");
  };

  const finishWord = async () => {
    const { line: finished, options } = await shell.complete(line);
    if (finished !== line) setLine(finished);
    else if (options.length > 1) setEntries((old) => [...old, { prompt, command: line, stdout: `${options.join("  ")}\n`, stderr: "" }]);
  };

  const keyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowUp") { event.preventDefault(); browse(-1); }
    else if (event.key === "ArrowDown") { event.preventDefault(); browse(1); }
    else if (event.key === "Tab" && !event.shiftKey && line) { event.preventDefault(); void finishWord(); }
    else if (front === "top" && !event.ctrlKey && event.key.toLowerCase() === "q") { event.preventDefault(); shell.press("q"); }
    else if (event.ctrlKey && event.key.toLowerCase() === "z") { event.preventDefault(); shell.press("Ctrl+Z"); }
    else if (event.ctrlKey && event.key.toLowerCase() === "l") { event.preventDefault(); setEntries([]); }
    else if (event.ctrlKey && event.key.toLowerCase() === "c" && !getSelection()?.toString()) {
      event.preventDefault();
      if (busy) return shell.press("Ctrl+C");
      setEntries((old) => [...old, { prompt, command: `${line}^C`, stdout: "", stderr: "" }]);
      setLine("");
    }
  };

  const type = (text: string) => {
    const field = input.current;
    const at = field?.selectionStart ?? line.length, end = field?.selectionEnd ?? at;
    // The cursor must move together with the text, or fast typing lands in the wrong place
    flushSync(() => setLine(line.slice(0, at) + text + line.slice(end)));
    field?.setSelectionRange(at + text.length, at + text.length);
  };

  const keys: [Key, string][] = front === "top" ? [["q", "Leave (q)"]] : front === "job" ? [["Ctrl+C", "Stop (Ctrl+C)"], ["Ctrl+Z", "Pause (Ctrl+Z)"]] : [["Ctrl+C", "Stop (Ctrl+C)"]];

  if (open) return (
    <section className="terminal" aria-label="Terminal">
      {open.program === "less" ? <Pager name={open.name} text={open.text} onLeave={() => shell.press("q")} />
        : <Editor name={open.name} text={open.text} onSave={(text) => shell.save(text)} onLeave={() => shell.press("Ctrl+X")} />}
    </section>
  );

  return (
    <section className="terminal" aria-label="Terminal" onClick={() => { if (!getSelection()?.toString()) input.current?.focus(); }}>
      <div className="terminal-output" ref={output}>
        <div role="log">
          {entries.map((entry, i) => (
            <div key={i}>
              {entry.prompt && <div className="typed"><span className="prompt">{entry.prompt}</span> {entry.command}</div>}
              {entry.recalled && <pre>{entry.recalled}</pre>}
              {entry.stdout && <pre className={tableClass(entry.ran ?? entry.command)}>{fitTable(entry.ran ?? entry.command, entry.stdout)}</pre>}
              {entry.stderr && <pre className={entry.failed || !entry.stderr.startsWith("--  http") ? "error-text" : undefined}>{entry.stderr}</pre>}
              {entry.notice && <pre className="wide-table">{entry.notice}</pre>}
            </div>
          ))}
          {live && <>
            <div className="typed"><span className="prompt">{prompt}</span> {live.command}</div>
            {live.text && <pre className={tableClass(live.command)}>{fitTable(live.command, live.text)}</pre>}
          </>}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); if (!busy) void run(); }}>
          {!busy && <label className="prompt" htmlFor="command">{prompt}</label>}
          <input id="command" ref={input} value={line} readOnly={busy} aria-label="Command" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
            enterKeyHint="go" onKeyDown={keyDown} onChange={(event) => setLine(event.target.value.replace(/[‘’]/g, "'").replace(/[“”]/g, "\""))} />
          {busy && keys.map(([key, label]) => <button key={key} type="button" className="button small" onPointerDown={(e) => e.preventDefault()} onClick={() => shell.press(key)}>{label}</button>)}
        </form>
      </div>
      <div className="phone-keys">
        {[["Tab", finishWord], ["Up", () => browse(-1)], ...["/", "-", ".", ...(network ? ["@", ":"] : ["~"]), "|", ">", ...(network ? [] : ["&"])].map((k) => [k, () => type(k)] as const)].map(([label, action]) => (
          <button key={label as string} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => void (action as () => unknown)()}>{label as string}</button>
        ))}
      </div>
    </section>
  );
}
