import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/mines";
const MB = 1024 * 1024;

const text = (...lines: string[]) => `${lines.join("\n")}\n`;

/** One long page of a log book. It is written once, and then repeated, because the files of this mine are really big. */
const page = (() => {
  const words = ["coal", "stone", "water", "dust", "iron", "sand", "rope", "oil", "nails", "wood", "glass", "salt", "tea"];
  let lines = "", n = 7;
  for (let i = 1; lines.length < 40_000; i++) {
    n = (n * 1103515245 + 12345) % 2147483648;
    lines += `cart ${String(i).padStart(4, "0")}: ${(n >> 4) % 997} kg of ${words[(n >> 9) % 13]}, then ${(n >> 6) % 89} kg of ${words[(n >> 13) % 13]}\n`;
  }
  return lines;
})();
/** A log book with about this many kilobytes. */
const log = (title: string, kilobytes: number) => `${title}\n${page.repeat(Math.ceil((kilobytes * 1024) / page.length)).slice(0, kilobytes * 1024 - title.length - 1)}`;

const small: Record<string, string> = {
  [`${root}/board/notes.txt`]: text("The old number on this board is from last year.", "Please write a new one."),
  [`${root}/drill/notes.txt`]: text("The drill needs 300Mi of memory.", "With less, it stops in the middle of the rock."),
  [`${root}/press/notes.txt`]: text("Put a big file in. A small file comes out."),
  [`${root}/chest/notes.txt`]: text("The first miners hid a map on this island.", "They packed it well, and forgot where."),
  [`${root}/cart/notes.txt`]: text("Loose things fall from the cart.", "Please pack them first."),
  [`${root}/lift/notes.txt`]: text("The lift goes down to the crystal cave.", "It starts only when the mine has room again."),
};
const tunnels: Record<string, string> = {
  [`${root}/tunnels/east/carts.txt`]: log("Carts from the east tunnel", 300),
  [`${root}/tunnels/north/carts.txt`]: log("Carts from the north tunnel", 420),
  [`${root}/tunnels/south/carts.txt`]: log("Carts from the south tunnel", 96),
};

const base = { files: { ...small, ...tunnels }, disk: { mount: root, size: 4 * MB } };

export const minesStages: Stage[] = [
  {
    ...base,
    id: "mine-df",
    title: "How much room is left?",
    command: "df",
    kind: "normal",
    mapPosition: stagePositions["mine-df"],
    storyLine: "Here we are, {name}. No road comes to this island, only our boat. The miners stopped working, because their computer cannot save anything new. Let's see how full it is.",
    files: { ...base.files, [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 2830) },
    learn: {
      lines: [
        "Files live on a disk, and every disk has a size. When it is full, nobody can save anything.",
        "`df` shows each disk, how much of it is used, and how much is left. The name means \"disk free\".",
        "The numbers of `df` are hard to read. With `-h`, you get sizes for humans: `K`, `M` and `G`. Each one is about a thousand times bigger than the one before.",
        "`Mounted on` says where you find the disk in the directory tree. The disk of this mine is at `/home/player/mines`.",
        "Give `df` a directory, and it shows only the disk that holds it. `df -h .` asks about the place where you are.",
      ],
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at all disks: `df`.", command: "df" },
        { instruction: "Now with sizes for humans: `df -h`.", command: "df -h" },
        { instruction: "Show only the disk of the mine: `df -h .`", command: "df -h ." },
      ],
    },
    task: {
      startDirectory: `${root}/board`,
      description: "How full is the disk of the mine? Write its number from the column `Use%` into the file `full.txt`.",
      discovery: "So full! A few more notes, and nobody can write anything here. No wonder that the miners stopped.",
      hints: ["Look at the line that ends with `/home/player/mines`. Then use `echo` and `>`.", "Type `df -h .`, and then `echo 91% > full.txt`."],
      checks: [{ type: "file", path: `${root}/board/full.txt`, includes: ["91"], excludes: ["/", "33"] }],
      solution: ["df -h .", "echo 91% > full.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What does `df -h` tell you?",
        options: ["How much room is left on each disk", "How many files you have", "How fast the disk is"], correctIndex: 0,
        explanation: "`df` means \"disk free\", and `-h` makes the sizes easy to read.",
      },
      {
        id: "q2", question: "Which size is the biggest?",
        options: ["`2G`", "`900M`", "`5000K`"], correctIndex: 0,
        explanation: "`K` is small, `M` is about a thousand times bigger, and `G` is about a thousand times bigger again.",
      },
      {
        id: "q3", question: "The column `Use%` shows `100%`. What happens now?",
        options: ["Nobody can save new files on this disk", "The computer deletes old files", "The disk grows"], correctIndex: 0,
        explanation: "A disk has a fixed size. Somebody must make room first.",
      },
    ],
  },
  {
    ...base,
    id: "mine-du",
    title: "What fills the mine?",
    command: "du",
    kind: "normal",
    mapPosition: stagePositions["mine-du"],
    storyLine: "`df` told us that the mine is full, but not why. Something very big must be in one of these tunnels.",
    files: {
      ...base.files,
      [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 180),
      [`${root}/tunnels/west/lamps/list.txt`]: log("Lamps in the west tunnel", 60),
      [`${root}/tunnels/west/dust/monday.txt`]: log("Dust from Monday", 900), [`${root}/tunnels/west/dust/tuesday.txt`]: log("Dust from Tuesday", 1000), [`${root}/tunnels/west/dust/friday.txt`]: log("Dust from Friday", 700),
      [`${root}/tunnels/west/ropes/list.txt`]: log("Ropes in the west tunnel", 32),
    },
    learn: {
      lines: [
        "`df` looks at the whole disk. `du` looks at directories, and tells you how much room each one needs.",
        "`du -sh lamps` prints one line for the directory `lamps`, with everything in it. `-s` means one sum, and `-h` means sizes for humans.",
        "With `*` you can compare everything here: `du -sh *`.",
        "To put the biggest one last, use a pipe: `du -sh * | sort -h`. The `-h` of `sort` understands that `1M` is more than `900K`.",
      ],
      example: { command: "du -sh east south", output: "304K\teast\n100K\tsouth", directory: `${root}/tunnels` },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "How big is everything in the directory `tunnels`? Type `du -sh tunnels`.", command: "du -sh tunnels" },
        { instruction: "Compare all directories here: `du -sh *`.", command: "du -sh *" },
        { instruction: "Now with the biggest one last: `du -sh * | sort -h`.", command: "du -sh * | sort -h" },
      ],
    },
    task: {
      startDirectory: `${root}/tunnels`,
      description: "Find the biggest tunnel. In this tunnel, one directory is much bigger than the others, and it is full of rubbish. Delete this directory, and nothing else.",
      discovery: "All that dust! Now the miners can walk through the west tunnel again. Did you see how `du` led us there, step by step?",
      hints: ["Compare the tunnels with `du -sh *`. Go into the biggest one with `cd`, and compare again. `rm -r` deletes a directory.", "Type `cd west`, then `du -sh *`, and then `rm -r dust`."],
      checks: [
        { type: "missing", path: `${root}/tunnels/west/dust` },
        ...["west/carts.txt", "west/lamps/list.txt", "west/ropes/list.txt", "north/carts.txt", "east/carts.txt", "south/carts.txt"].map((p) => ({ type: "exists" as const, path: `${root}/tunnels/${p}`, kind: "file" as const })),
      ],
      solution: ["du -sh *", "cd west", "du -sh * | sort -h", "rm -r dust"],
    },
    quiz: [
      {
        id: "q1", question: "What is the difference between `df` and `du`?",
        options: ["`df` looks at whole disks, `du` looks at directories", "`df` is for files, `du` is for users", "There is no difference"], correctIndex: 0,
        explanation: "First `df` shows that a disk is full. Then `du` shows what fills it.",
      },
      {
        id: "q2", question: "What does the `-s` in `du -sh music` do?",
        options: ["It prints one sum for the whole directory", "It sorts the files", "It prints only small files"], correctIndex: 0,
        explanation: "Without `-s`, you get a line for every directory inside `music` too.",
      },
      {
        id: "q3", question: "How do you put sizes such as `900K` and `2M` in the right order?",
        options: ["`sort -h`", "`sort`", "`sort -n`"], correctIndex: 0,
        explanation: "`sort -n` sees only the numbers, so it thinks that 900 is more than 2. `sort -h` understands the letters.",
      },
    ],
  },
  {
    ...base,
    id: "mine-free",
    title: "Memory is not storage",
    command: "free",
    kind: "normal",
    mapPosition: stagePositions["mine-free"],
    storyLine: "This is the great drill. It does not need room on the disk. It needs memory, and that is something different.",
    files: { ...base.files, [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 180) },
    programs: {
      running: [
        { pid: 210, user: "root", name: "water-pump", cpu: 6, memory: 21 },
        { pid: 233, user: "root", name: "air-fan", cpu: 4, memory: 14.5 },
        { pid: 251, user: "hugo", name: "lift-control", cpu: 1, memory: 16 },
      ],
    },
    learn: {
      lines: [
        "A computer has two places for things. The disk keeps your files, also when the computer is off.",
        "Memory is the place where running programs work. It is much faster and smaller, and it is empty after a restart.",
        "`free -h` shows the memory: the `total`, how much is `used` by programs, and how much is `free`.",
        "Do not worry if `free` is small! Linux keeps copies of your files in the empty memory, because this makes them faster. It gives this memory back at once when a program needs it.",
        "So the important column is the last one, `available`. This is what a new program can get.",
        "The line `Swap` is a piece of the disk that helps when the memory is full. It is slow.",
      ],
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at the memory: `free`.", command: "free" },
        { instruction: "And with sizes for humans: `free -h`. Compare `free` and `available`.", command: "free -h" },
      ],
    },
    task: {
      startDirectory: `${root}/drill`,
      description: "The drill needs `300Mi` of memory. Can a new program get so much? Write the right number from `free -h` into the file `memory.txt`.",
      discovery: "More than 300Mi, so the drill can start. Hold on to your hat, {name}!",
      hints: ["Look at the line `Mem`. The column `free` is too small, but another column tells what a new program can get.", "The column is `available`. Type `echo 418Mi > memory.txt`."],
      checks: [{ type: "file", path: `${root}/drill/memory.txt`, includes: ["418"], excludes: ["Mem"] }],
      solution: ["free -h", "echo 418Mi > memory.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What is memory for?",
        options: ["For the programs that are running now", "For your files, when the computer is off", "For old commands"], correctIndex: 0,
        explanation: "Files live on the disk. After a restart, the memory is empty.",
      },
      {
        id: "q2", question: "You want to start a big program. Which column of `free -h` is important?",
        options: ["`available`", "`free`", "`total`"], correctIndex: 0,
        explanation: "`available` also counts the memory that Linux can give back at once.",
      },
      {
        id: "q3", question: "Your disk is full. Which command shows this?",
        options: ["`df -h`", "`free -h`", "`top`"], correctIndex: 0,
        explanation: "`free` and `top` are about memory and programs. `df` is about disks.",
      },
    ],
  },
  {
    ...base,
    id: "mine-gzip",
    title: "Press the coal",
    command: "gzip, gunzip",
    kind: "normal",
    mapPosition: stagePositions["mine-gzip"],
    storyLine: "The coal press makes big things small. Did you know that we can do the same with files?",
    files: {
      ...base.files,
      [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 180),
      [`${root}/press/songs.txt`]: log("Songs for the night shift", 120),
      [`${root}/press/reports/spring.txt`]: log("Report: spring", 98), [`${root}/press/reports/summer.txt`]: log("Report: summer", 1300), [`${root}/press/reports/autumn.txt`]: log("Report: autumn", 240), [`${root}/press/reports/winter.txt`]: log("Report: winter", 890),
    },
    learn: {
      lines: [
        "`gzip songs.txt` makes a file smaller. Nothing is lost: it only writes things that repeat in a shorter way.",
        "The new file is `songs.txt.gz`, and it takes the place of the old one.",
        "`gunzip songs.txt.gz` brings the old file back, exactly as it was.",
        "To see the difference, use `ls -lh`. With `-l`, the `-h` shows sizes for humans here too.",
        "Text becomes much smaller. Photos, music and films do not, because they are already pressed.",
      ],
    },
    practice: {
      startDirectory: `${root}/press`,
      steps: [
        { instruction: "How big is `songs.txt`? Look with `ls -lh`.", command: "ls -lh" },
        { instruction: "Press it: `gzip songs.txt`.", command: "gzip songs.txt" },
        { instruction: "And now? Look again: `ls -lh`.", command: "ls -lh" },
        { instruction: "The miners want to sing, so bring the text back: `gunzip songs.txt.gz`.", command: "gunzip songs.txt.gz" },
      ],
    },
    task: {
      startDirectory: `${root}/press/reports`,
      description: "Nobody reads these four reports, but we must keep them. Find the biggest one and compress it. Leave the other three as they are.",
      discovery: "It is much smaller now, and not one word is lost. The press is working, {name}!",
      hints: ["Look at the sizes with `ls -lh`. An `M` is more than a `K`.", "The biggest one is the report about the summer. Type `gzip summer.txt`."],
      checks: [
        { type: "exists", path: `${root}/press/reports/summer.txt.gz`, kind: "file" }, { type: "missing", path: `${root}/press/reports/summer.txt` },
        ...["spring", "autumn", "winter"].map((name) => ({ type: "exists" as const, path: `${root}/press/reports/${name}.txt`, kind: "file" as const })),
      ],
      solution: ["ls -lh", "gzip summer.txt"],
    },
    quiz: [
      {
        id: "q1", question: "You type `gzip diary.txt`. What do you have now?",
        options: ["Only `diary.txt.gz`", "`diary.txt` and `diary.txt.gz`", "Only `diary.txt`, but smaller"], correctIndex: 0,
        explanation: "The compressed file takes the place of the original.",
      },
      {
        id: "q2", question: "How do you get `diary.txt` back?",
        options: ["`gunzip diary.txt.gz`", "`mv diary.txt.gz diary.txt`", "`cat diary.txt.gz`"], correctIndex: 0,
        explanation: "A new name does not change what is in the file. `gunzip` really unpacks it.",
      },
      {
        id: "q3", question: "Which file becomes much smaller with `gzip`?",
        options: ["A long text file", "A photo", "A song"], correctIndex: 0,
        explanation: "Photos and songs are usually compressed already, so there is nothing more to save.",
      },
    ],
  },
  {
    ...base,
    id: "mine-open",
    title: "Open the old chest",
    command: "file, tar",
    kind: "normal",
    mapPosition: stagePositions["mine-open"],
    storyLine: "What a heavy old chest! The first miners hid something on this island. They were good at packing, but not at writing labels.",
    files: {
      ...base.files,
      [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 180),
      [`${root}/chest/cave/bottle`]: text("A message in a bottle: \"Bring more cheese.\""),
      [`${root}/chest/cave/box`]: "",
    },
    archives: {
      [`${root}/chest/picnic.tar.gz`]: { "picnic/bread.txt": text("One big bread."), "picnic/cheese.txt": text("A little cheese. The mice were here."), "picnic/tea.txt": text("Cold tea.") },
      [`${root}/chest/cave/barrel`]: { "old-map/map.txt": text("Go down with the lift.", "Walk to the left, until the walls begin to shine.", "There are the crystals!"), "old-map/names.txt": text("Drawn by Ada, Bruno and Cleo, the first miners.") },
    },
    learn: {
      lines: [
        "The ending of a name is only a part of the name, and it can be missing. `file chest` looks inside, and tells you what the file really is.",
        "An archive is one file that holds many files and directories, like a chest. On Linux, `tar` makes archives and opens them.",
        "Most archives end with `.tar.gz`: packed with `tar`, and pressed with `gzip`.",
        "First look what is in it: `tar -tf picnic.tar.gz`. The `t` lists the names, and after `f` comes the name of the archive.",
        "Then take everything out: `tar -xzf picnic.tar.gz`. The `x` means extract, and the `z` means gzip. The archive stays where it is.",
      ],
      example: { command: "tar -tf picnic.tar.gz", output: "picnic/\npicnic/bread.txt\npicnic/cheese.txt\npicnic/tea.txt", directory: `${root}/chest` },
    },
    practice: {
      startDirectory: `${root}/chest`,
      steps: [
        { instruction: "What kind of file is this? Ask with `file picnic.tar.gz`.", command: "file picnic.tar.gz" },
        { instruction: "Look what is in it: `tar -tf picnic.tar.gz`.", command: "tar -tf picnic.tar.gz" },
        { instruction: "Take everything out: `tar -xzf picnic.tar.gz`.", command: "tar -xzf picnic.tar.gz" },
        { instruction: "There is a new directory now. Look: `ls picnic`.", command: "ls picnic" },
      ],
    },
    task: {
      startDirectory: `${root}/chest/cave`,
      description: "One of the three files here is really an archive, but nobody wrote an ending on it. Find out which one, and unpack it here.",
      discovery: "The map of the first miners! \"Go down with the lift, until the walls begin to shine.\" So the stories are true.",
      hints: ["You can ask about all files at once: `file *`. An archive is \"gzip compressed data\".", "It is the `barrel`. Type `tar -xzf barrel`."],
      checks: [{ type: "exists", path: `${root}/chest/cave/old-map/map.txt`, kind: "file" }, { type: "exists", path: `${root}/chest/cave/old-map/names.txt`, kind: "file" }],
      solution: ["file *", "tar -tf barrel", "tar -xzf barrel"],
    },
    quiz: [
      {
        id: "q1", question: "What does `file photo` tell you?",
        options: ["What kind of file it really is", "How big it is", "Who owns it"], correctIndex: 0,
        explanation: "`file` looks at the beginning of the content, not at the name.",
      },
      {
        id: "q2", question: "Which command only shows what is in `trip.tar.gz`?",
        options: ["`tar -tf trip.tar.gz`", "`tar -xzf trip.tar.gz`", "`ls trip.tar.gz`"], correctIndex: 0,
        explanation: "The `t` lists the names. The `x` would take the files out.",
      },
      {
        id: "q3", question: "What does the `x` in `tar -xzf trip.tar.gz` mean?",
        options: ["Take the files out", "Delete the archive", "Run the files"], correctIndex: 0,
        explanation: "The `x` is for \"extract\". The archive itself does not change.",
      },
    ],
  },
  {
    ...base,
    id: "mine-pack",
    title: "Pack the cart",
    command: "tar",
    kind: "normal",
    mapPosition: stagePositions["mine-pack"],
    storyLine: "The miners send their old tools to the museum. But loose things fall from the cart, so we pack them into one archive.",
    files: {
      ...base.files,
      [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 180),
      [`${root}/cart/lamps/list.txt`]: log("Lamps for the museum", 80), [`${root}/cart/lamps/oil.txt`]: text("Two cans of lamp oil."),
      [`${root}/cart/tools/axe.txt`]: text("An axe with a red handle."), [`${root}/cart/tools/hammer.txt`]: text("A hammer, older than the mine."), [`${root}/cart/tools/history.txt`]: log("Who used which tool", 260), [`${root}/cart/tools/ropes/long.txt`]: text("A rope of 90 metres."),
    },
    learn: {
      lines: [
        "`gzip` can only press single files. For a whole directory, you need `tar`.",
        "`tar -czf lamps.tar.gz lamps` packs the directory `lamps`. The `c` means create.",
        "Be careful with the order: first the name of the new archive, then the things that go into it.",
        "`tar` does not delete anything, so the directory is still there afterwards.",
        "Before you delete an original, always look into the archive with `tar -tf`.",
      ],
    },
    practice: {
      startDirectory: `${root}/cart`,
      steps: [
        { instruction: "Pack the lamps: `tar -czf lamps.tar.gz lamps`.", command: "tar -czf lamps.tar.gz lamps" },
        { instruction: "Is everything in it? Look: `tar -tf lamps.tar.gz`.", command: "tar -tf lamps.tar.gz" },
        { instruction: "Compare the sizes: `du -sh *`.", command: "du -sh *" },
      ],
    },
    task: {
      startDirectory: `${root}/cart`,
      description: "1. Pack the whole directory `tools` into an archive with the name `tools.tar.gz`.\n2. Then show what is in the archive.",
      discovery: "The axe, the hammer, and even the long rope. Nothing can fall down now. The museum will be happy!",
      hints: ["To make an archive you need `c`, and to list it you need `t`. The name of the archive always comes after `f`.", "Type `tar -czf tools.tar.gz tools`, and then `tar -tf tools.tar.gz`."],
      checks: [
        { type: "archive", path: `${root}/cart/tools.tar.gz`, includes: ["tools/axe.txt", "tools/hammer.txt", "tools/history.txt", "tools/ropes/long.txt"] },
        { type: "output", includes: ["tools/axe.txt", "tools/ropes/long.txt"] },
      ],
      solution: ["tar -czf tools.tar.gz tools", "tar -tf tools.tar.gz"],
    },
    quiz: [
      {
        id: "q1", question: "How do you pack the directory `photos`?",
        options: ["`tar -czf photos.tar.gz photos`", "`tar -czf photos photos.tar.gz`", "`gzip photos`"], correctIndex: 0,
        explanation: "The new archive comes first, directly after the `f`. And `gzip` does not work with directories.",
      },
      {
        id: "q2", question: "What happens to the directory after `tar -czf`?",
        options: ["Nothing, it is still there", "It is deleted", "It becomes empty"], correctIndex: 0,
        explanation: "If you want more room, you must delete the original yourself.",
      },
      {
        id: "q3", question: "What should you do before you delete the original?",
        options: ["Look into the archive with `tar -tf`", "Restart the computer", "Pack the archive again"], correctIndex: 0,
        explanation: "`rm` has no way back, so be sure that everything is really in the archive.",
      },
    ],
  },
  {
    ...base,
    id: "mine-room",
    title: "Room to breathe",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["mine-room"],
    storyLine: "This is the lift to the crystal cave. It starts only when the mine has room again. You know everything that you need, {name}. This is the last task of our journey.",
    closingLine: "Do you hear it? The big wheel is turning! Come, {name}, let's go down. I want to see the crystals with you.",
    files: {
      ...base.files,
      [`${root}/tunnels/north/carts.txt`]: log("Carts from the north tunnel", 640), [`${root}/tunnels/north/people.txt`]: log("Who worked in the north tunnel", 510), [`${root}/tunnels/north/finds/stones.txt`]: log("Strange stones", 880), [`${root}/tunnels/north/finds/bones.txt`]: text("One very old bone. Perhaps a dragon, perhaps a cow."),
      [`${root}/tunnels/west/carts.txt`]: log("Carts from the west tunnel", 1080),
    },
    learn: {
      lines: ["Find what fills the mine, and pack it. We must not lose anything, so look into the archive before you delete the original."],
      recap: [
        { command: "df -h", meaning: "how full is each disk?" },
        { command: "du -sh *", meaning: "how big is everything here?" },
        { command: "sort -h", meaning: "sort sizes, the biggest last" },
        { command: "free -h", meaning: "how much memory is left?" },
        { command: "gzip", meaning: "make one file smaller" },
        { command: "gunzip", meaning: "bring it back" },
        { command: "file", meaning: "what kind of file is it?" },
        { command: "tar -tf", meaning: "list an archive" },
        { command: "tar -xzf", meaning: "take everything out" },
        { command: "tar -czf", meaning: "pack a directory" },
      ],
    },
    task: {
      startDirectory: `${root}/tunnels`,
      description: "1. Find the biggest tunnel.\n2. Pack it here into an archive with its name, such as `east.tar.gz`.\n3. Check the archive, and then delete the original directory.\n4. Show with `df -h` that the mine has room again.",
      discovery: "Half of the disk is free, and nothing is lost! The miners are coming back, {name}. Look, they are waving their helmets!",
      hints: ["Use `du -sh *`, `tar -czf`, `tar -tf` and `rm -r`, in this order. At the end, look at the disk.", "Type `tar -czf north.tar.gz north`, `tar -tf north.tar.gz`, `rm -r north`, and then `df -h`."],
      checks: [
        { type: "archive", path: `${root}/tunnels/north.tar.gz`, includes: ["north/carts.txt", "north/people.txt", "north/finds/stones.txt", "north/finds/bones.txt"] },
        { type: "missing", path: `${root}/tunnels/north` },
        ...["east", "south", "west"].map((name) => ({ type: "exists" as const, path: `${root}/tunnels/${name}/carts.txt`, kind: "file" as const })),
        { type: "output", includes: ["Use%", root] },
      ],
      solution: ["du -sh * | sort -h", "tar -czf north.tar.gz north", "tar -tf north.tar.gz", "rm -r north", "df -h"],
    },
    quiz: [],
  },
];
