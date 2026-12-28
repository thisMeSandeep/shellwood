// Commands that explain other commands, and the plain forms of less and nano for pipes.
import { defineCommand } from "just-bash/browser";

const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });

/** One line about each command, as in the real manual. */
const about: Record<string, string> = {
  alias: "define or display aliases", apropos: "search the manual page names and descriptions", basename: "strip directory and suffix from filenames", bash: "GNU Bourne-Again SHell",
  bg: "run jobs in the background", cat: "concatenate files and print on the standard output", cd: "change the shell working directory", chgrp: "change group ownership",
  chmod: "change file mode bits", chown: "change file owner and group", clear: "clear the terminal screen", comm: "compare two sorted files line by line", cp: "copy files and directories",
  curl: "transfer a URL", cut: "remove sections from each line of files", date: "print or set the system date and time", df: "report file system space usage", diff: "compare files line by line", du: "estimate file space usage",
  echo: "display a line of text", env: "run a program in a modified environment", export: "set export attribute for shell variables", fg: "move jobs to the foreground", file: "determine file type",
  find: "search for files in a directory hierarchy", free: "display amount of free and used memory in the system", grep: "print lines that match patterns", groups: "print the groups a user is in", gunzip: "expand files", gzip: "compress files",
  head: "output the first part of files", history: "display the history list", hostname: "show or set the system's host name", ip: "show network devices and addresses", jobs: "display status of jobs",
  kill: "send a signal to a process", killall: "kill processes by name", less: "read a file one page at a time", ln: "make links between files", ls: "list directory contents",
  man: "an interface to the system reference manuals", mkdir: "make directories", mv: "move (rename) files", nano: "a small and friendly text editor", pgrep: "look up processes based on name",
  ping: "send a message to network hosts", pkill: "signal processes based on name", printenv: "print all or part of environment", ps: "report a snapshot of the current processes", pwd: "print name of current directory",
  rm: "remove files or directories", rmdir: "remove empty directories", scp: "secure file copy between computers", sed: "stream editor for filtering and transforming text", sleep: "delay for a specified amount of time",
  sort: "sort lines of text files", source: "execute commands from a file in the current shell", ssh: "remote login program", stat: "display file or file system status", sudo: "execute a command as another user",
  tail: "output the last part of files", tar: "an archiving utility", tee: "read from standard input and write to standard output and files", top: "display Linux processes", touch: "change file timestamps, or make empty files",
  tr: "translate or delete characters", uniq: "report or omit repeated lines", unalias: "remove aliases", wc: "print newline, word, and byte counts for each file", wget: "the non-interactive network downloader",
  whatis: "display one-line manual page descriptions", which: "locate a command", who: "show who is logged on", whoami: "print the current user name", zcat: "print the text of compressed files",
};
const row = (name: string) => `${`${name} (1)`.padEnd(16)} - ${about[name]}\n`;

const help: Record<string, string> = {
  whatis: "whatis - print one line about a command\nUsage: whatis COMMAND...\n",
  apropos: "apropos - find commands by a word in their description\nUsage: apropos WORD...\nThe command man -k does the same.\n",
  less: "less - read a file one page at a time\nUsage: less FILE\n       COMMAND | less\nKeys:\n  Space         one page forward\n  b             one page back\n  Up, Down      one line\n  /WORD         search for WORD\n  n             the next place with this word\n  q             leave\n",
  nano: "nano - a small text editor\nUsage: nano FILE\nKeys:\n  Ctrl+O        save the file (write Out)\n  Ctrl+X        leave (eXit)\n",
  who: "who - print who is logged in on this computer\nUsage: who\n",
};

export function helpCommands(people: string) {
  const command = (name: string, run: Parameters<typeof defineCommand>[1]) =>
    defineCommand(name, async (args, context) => (args[0] === "--help" ? ok(help[name === "more" ? "less" : name]) : run(args, context)));

  const search = (words: string[]) => {
    if (words.length === 0) return fail("apropos what?");
    const found = Object.keys(about).filter((name) => words.some((w) => `${name} ${about[name]}`.toLowerCase().includes(w.toLowerCase())));
    return found.length ? ok(found.map(row).join("")) : fail(`${words[0]}: nothing appropriate.`, 16);
  };
  /** In the middle of a pipe, less only passes the text on, as cat does. */
  const pass = (name: string) => command(name, async (args, context) => context.exec!(["cat", ...args.filter((a) => !a.startsWith("-")).map((a) => `'${a.replaceAll("'", "'\\''")}'`)].join(" "), { cwd: context.cwd, stdin: context.stdin as unknown as string }));

  return [
    defineCommand("man", async (args, context) => {
      const name = args[0];
      if (!name) return fail("What manual page do you want?\nFor example, try 'man ls'.");
      if (name === "-k") return search(args.slice(1));
      const page = /^[\w-]+$/.test(name) && context.exec ? await context.exec(`${name} --help`, { cwd: context.cwd }) : { stdout: "", exitCode: 1 };
      return page.exitCode !== 0 || !page.stdout ? fail(`No manual entry for ${name}`, 16) : ok(page.stdout);
    }),
    command("whatis", async (args) => {
      if (args.length === 0) return fail("whatis what?");
      const known = args.filter((a) => Object.hasOwn(about, a)), unknown = args.filter((a) => !known.includes(a));
      return { stdout: known.map(row).join(""), stderr: unknown.map((a) => `${a}: nothing appropriate.\n`).join(""), exitCode: unknown.length ? 16 : 0 };
    }),
    command("apropos", async (args) => search(args)),
    pass("less"), pass("more"),
    command("nano", async () => fail("nano needs the whole terminal, so it must be the only command on its line.")),
    command("who", async () => ok(people)),
  ];
}
