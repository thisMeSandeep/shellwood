// What the shell does with a line before it runs it: earlier commands, short names and pipes.

/** Says for every letter of a line if it is inside quotes, or after a backslash. */
function quoted(line: string): boolean[] {
  let quote = "";
  const marks: boolean[] = [];
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) { marks.push(true); if (ch === "\\" && quote === '"') { marks.push(true); i++; } else if (ch === quote) quote = ""; }
    else if (ch === "\\") { marks.push(true, true); i++; }
    else { marks.push(ch === "'" || ch === '"'); if (ch === "'" || ch === '"') quote = ch; }
  }
  return marks;
}

/** Puts earlier commands in the place of !!, !5, !-2 and !word. Text in single quotes stays as it is. */
export function recall(line: string, typed: string[]): { line: string } | { problem: string } {
  let problem = "";
  const result = line.replace(/'[^']*'|\\!|([[${]?)!(!|-?\d+|[A-Za-z][\w./-]*)/g, (found, before: string | undefined, which: string | undefined) => {
    if (!which || before) return found;
    const n = Number(which);
    const command = which === "!" ? typed.at(-1) : Number.isNaN(n) ? typed.findLast((c) => c.startsWith(which)) : n < 0 ? typed.at(n) : typed[n - 1];
    if (command === undefined) problem ||= `bash: !${which}: event not found\n`;
    return command ?? "";
  });
  return problem ? { problem } : { line: result };
}

/** Puts the long command in the place of a short name, where a command can start. */
export function expandAliases(line: string, aliases: Record<string, string>): string {
  if (Object.keys(aliases).length === 0) return line;
  const inQuotes = quoted(line);
  return line.replace(/(^\s*|[;|&(]\s*)([A-Za-z_][\w.-]*)(?=$|[\s;|&)])/g, (found, before: string, word: string, at: number) => {
    const start = at + before.length;
    if (inQuotes[start] || (before.trim() && inQuotes[at])) return found;
    const seen = new Set<string>();
    let text = word;
    for (let first = word; Object.hasOwn(aliases, first) && !seen.has(first); first = text.match(/^[\w.-]+/)?.[0] ?? "") {
      seen.add(first);
      text = aliases[first] + text.slice(first.length);
    }
    return before + text;
  });
}

/** Splits "a | b | c" at its last pipe, into "a | b" and "c". */
export function lastPipe(line: string): [string, string] | null {
  const inQuotes = quoted(line);
  for (let i = line.length - 1; i > 0; i--) if (line[i] === "|" && !inQuotes[i] && line[i - 1] !== "|" && line[i + 1] !== "|") return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
  return null;
}
