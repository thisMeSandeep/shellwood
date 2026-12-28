// Commands about users and permissions, which the shell library does not have.
import { type InMemoryFs, defineCommand } from "just-bash/browser";
import { type Guard, groupNames, people } from "./permissions.ts";

const ok = (stdout = "") => ({ stdout, stderr: "", exitCode: 0 });
const fail = (stderr: string, exitCode = 1) => ({ stdout: "", stderr: `${stderr}\n`, exitCode });
const quote = (words: string[]) => words.map((word) => `'${word.replaceAll("'", "'\\''")}'`).join(" ");

const LISTED = /^([-dl])[rwx-]{9} 1 user user (\s*\S+ \w{3} [ \d]\d [ \d:]{5}) (.+)$/;

export function castleCommands(guard: Guard, raw: InMemoryFs) {
  const help: Record<string, string> = {
    whoami: "whoami - print your user name\nUsage: whoami\n",
    groups: "groups - print the groups a user is in\nUsage: groups [USER]\n",
    sudo: "sudo - run one command as the administrator, root\nUsage: sudo [-u USER] COMMAND [ARGUMENT...]\nOptions:\n  -u USER     run the command as USER\n",
    chown: "chown - change the owner of a file\nUsage: chown [-R] OWNER[:GROUP] FILE...\nOptions:\n  -R          also change everything inside directories\n",
    chgrp: "chgrp - change the group of a file\nUsage: chgrp [-R] GROUP FILE...\nOptions:\n  -R          also change everything inside directories\n",
  };
  const command = (name: string, run: Parameters<typeof defineCommand>[1]) =>
    defineCommand(name, async (args, context) => (args[0] === "--help" ? ok(help[name]) : run(args, context)));

  const changeOwner = (name: "chown" | "chgrp") => command(name, async (args, context) => {
    const everything = args.some((a) => /^-R$|^--recursive$/.test(a));
    const [who, ...paths] = args.filter((a) => !a.startsWith("-"));
    if (!who || paths.length === 0) return fail(`${name}: missing operand\nTry '${name} --help' for more information.`);
    const [owner, group] = name === "chown" ? [who.split(":")[0] || undefined, who.split(":")[1] || undefined] : [undefined, who];
    if (owner && !people[owner]) return fail(`${name}: invalid user: '${who}'`);
    if (group && !groupNames.includes(group)) return fail(`${name}: invalid group: '${who}'`);
    const problems: string[] = [];
    for (const path of paths) {
      const full = context.fs.resolvePath(context.cwd, path);
      try {
        if (!(await raw.exists(full))) problems.push(`${name}: cannot access '${path}': No such file or directory`);
        else await guard.setOwner(full, owner, group, everything);
      } catch (error) {
        problems.push((error as { code?: string }).code === "EPERM"
          ? `${name}: changing ${name === "chown" ? "ownership" : "group"} of '${path}': Operation not permitted`
          : `${name}: cannot access '${path}': Permission denied`);
      }
    }
    return problems.length ? fail(problems.join("\n")) : ok();
  });

  /** The library's own ls shows the same permissions and owner for every file, so this puts in the real ones. */
  const ls = defineCommand("ls", async (args, context) => {
    const result = await context.origCommand!(args);
    if (!args.some((a) => /^-[a-zA-Z0-9]*l/.test(a))) return result;
    const operands = args.filter((a) => !a.startsWith("-"));
    const listsNames = args.some((a) => /^-[a-zA-Z0-9]*d/.test(a));
    const directory = async (path: string) => (await raw.exists(path)) && (await raw.stat(path)).isDirectory;
    let folder = context.cwd;
    if (operands.length === 1 && !listsNames) {
      const only = raw.resolvePath(context.cwd, operands[0]);
      if (await directory(only)) folder = only;
    }
    const rows = await Promise.all(result.stdout.split("\n").map(async (line) => {
      const header = line.match(/^(.+):$/)?.[1];
      if (header !== undefined && (await directory(raw.resolvePath(context.cwd, header)))) { return { header: raw.resolvePath(context.cwd, header), line }; }
      return { line, parts: line.match(LISTED) };
    }));
    const listed: { line: string; kind?: string; rest?: string; lock?: { owner: string; group: string; letters: string } }[] = [];
    for (const row of rows) {
      if (row.header) folder = row.header;
      if (!row.parts) { listed.push({ line: row.line }); continue; }
      const [, kind, rest, name] = row.parts;
      const names = [name, name.replace(/[/*@]$/, ""), name.split(" -> ")[0]].map((n) => raw.resolvePath(folder, n));
      let path = names[0];
      for (const n of names) if (await raw.exists(n)) { path = n; break; }
      listed.push({ line: row.line, kind, rest: `${rest} ${name}`, lock: await guard.lockOf(path) });
    }
    const width = (key: "owner" | "group") => Math.max(0, ...listed.map((l) => l.lock?.[key].length ?? 0));
    const [owners, groups] = [width("owner"), width("group")];
    const stdout = listed.map((l) => (l.lock ? `${l.kind}${l.lock.letters} 1 ${l.lock.owner.padEnd(owners)} ${l.lock.group.padEnd(groups)} ${l.rest}` : l.line)).join("\n");
    return { ...result, stdout };
  });

  return [
    ls,
    command("whoami", async () => ok(`${guard.getUser()}\n`)),
    command("groups", async ([name]) => {
      if (name && !people[name]) return fail(`groups: '${name}': no such user`);
      return ok(name ? `${name} : ${people[name].join(" ")}\n` : `${people[guard.getUser()].join(" ")}\n`);
    }),
    command("sudo", async (args, context) => {
      const [name, words] = args[0] === "-u" ? [args[1], args.slice(2)] : ["root", args];
      if (words.length === 0) return fail("usage: sudo [-u user] command [argument ...]");
      if (!people[name]) return fail(`sudo: unknown user: ${name}`);
      return guard.as(name, () => context.exec!(quote(words), { cwd: context.cwd, stdin: context.stdin as unknown as string }));
    }),
    changeOwner("chown"),
    changeOwner("chgrp"),
  ];
}
