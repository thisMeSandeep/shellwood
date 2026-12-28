import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/workshop";

const files: Record<string, string> = {
  [`${root}/tools/hammer.txt`]: "A good hammer.\n",
  [`${root}/tools/drill.txt`]: "A hand drill.\n",
  [`${root}/plans/bench.plan`]: "Plan for a bench.\n",
  [`${root}/paint/green-paint.txt`]: "Green paint.\n",
};

const messyFiles: Record<string, string> = {
  ...files,
  [`${root}/floor/saw.txt`]: "The best saw in the workshop.\n",
  [`${root}/floor/broken-chair.txt`]: "This chair has one leg.\n",
  [`${root}/floor/good-chair.txt`]: "A finished chair. Please keep it.\n",
};

export const workshopStages: Stage[] = [
  {
    id: "fs-mkdir",
    title: "Build a shelf",
    command: "mkdir",
    kind: "normal",
    mapPosition: stagePositions["fs-mkdir"],
    storyLine: "The carpenter cannot find anything, {name}. First, we need places to put things.",
    files,
    learn: {
      lines: [
        "`mkdir` means \"make directory\". `mkdir boxes` makes a new directory called `boxes`.",
        "You can make several at once: `mkdir red blue` makes two directories.",
        "`mkdir a/b` works only if `a` already exists. With `-p`, `mkdir -p a/b` makes both.",
        "`mkdir` prints nothing when it succeeds. Use `ls` to see the result.",
      ],
      example: { command: "mkdir boxes", output: "", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Make a directory with `mkdir boxes`.", command: "mkdir boxes" },
        { instruction: "Now run `ls` to see it.", command: "ls" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Make a directory called `shelves`, with a directory called `top` inside it.",
      hints: ["You can make them one after the other, or use the option that makes every missing directory.", "Type `mkdir -p shelves/top`."],
      checks: [{ type: "exists", path: `${root}/shelves/top`, kind: "directory" }],
      solution: ["mkdir -p shelves/top"],
    },
    quiz: [
      {
        id: "q1", question: "What does `mkdir plans` do?",
        options: ["It makes a directory called `plans`", "It moves you into `plans`", "It lists what is in `plans`"], correctIndex: 0,
        explanation: "`mkdir` only makes the directory. You stay where you are.",
      },
      {
        id: "q2", question: "There is no directory called `a`. Which command makes `a/b`?",
        options: ["`mkdir -p a/b`", "`mkdir a/b`", "`cd a/b`"], correctIndex: 0,
        explanation: "The `-p` option makes every directory that is missing on the way.",
      },
      {
        id: "q3", question: "What does \"File exists\" mean after `mkdir tools`?",
        options: ["That name is already used here", "The directory was made", "The directory is full"], correctIndex: 0,
        explanation: "Two things in the same directory cannot have the same name.",
      },
    ],
  },
  {
    id: "fs-touch",
    title: "Blank labels",
    command: "touch",
    kind: "normal",
    mapPosition: stagePositions["fs-touch"],
    storyLine: "The new shelves look good. Now they need labels.",
    files: { ...files, [`${root}/shelves/nails.txt`]: "" },
    learn: {
      lines: [
        "`touch note.txt` makes an empty file called `note.txt`.",
        "You can make several at once: `touch one.txt two.txt`.",
        "You can also give a path. `touch shelves/note.txt` makes the file inside `shelves`.",
        "`.txt` is only part of the name. It tells people what kind of file it is.",
      ],
      example: { command: "touch note.txt", output: "", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Make an empty file with `touch label.txt`.", command: "touch label.txt" },
        { instruction: "Now run `ls` to see it.", command: "ls" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Make two empty files inside `shelves`: `saws.txt` and `hammers.txt`.",
      hints: ["You can move into `shelves` first, or write `shelves/` before each name.", "Type `touch shelves/saws.txt shelves/hammers.txt`."],
      checks: [
        { type: "exists", path: `${root}/shelves/saws.txt`, kind: "file" },
        { type: "exists", path: `${root}/shelves/hammers.txt`, kind: "file" },
      ],
      solution: ["touch shelves/saws.txt shelves/hammers.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What is inside a new file made with `touch`?",
        options: ["Nothing", "Its own name", "Today's date"], correctIndex: 0,
        explanation: "`touch` makes an empty file.",
      },
      {
        id: "q2", question: "Which command makes a file, not a directory?",
        options: ["`touch box`", "`mkdir box`", "`cd box`"], correctIndex: 0,
        explanation: "`touch` makes files and `mkdir` makes directories.",
      },
      {
        id: "q3", question: "You are in `workshop`. Where does `touch shelves/a.txt` make the file?",
        options: ["Inside `shelves`", "Inside `workshop`", "In your home directory"], correctIndex: 0,
        explanation: "The part before the last `/` says which directory to use.",
      },
    ],
  },
  {
    id: "fs-nano",
    title: "Write on the label",
    command: "nano",
    kind: "normal",
    mapPosition: stagePositions["fs-nano"],
    storyLine: "Somebody painted this sign in a hurry. Hamsters? In a workshop? We need a way to change words.",
    files: { ...files, [`${root}/signs/shelf.txt`]: "Hamsters and saws\nPlease put everything back.\n" },
    learn: {
      lines: [
        "`touch` makes empty files. To write in a file, you need an editor. `nano` is a small one that works in the terminal.",
        "`nano note.txt` opens the file and fills the terminal. Move with the arrow keys, and type as usual. If there is no such file, `nano` makes it when you save.",
        "`Ctrl+O` saves. `nano` shows the name of the file, and `Enter` says yes. On a small screen, use the buttons.",
        "`Ctrl+X` leaves `nano`. If you did not save, it asks you first.",
      ],
      example: { command: "nano note.txt", output: "nano              note.txt\n\nBuy more nails.\n\n[ Wrote 1 line ]", directory: `${root}/signs` },
    },
    practice: {
      startDirectory: `${root}/signs`,
      steps: [
        { instruction: "Open a new file with `nano note.txt`. Type a few words. Save with `Ctrl+O` and `Enter`, and leave with `Ctrl+X`.", command: "nano note.txt", key: "Ctrl+X", edit: "Buy more nails.\n" },
        { instruction: "Open it again with `nano note.txt`. Your words are still there! Leave with `Ctrl+X`.", command: "nano note.txt", key: "Ctrl+X" },
      ],
    },
    task: {
      startDirectory: `${root}/signs`,
      description: "The sign in `shelf.txt` says `Hamsters and saws`. Change the wrong word to `Hammers`, and keep everything else.",
      discovery: "\"Hammers and saws.\" Much better. The hamsters can sleep somewhere else.",
      hints: ["Open the file in the editor, change the word, and save before you leave.", "Type `nano shelf.txt`. Change the word, press `Ctrl+O` and `Enter`, and then `Ctrl+X`."],
      checks: [{ type: "file", path: `${root}/signs/shelf.txt`, exactly: "Hammers and saws\nPlease put everything back." }],
      solution: ["nano shelf.txt", { edit: "Hammers and saws\nPlease put everything back.\n" }],
    },
    quiz: [
      {
        id: "q1", question: "What is `nano`?",
        options: ["A program for changing the text in a file", "A command that deletes small files", "A very small directory"], correctIndex: 0,
        explanation: "`nano` is a text editor. It works inside the terminal.",
      },
      {
        id: "q2", question: "Which keys save the file in `nano`?",
        options: ["`Ctrl+O`", "`Ctrl+X`", "The arrow keys"], correctIndex: 0,
        explanation: "The O is for \"write out\". `Ctrl+X` is for \"exit\".",
      },
      {
        id: "q3", question: "You changed a file, and press `Ctrl+X` without saving. What happens?",
        options: ["`nano` asks if you want to save", "Your changes are lost at once", "The file is deleted"], correctIndex: 0,
        explanation: "`nano` never throws your changes away without asking.",
      },
    ],
  },
  {
    id: "fs-cp",
    title: "Make a copy",
    command: "cp",
    kind: "normal",
    mapPosition: stagePositions["fs-cp"],
    storyLine: "The carpenter has a job in another town, but the tools must also stay here.",
    files,
    learn: {
      lines: [
        "`cp` means \"copy\". Write what to copy first, and then where: `cp old.txt new.txt`.",
        "If the second name is a directory, the copy goes inside it: `cp old.txt tools/`.",
        "To copy a directory and everything in it, add `-r`: `cp -r tools more-tools`.",
        "The original always stays where it was.",
      ],
      example: { command: "cp old.txt new.txt", output: "", directory: root },
    },
    practice: {
      startDirectory: `${root}/plans`,
      steps: [
        { instruction: "You are in `plans`. Run `cp bench.plan table.plan`.", command: "cp bench.plan table.plan" },
        { instruction: "Now run `ls`. You should see both files.", command: "ls" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Copy the whole `tools` directory. Call the copy `tools-backup`, and leave the original in place.",
      hints: ["A directory needs an option that also copies everything inside it.", "Type `cp -r tools tools-backup`."],
      checks: [
        { type: "exists", path: `${root}/tools-backup/hammer.txt`, kind: "file" },
        { type: "exists", path: `${root}/tools-backup/drill.txt`, kind: "file" },
        { type: "exists", path: `${root}/tools/hammer.txt`, kind: "file" },
        { type: "exists", path: `${root}/tools/drill.txt`, kind: "file" },
      ],
      solution: ["cp -r tools tools-backup"],
    },
    quiz: [
      {
        id: "q1", question: "After `cp a.txt b.txt`, which files are there?",
        options: ["Both `a.txt` and `b.txt`", "Only `a.txt`", "Only `b.txt`"], correctIndex: 0,
        explanation: "`cp` leaves the original and makes a second file.",
      },
      {
        id: "q2", question: "`tools` is a directory. What does `cp a.txt tools/` do?",
        options: ["It puts a copy inside `tools`", "It replaces `tools`", "It renames `a.txt`"], correctIndex: 0,
        explanation: "When the second name is a directory, the copy goes inside it and keeps its name.",
      },
      {
        id: "q3", question: "Why does `cp tools new-tools` fail?",
        options: ["Copying a directory needs `-r`", "`tools` is empty", "`new-tools` does not exist"], correctIndex: 0,
        explanation: "Without `-r`, `cp` copies only files.",
      },
    ],
  },
  {
    id: "fs-mv",
    title: "Move and rename",
    command: "mv",
    kind: "normal",
    mapPosition: stagePositions["fs-mv"],
    storyLine: "Someone left the best saw on the floor. It belongs with the other tools.",
    files: {
      ...messyFiles,
      [`${root}/paint/brown-pant.txt`]: "Brown paint.\n",
      [`${root}/floor/brush.txt`]: "A paint brush.\n",
      [`${root}/tools/scrwe.txt`]: "A box of screws.\n",
    },
    learn: {
      lines: [
        "`mv` means \"move\". `mv saw.txt tools/` moves the file into `tools`.",
        "`mv` also renames. `mv old.txt new.txt` gives the file a new name.",
        "Both work on directories too, and you do not need `-r`.",
        "If the new name is already used by a file, `mv` replaces that file. Check with `ls` first.",
      ],
      example: { command: "mv old.txt new.txt", output: "", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Move the brush: `mv floor/brush.txt paint/`.", command: "mv floor/brush.txt paint/" },
        { instruction: "Now correct a name: `mv tools/scrwe.txt tools/screw.txt`.", command: "mv tools/scrwe.txt tools/screw.txt" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Put `floor/saw.txt` into `tools`. Then correct a name in `paint`: `brown-pant.txt` should be `brown-paint.txt`.",
      hints: ["You need the same command twice: once to move, and once to rename.", "Type `mv floor/saw.txt tools/`, then `mv paint/brown-pant.txt paint/brown-paint.txt`."],
      checks: [
        { type: "exists", path: `${root}/tools/saw.txt`, kind: "file" },
        { type: "missing", path: `${root}/floor/saw.txt` },
        { type: "exists", path: `${root}/paint/brown-paint.txt`, kind: "file" },
        { type: "missing", path: `${root}/paint/brown-pant.txt` },
      ],
      solution: ["mv floor/saw.txt tools/", "mv paint/brown-pant.txt paint/brown-paint.txt"],
    },
    quiz: [
      {
        id: "q1", question: "After `mv a.txt b.txt`, which files are there?",
        options: ["Only `b.txt`", "Only `a.txt`", "Both `a.txt` and `b.txt`"], correctIndex: 0,
        explanation: "`mv` gives the file a new name. It does not make a copy.",
      },
      {
        id: "q2", question: "How do you rename `plan.txt` to `chair.txt`?",
        options: ["`mv plan.txt chair.txt`", "`cp plan.txt chair.txt`", "`touch chair.txt`"], correctIndex: 0,
        explanation: "Linux uses `mv` to rename. `cp` would leave the old file too.",
      },
      {
        id: "q3", question: "`tools` is a directory. What does `mv saw.txt tools/` do?",
        options: ["It moves the file into `tools`", "It renames the file to `tools`", "It deletes the file"], correctIndex: 0,
        explanation: "When the second name is a directory, the file moves inside it and keeps its name.",
      },
    ],
  },
  {
    id: "fs-rm",
    title: "Clear the floor",
    command: "rm",
    kind: "normal",
    mapPosition: stagePositions["fs-rm"],
    storyLine: "Now for the rubbish. Be careful here, because not everything on the floor is rubbish.",
    files: {
      ...messyFiles,
      [`${root}/floor/dust.txt`]: "Dust.\n",
      [`${root}/old-boxes/box-1.txt`]: "An empty box.\n",
      [`${root}/old-boxes/box-2.txt`]: "Another empty box.\n",
    },
    learn: {
      lines: [
        "`rm` means \"remove\". `rm dust.txt` deletes the file.",
        "There is no recycle bin. A file deleted with `rm` is gone, so read the command again before you press Enter.",
        "`rmdir box` deletes a directory, but only if it is empty.",
        "`rm -r box` deletes a directory and everything in it.",
      ],
      example: { command: "rm dust.txt", output: "", directory: `${root}/floor` },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Delete the dust: `rm floor/dust.txt`.", command: "rm floor/dust.txt" },
        { instruction: "Now run `ls floor` to check what is left.", command: "ls floor" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Delete `floor/broken-chair.txt` and the whole `old-boxes` directory. Keep `good-chair.txt`. If you delete the wrong thing, press Reset files.",
      hints: ["One command deletes a file. A directory with files in it needs an option.", "Type `rm floor/broken-chair.txt`, then `rm -r old-boxes`."],
      checks: [
        { type: "missing", path: `${root}/floor/broken-chair.txt` },
        { type: "missing", path: `${root}/old-boxes` },
        { type: "exists", path: `${root}/floor/good-chair.txt`, kind: "file" },
      ],
      solution: ["rm floor/broken-chair.txt", "rm -r old-boxes"],
    },
    quiz: [
      {
        id: "q1", question: "You delete a file with `rm`. How do you get it back?",
        options: ["You cannot", "Open the recycle bin", "Run `rm` again"], correctIndex: 0,
        explanation: "`rm` deletes at once. Only a copy that you made earlier can help.",
      },
      {
        id: "q2", question: "`box` has files in it. Which command deletes it?",
        options: ["`rm -r box`", "`rmdir box`", "`rm box`"], correctIndex: 0,
        explanation: "`rmdir` works only on empty directories, and `rm` needs `-r` for a directory.",
      },
      {
        id: "q3", question: "Why can `rmdir` be safer than `rm -r`?",
        options: ["It refuses if the directory is not empty", "It makes a copy first", "It asks for your password"], correctIndex: 0,
        explanation: "With `rmdir` you can never delete files by mistake.",
      },
    ],
  },
  {
    id: "fs-many",
    title: "Many at once",
    command: "*",
    kind: "normal",
    mapPosition: stagePositions["fs-many"],
    storyLine: "The wind has blown the plans all over the floor. Picking them up one by one is slow.",
    files: {
      ...messyFiles,
      [`${root}/floor/chair.plan`]: "Plan for a chair.\n",
      [`${root}/floor/table.plan`]: "Plan for a table.\n",
      [`${root}/floor/door.plan`]: "Plan for a door.\n",
    },
    learn: {
      lines: [
        "`*` means \"any text\". `*.txt` matches every name that ends in `.txt`.",
        "`chair*` matches every name that starts with `chair`.",
        "The shell replaces the pattern with the matching names, so it works with `ls`, `cp`, `mv` and `rm`.",
        "Before you use a pattern with `rm`, try it with `ls`. Then you know what it matches.",
      ],
      example: { command: "ls *.txt", output: "broken-chair.txt\ngood-chair.txt\nsaw.txt", directory: `${root}/floor` },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "List only the plans: `ls floor/*.plan`.", command: "ls floor/*.plan" },
        { instruction: "Now list every name that starts with g: `ls floor/g*`.", command: "ls floor/g*" },
      ],
    },
    task: {
      startDirectory: root,
      description: "Move every file that ends in `.plan` from `floor` to `plans`. Leave the other files on the floor.",
      hints: ["Use `mv` with a pattern that matches every plan.", "Type `mv floor/*.plan plans/`."],
      checks: [
        ...["chair", "table", "door"].flatMap((name) => [
          { type: "exists" as const, path: `${root}/plans/${name}.plan`, kind: "file" as const },
          { type: "missing" as const, path: `${root}/floor/${name}.plan` },
        ]),
        { type: "exists", path: `${root}/floor/good-chair.txt`, kind: "file" },
        { type: "exists", path: `${root}/floor/saw.txt`, kind: "file" },
      ],
      solution: ["mv floor/*.plan plans/"],
    },
    quiz: [
      {
        id: "q1", question: "Which names does `*.txt` match?",
        options: ["Every name that ends in `.txt`", "Every name that starts with `.txt`", "Only a file called `*.txt`"], correctIndex: 0,
        explanation: "`*` stands for any text, and `.txt` must come at the end.",
      },
      {
        id: "q2", question: "Which pattern matches `chair-1.txt` and `chair-2.txt`, but not `table.txt`?",
        options: ["`chair*`", "`*.txt`", "`*`"], correctIndex: 0,
        explanation: "The name must start with `chair`, and anything can follow.",
      },
      {
        id: "q3", question: "What is a good habit before `rm *.txt`?",
        options: ["Run `ls *.txt` first", "Run `cd` first", "Run `touch *.txt` first"], correctIndex: 0,
        explanation: "`ls` shows exactly which files the pattern matches, and deletes nothing.",
      },
    ],
  },
  {
    id: "fs-tidy",
    title: "The tidy workshop",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["fs-tidy"],
    storyLine: "The carpenter opens again today, {name}. Let's finish the work.",
    closingLine: "Everything is in its place. You can now make, copy, move and delete anything. The Library will need you next.",
    files: {
      ...files,
      [`${root}/floor/good-chair.txt`]: "A finished chair.\n",
      [`${root}/floor/chair.plan`]: "Plan for a chair.\n",
      [`${root}/floor/table.plan`]: "Plan for a table.\n",
      [`${root}/floor/door.plan`]: "Plan for a door.\n",
      [`${root}/rubbish/dust.txt`]: "Dust.\n",
      [`${root}/rubbish/bent-nail.txt`]: "A bent nail.\n",
    },
    learn: {
      lines: ["Four jobs are left. Do job 1 before job 3, so that the copy has every plan.", "Use `ls` often. The `Tab` key finishes a long name for you, and the Up arrow brings back earlier commands.", "`clear` empties the terminal, and `cd -` takes you back to the directory you were in before."],
      recap: [
        { command: "mkdir", meaning: "make a directory" },
        { command: "touch", meaning: "make an empty file" },
        { command: "nano", meaning: "change the text in a file" },
        { command: "cp", meaning: "copy, with -r for a directory" },
        { command: "mv", meaning: "move or rename" },
        { command: "rm", meaning: "delete, with -r for a directory" },
        { command: "*", meaning: "match many names" },
      ],
    },
    task: {
      startDirectory: root,
      description: "1. Move every `.plan` file from `floor` to `plans`.\n2. Make a directory called `finished`. Move `floor/good-chair.txt` into it and call it `chair.txt`.\n3. Copy the whole `plans` directory to `plans-backup`.\n4. Delete the `rubbish` directory.",
      discovery: "The carpenter comes in, looks around and smiles. Every tool is where it should be.",
      hints: ["In job 2, one `mv` can move and rename at the same time. Directories need `-r` in jobs 3 and 4.", "Type `mv floor/*.plan plans/`, `mkdir finished`, `mv floor/good-chair.txt finished/chair.txt`, `cp -r plans plans-backup` and `rm -r rubbish`."],
      checks: [
        ...["chair", "table", "door"].flatMap((name) => [
          { type: "exists" as const, path: `${root}/plans/${name}.plan`, kind: "file" as const },
          { type: "missing" as const, path: `${root}/floor/${name}.plan` },
          { type: "exists" as const, path: `${root}/plans-backup/${name}.plan`, kind: "file" as const },
        ]),
        { type: "exists", path: `${root}/finished/chair.txt`, kind: "file" },
        { type: "missing", path: `${root}/floor/good-chair.txt` },
        { type: "missing", path: `${root}/rubbish` },
      ],
      solution: ["mv floor/*.plan plans/", "mkdir finished", "mv floor/good-chair.txt finished/chair.txt", "cp -r plans plans-backup", "rm -r rubbish"],
    },
    quiz: [],
  },
];
