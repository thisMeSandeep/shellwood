import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const files: Record<string, string> = {
  "/home/player/notes.txt": "Things to do: explore the village.\n",
  "/home/player/.diary.txt": "Day 1. I arrived in the village.\n",
  "/home/player/village/.old-map.txt": "An old map. The hall is marked with a cross.\n",
  "/home/player/village/market/apples.txt": "Red apples and green apples.\n",
  "/home/player/village/market/bread.txt": "Fresh bread every morning.\n",
  "/home/player/village/well/bucket.txt": "A wooden bucket on a rope.\n",
};

export const villageStages: Stage[] = [
  {
    id: "nav-pwd",
    title: "Where am I?",
    command: "pwd",
    kind: "normal",
    mapPosition: stagePositions["nav-pwd"],
    storyLine: "An explorer must always know the current location. Let's find yours.",
    plainPrompt: true,
    files,
    learn: {
      lines: [
        "Every terminal is always working inside one directory. A directory is the same thing as a folder.",
        "`pwd` means \"print working directory\". It shows the directory you are in now.",
        "The result is a path. `/home/player` means the `player` directory inside the `home` directory.",
      ],
      example: { command: "pwd", output: "/home/player" },
    },
    practice: {
      startDirectory: "/home/player",
      steps: [{ instruction: "Click the terminal below, type `pwd` and press Enter.", command: "pwd" }],
    },
    task: {
      startDirectory: "/home/player/village/well",
      description: "You have been moved to a different directory. Show its full path.",
      hints: ["You need the command that prints the working directory.", "Type `pwd` and press Enter."],
      checks: [{ type: "commandOutput", commandName: "pwd", includes: "/home/player/village/well" }],
      solution: ["pwd"],
    },
    quiz: [
      {
        id: "q1", question: "What does `pwd` show?",
        options: ["The directory you are in now", "The files in a directory", "Your password"], correctIndex: 0,
        explanation: "It prints the path of the current directory. It has nothing to do with passwords.",
      },
      {
        id: "q2", question: "`pwd` prints `/home/player/village`. Which directory are you in?",
        options: ["village", "home", "player"], correctIndex: 0,
        explanation: "The last name in the path is the directory you are in.",
      },
      {
        id: "q3", question: "What does `pwd` change?",
        options: ["Nothing", "The current directory", "The directory name"], correctIndex: 0,
        explanation: "It only prints information.",
      },
    ],
  },
  {
    id: "nav-ls",
    title: "Look around",
    command: "ls",
    kind: "normal",
    mapPosition: stagePositions["nav-ls"],
    storyLine: "Now look around you. Some things here are not easy to see.",
    files,
    learn: {
      lines: [
        "`ls` lists what is inside the current directory.",
        "A name that starts with a dot, such as `.old-map.txt`, is hidden. Plain `ls` does not show it.",
        "`ls -a` shows everything, including hidden names. The `-a` part is called an option. It changes how the command works.",
        "`ls -a` also shows `.` and `..`. They mean this directory and the one that contains it. You will use `..` soon.",
      ],
      example: { command: "ls", output: "notes.txt\nvillage" },
    },
    practice: {
      startDirectory: "/home/player",
      steps: [
        { instruction: "Your prompt now shows where you are. `~` is short for your home directory, `/home/player`. Run `ls`.", command: "ls" },
        { instruction: "Now run `ls -a`. Can you see a name that was missing before?", command: "ls -a" },
      ],
    },
    task: {
      startDirectory: "/home/player/village",
      description: "An old map is hidden in this directory. Make its name appear.",
      hints: ["Hidden names start with a dot, and plain `ls` does not show them.", "Type `ls -a`."],
      checks: [{ type: "commandOutput", commandName: "ls", includes: ".old-map.txt" }],
      solution: ["ls -a"],
    },
    quiz: [
      {
        id: "q1", question: "Which file is hidden?",
        options: ["`.config`", "`config.txt`", "`hidden.txt`"], correctIndex: 0,
        explanation: "Only a dot at the start of the name makes a file hidden.",
      },
      {
        id: "q2", question: "Which command also shows hidden files?",
        options: ["`ls -a`", "`ls`", "`pwd -a`"], correctIndex: 0,
        explanation: "The `-a` option tells `ls` to show all names.",
      },
      {
        id: "q3", question: "In `ls -a`, what is `-a`?",
        options: ["An option", "A file", "A directory"], correctIndex: 0,
        explanation: "Options change how a command works. They usually start with a dash.",
      },
    ],
  },
  {
    id: "nav-cd",
    title: "Start walking",
    command: "cd",
    kind: "normal",
    mapPosition: stagePositions["nav-cd"],
    storyLine: "You know what is here. Now it is time to walk.",
    files,
    learn: {
      lines: [
        "`cd` means \"change directory\". It moves you into another directory.",
        "`cd village` moves you into `village`, if it is inside your current directory.",
        "You can move through several directories at once by joining the names with `/`.",
        "`cd` prints nothing when it succeeds. Use `pwd` to see where you are.",
      ],
      example: { command: "cd village", output: "", endDirectory: "/home/player/village" },
    },
    practice: {
      startDirectory: "/home/player",
      steps: [
        { instruction: "Run `cd village` and watch your prompt change.", command: "cd village" },
        { instruction: "Now run `pwd` to see the full path.", command: "pwd" },
      ],
    },
    task: {
      startDirectory: "/home/player",
      description: "Go to the `market` directory. It is inside `village`.",
      hints: ["First move into `village`, then into `market`.", "Type `cd village/market`."],
      checks: [{ type: "currentDirectory", path: "/home/player/village/market" }],
      solution: ["cd village/market"],
    },
    quiz: [
      {
        id: "q1", question: "You run `cd village` and nothing is printed. What happened?",
        options: ["It worked", "It failed", "The directory is empty"], correctIndex: 0,
        explanation: "`cd` prints a message only when there is a problem.",
      },
      {
        id: "q2", question: "You are in `/home/player`. Where does `cd village/well` take you?",
        options: ["`/home/player/village/well`", "`/village/well`", "`/home/player/well`"], correctIndex: 0,
        explanation: "The path starts from your current directory because it does not begin with `/`.",
      },
      {
        id: "q3", question: "What does \"No such file or directory\" mean after `cd`?",
        options: ["That name does not exist there", "The directory is empty", "You are already there"], correctIndex: 0,
        explanation: "Check the spelling, then use `ls` to see the available names.",
      },
    ],
  },
  {
    id: "nav-parent",
    title: "The way back",
    command: "cd ..",
    kind: "normal",
    mapPosition: stagePositions["nav-parent"],
    storyLine: "Every explorer must also know the way back.",
    files,
    learn: {
      lines: [
        "The directory that contains your current directory is called its parent.",
        "`..` always means the parent directory, so `cd ..` moves you up one level.",
        "You can continue the path after it. `cd ../well` goes up one level and then into `well`.",
        "`cd` with nothing after it takes you to your home directory.",
      ],
      example: { command: "cd ..", output: "", endDirectory: "/home" },
    },
    practice: {
      startDirectory: "/home/player/village/market",
      steps: [
        { instruction: "You are in `market`. Run `cd ..` to go up one level.", command: "cd .." },
        { instruction: "Now run `pwd` to see where you are.", command: "pwd" },
      ],
    },
    task: {
      startDirectory: "/home/player/village/market",
      description: "Go to the `well` directory. It is next to `market`, inside `village`.",
      hints: ["Go up to `village` first. `well` is inside it.", "Type `cd ../well`."],
      checks: [{ type: "currentDirectory", path: "/home/player/village/well" }],
      solution: ["cd ../well"],
    },
    quiz: [
      {
        id: "q1", question: "You are in `/home/player/village`. Where does `cd ..` take you?",
        options: ["`/home/player`", "`/home`", "`/home/player/village`"], correctIndex: 0,
        explanation: "It moves up exactly one level.",
      },
      {
        id: "q2", question: "What does `..` mean?",
        options: ["The parent directory", "The home directory", "The current directory"], correctIndex: 0,
        explanation: "One dot means the current directory. Two dots mean its parent.",
      },
      {
        id: "q3", question: "Which command takes you home from any directory?",
        options: ["`cd`", "`cd ..`", "`pwd`"], correctIndex: 0,
        explanation: "With no path, `cd` goes to your home directory.",
      },
    ],
  },
  {
    id: "nav-letter",
    title: "The lost letter",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["nav-letter"],
    storyLine: "The village needs your help, {name}. An important letter is lost.",
    closingLine: "You found it. You can now find your way anywhere in this land. The Workshop will need you next.",
    files: {
      ...files,
      "/home/player/village/hall/chairs.txt": "Forty chairs, two of them broken.\n",
      "/home/player/village/hall/archive/records.txt": "Village records.\n",
      "/home/player/village/hall/archive/.letter.txt": "To the explorer: thank you for coming. The Workshop is in trouble. Please hurry.\n",
    },
    learn: {
      lines: ["A letter is hidden somewhere inside the village hall.", "Use everything you have learned to find it."],
      recap: [
        { command: "pwd", meaning: "show where you are" },
        { command: "ls", meaning: "list what is here" },
        { command: "ls -a", meaning: "list hidden names too" },
        { command: "cd name", meaning: "move into a directory" },
        { command: "cd ..", meaning: "move up one level" },
      ],
    },
    task: {
      startDirectory: "/home/player/village/market",
      description: "Find the hidden letter. Move into the directory that contains it, then make its name appear.",
      discovery: "Mira opens the letter and reads: \"To the explorer: thank you for coming. The Workshop is in trouble. Please hurry.\"",
      hints: ["The hall is inside `village`. Look for another directory inside it.", "Go to `../hall/archive`, then list hidden names."],
      checks: [
        { type: "currentDirectory", path: "/home/player/village/hall/archive" },
        { type: "commandOutput", commandName: "ls", includes: ".letter.txt" },
      ],
      solution: ["cd ../hall/archive", "ls -a"],
    },
    quiz: [],
  },
];
