import { flushSync } from "react-dom";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { type GameShell, HOME, type ShellResult } from "../shell/gameShell.ts";

interface Props {
  shell: GameShell;
  plainPrompt?: boolean;
  finished: boolean; // the step is complete, so the next button gets the focus
  onResult: (result: ShellResult) => void;
}

interface Entry { prompt: string; command: string; stdout: string; stderr: string }

export function promptFor(cwd: string, plain?: boolean): string {
  if (plain) return "$";
  const short = cwd === HOME || cwd.startsWith(`${HOME}/`) ? `~${cwd.slice(HOME.length)}` : cwd;
  return `player:${short}$`;
}

/** On a narrow screen, help pages show each explanation below its option, so the columns do not break. */
function fitHelp(command: string, text: string): string {
  if (isLongList(command) && matchMedia("(max-width: 760px)").matches) return text.replace(/^([-dl][rwx-]{9} .*?) {2}( +\d+ \w{3} [ \d]\d )/gm, "$1$2");
  if (!/(^|[\s;|])man\s|--help/.test(command) || !matchMedia("(max-width: 760px)").matches) return text;
  return text.replace(/^ *(-.*?\S) {2,}(\S.*)$/gm, "  $1\n      $2");
}

/** The long list of ls has wide lines. On a narrow screen they become smaller and stay whole. */
export const isLongList = (command: string): boolean => /\bls\s(.*\s)?-[a-zA-Z0-9]*l/.test(command);

export function Terminal({ shell, plainPrompt, finished, onResult }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [line, setLine] = useState("");
  const [busy, setBusy] = useState(false);
  const [cwd, setCwd] = useState(shell.getCwd());
  const history = useRef<string[]>([]);
  const historyIndex = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const output = useRef<HTMLDivElement>(null);
  const prompt = promptFor(cwd, plainPrompt);

  useEffect(() => { output.current?.scrollTo(0, output.current.scrollHeight); }, [entries, busy]);
  useEffect(() => { if (!busy && !finished) input.current?.focus({ preventScroll: true }); }, [busy, finished]);

  const run = async () => {
    const command = line;
    setLine("");
    if (!command.trim()) return setEntries((old) => [...old, { prompt, command: "", stdout: "", stderr: "" }]);
    history.current.push(command);
    historyIndex.current = history.current.length;
    if (command.trim() === "clear") return setEntries([]);
    setBusy(true);
    const result = await shell.run(command);
    setEntries((old) => [...old, { prompt, command, stdout: result.stdout, stderr: result.stderr }]);
    setCwd(result.cwd);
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
    else if (event.ctrlKey && event.key.toLowerCase() === "l") { event.preventDefault(); setEntries([]); }
    else if (event.ctrlKey && event.key.toLowerCase() === "c" && !getSelection()?.toString()) {
      event.preventDefault();
      if (busy) return shell.cancel();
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

  return (
    <section className="terminal" aria-label="Terminal" onClick={() => { if (!getSelection()?.toString()) input.current?.focus(); }}>
      <div className="terminal-output" ref={output}>
        <div role="log">
          {entries.map((entry, i) => (
            <div key={i}>
              <div className="typed"><span className="prompt">{entry.prompt}</span> {entry.command}</div>
              {entry.stdout && <pre className={isLongList(entry.command) ? "long-list" : undefined}>{fitHelp(entry.command, entry.stdout)}</pre>}
              {entry.stderr && <pre className="error-text">{entry.stderr}</pre>}
            </div>
          ))}
        </div>
        <form onSubmit={(event) => { event.preventDefault(); if (!busy) void run(); }}>
          <label className="prompt" htmlFor="command">{prompt}</label>
          <input id="command" ref={input} value={line} readOnly={busy} aria-label="Command" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
            enterKeyHint="go" onKeyDown={keyDown} onChange={(event) => setLine(event.target.value)} />
          {busy && <button type="button" className="button small" onClick={shell.cancel}>Stop (Ctrl+C)</button>}
        </form>
      </div>
      <div className="phone-keys">
        {[["Tab", finishWord], ["Up", () => browse(-1)], ...["/", "-", ".", "~", "|", ">"].map((k) => [k, () => type(k)] as const)].map(([label, action]) => (
          <button key={label as string} type="button" onPointerDown={(e) => e.preventDefault()} onClick={() => void (action as () => unknown)()}>{label as string}</button>
        ))}
      </div>
    </section>
  );
}
