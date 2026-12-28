// The two programs that fill the terminal: less for reading and nano for writing.
import { type KeyboardEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";

const keepFocus = { onPointerDown: (event: { preventDefault(): void }) => event.preventDefault() };
/** A button for a key, so that the program also works without a keyboard. */
const KeyButton = ({ children, onClick }: { children: ReactNode; onClick: () => void }) => <button type="button" className="button small" {...keepFocus} onClick={onClick}>{children}</button>;

export function Pager({ name, text, onLeave }: { name: string; text: string; onLeave: () => void }) {
  const page = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState<string | null>(null); // the word while the player types it
  const [word, setWord] = useState("");
  const [note, setNote] = useState(name);
  const [atEnd, setAtEnd] = useState(false);
  const lines = text.replace(/\n$/, "").split("\n");

  const look = () => { const p = page.current; if (p) setAtEnd(p.scrollTop + p.clientHeight >= p.scrollHeight - 2); };
  useLayoutEffect(look, []);
  useEffect(() => { (search === null ? page.current : field.current)?.focus({ preventScroll: true }); }, [search === null]);

  const rows = () => [...(page.current?.children ?? [])] as HTMLElement[];
  const step = () => rows()[0]?.getBoundingClientRect().height ?? 24;
  const move = (by: number) => { setNote(""); page.current?.scrollBy(0, by); };
  const turn = (pages: number) => move(pages * Math.max(step(), (page.current?.clientHeight ?? 0) - step()));
  /** Goes to the next line with the word, or to the one before. */
  const find = (what: string, forward: boolean, fromHere: boolean) => {
    const p = page.current;
    if (!p || !what) return;
    const top = p.scrollTop, all = rows(); // offsetTop counts from the page, because .pager is "relative"
    const seen = lines.map((line, i) => ({ i, has: line.includes(what), at: all[i].offsetTop - top })).filter((l) => l.has);
    const found = forward ? seen.find((l) => (fromHere ? l.at >= -1 : l.at > 1)) : seen.findLast((l) => l.at < -1);
    if (!found) return setNote("Pattern not found");
    const before = p.scrollTop;
    p.scrollTop += found.at;
    // At the end of the text, the page cannot move further
    setNote(!fromHere && p.scrollTop === before ? "No more matches" : "");
  };

  const keyDown = (event: KeyboardEvent) => {
    if (search !== null) {
      if (event.key === "Escape") { event.preventDefault(); setSearch(null); }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.target as HTMLElement).tagName === "BUTTON" && /^(Enter| )$/.test(event.key)) return;
    const actions: Record<string, () => void> = {
      " ": () => turn(1), f: () => turn(1), PageDown: () => turn(1), b: () => turn(-1), PageUp: () => turn(-1),
      ArrowDown: () => move(step()), j: () => move(step()), Enter: () => move(step()), ArrowUp: () => move(-step()), k: () => move(-step()),
      g: () => move(-1e6), Home: () => move(-1e6), G: () => move(1e6), End: () => move(1e6),
      "/": () => setSearch(""), n: () => find(word, true, false), N: () => find(word, false, false), q: onLeave,
    };
    const action = actions[event.key];
    if (action) { event.preventDefault(); action(); }
  };

  return (
    <div className="full-screen" onKeyDown={keyDown}>
      <div className="pager" ref={page} tabIndex={0} role="document" aria-label={name || "Text"} onScroll={look}>
        {lines.map((line, i) => <div key={i}>{word && line.includes(word) ? line.split(word).flatMap((part, k) => (k ? [<mark key={k}>{word}</mark>, part] : [part])) : line || "\u00a0"}</div>)}
      </div>
      <div className="program-line">
        {search === null
          ? <span className="status" role="status">{note || (atEnd ? "(END)" : ":")}</span>
          : <form onSubmit={(event) => { event.preventDefault(); setWord(search); setSearch(null); setNote(""); find(search, true, true); }}>
              <label htmlFor="less-search">/</label>
              <input id="less-search" ref={field} value={search} aria-label="Search for" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="search" onChange={(event) => setSearch(event.target.value)} />
            </form>}
        <KeyButton onClick={() => turn(1)}>Next page (Space)</KeyButton>
        <KeyButton onClick={() => setSearch("")}>Search (/)</KeyButton>
        {word && <KeyButton onClick={() => find(word, true, false)}>Next match (n)</KeyButton>}
        <KeyButton onClick={onLeave}>Leave (q)</KeyButton>
      </div>
    </div>
  );
}

export function Editor({ name, text, onSave, onLeave }: { name: string; text: string; onSave: (text: string) => Promise<string>; onLeave: () => void }) {
  const [now, setNow] = useState(text);
  const [saved, setSaved] = useState(text);
  const [question, setQuestion] = useState<"save" | "name" | null>(null); // what nano asks in its last line
  const [leaving, setLeaving] = useState(false);
  const [note, setNote] = useState(text ? "" : "New File");
  const box = useRef<HTMLTextAreaElement>(null);
  const changed = now !== saved;
  useEffect(() => { box.current?.focus({ preventScroll: true }); box.current?.setSelectionRange(0, 0); }, []);

  const write = async (thenLeave: boolean) => {
    setQuestion(null);
    const answer = await onSave(now);
    setNote(answer);
    if (answer.startsWith("Error")) return setLeaving(false);
    setSaved(now);
    if (thenLeave) onLeave();
  };
  const askName = (thenLeave: boolean) => { setLeaving(thenLeave); setQuestion("name"); };
  const leave = () => { if (changed) { setLeaving(true); setQuestion("save"); } else onLeave(); };
  const cancel = () => { setQuestion(null); setLeaving(false); setNote("Cancelled"); };

  const keyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    let action: (() => void) | undefined;
    if (question && ((event.ctrlKey && key === "c") || key === "escape")) action = cancel;
    else if (question === "name" && key === "enter") action = () => void write(leaving);
    else if (question === "save" && !event.ctrlKey) action = key === "y" ? () => askName(true) : key === "n" ? onLeave : undefined;
    else if (!question && event.ctrlKey) action = key === "o" ? () => askName(false) : key === "x" ? leave : key === "s" ? () => void write(false) : undefined;
    if (action) { event.preventDefault(); action(); }
  };

  return (
    <div className="full-screen" onKeyDown={keyDown}>
      <div className="editor-title"><span>nano</span><strong>{name}</strong><span>{changed ? "Modified" : ""}</span></div>
      <textarea ref={box} value={now} readOnly={question !== null} aria-label="Text of the file" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={(event) => { setNow(event.target.value.replace(/[‘’]/g, "'").replace(/[“”]/g, "\"")); setNote(""); }} />
      <div className="program-line">
        <span className="status" role="status">{question === "name" ? `File Name to Write: ${name}` : question === "save" ? "Save modified buffer?" : note && `[ ${note} ]`}</span>
        {question === "name" ? <><KeyButton onClick={() => void write(leaving)}>Yes (Enter)</KeyButton><KeyButton onClick={cancel}>Cancel (Ctrl+C)</KeyButton></>
          : question === "save" ? <><KeyButton onClick={() => askName(true)}>Yes (Y)</KeyButton><KeyButton onClick={onLeave}>No (N)</KeyButton><KeyButton onClick={cancel}>Cancel (Ctrl+C)</KeyButton></>
            : <><KeyButton onClick={() => askName(false)}>Save (Ctrl+O)</KeyButton><KeyButton onClick={leave}>Leave (Ctrl+X)</KeyButton></>}
      </div>
    </div>
  );
}
