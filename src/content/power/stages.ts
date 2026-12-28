import type { Program } from "../../shell/processes.ts";
import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/power";

const text = (...lines: string[]) => `${lines.join("\n")}\n`;
const script = (...lines: string[]) => text("#!/bin/bash", ...lines);
const forever = (words: string, seconds = 1) => script("while true; do", `  echo "${words}"`, `  sleep ${seconds}`, "done");

const files: Record<string, string> = {
  [`${root}/control/notes.txt`]: text("Every machine has a number. Look before you press anything."),
  [`${root}/meters/today.txt`]: text("Too much power since breakfast. Nobody knows why."),
  [`${root}/tests/fan.sh`]: forever("Whoosh! The fan is turning."),
  [`${root}/tests/test-lamp.sh`]: script("echo \"Testing the lamp...\"", "sleep 2", "echo \"The lamp is good.\""),
  [`${root}/tests/test-pump.sh`]: script("echo \"Testing the pump...\"", "sleep 2", "echo \"The pump is good.\""),
  [`${root}/tests/test-bell.sh`]: forever("Ding! Testing the bell..."),
  [`${root}/windmills/test-mill.sh`]: script("echo \"The small test mill is turning.\"", "sleep infinity"),
  [`${root}/windmills/north-mill.sh`]: script("echo \"The north windmill is turning.\"", "sleep infinity"),
  [`${root}/windmills/south-mill.sh`]: script("echo \"The south windmill is turning.\"", "sleep infinity"),
  [`${root}/boiler/rules.txt`]: text("Never sit on the boiler.", "Ask politely first."),
  [`${root}/hall/generator.sh`]: script("echo \"The generator is running.\"", "sleep infinity"),
};

const locks = Object.fromEntries(Object.keys(files).filter((path) => path.endsWith(".sh")).map((path) => [path, "player:helpers rwxr-xr-x"]));

const machines = {
  [`${root}/tests/fan.sh`]: { says: ["Whoosh! The fan is turning."], cpu: 2.1 },
  [`${root}/tests/test-lamp.sh`]: { says: ["Testing the lamp..."], once: true, lasts: 2, last: "The lamp is good.", cpu: 1.2 },
  [`${root}/tests/test-pump.sh`]: { says: ["Testing the pump..."], once: true, lasts: 2, last: "The pump is good.", cpu: 1.4 },
  [`${root}/tests/test-bell.sh`]: { says: ["Ding! Testing the bell..."], cpu: 3.3 },
  [`${root}/windmills/test-mill.sh`]: { says: ["The small test mill is turning."], once: true, cpu: 1.5 },
  [`${root}/windmills/north-mill.sh`]: { says: ["The north windmill is turning."], once: true, cpu: 2.4 },
  [`${root}/windmills/south-mill.sh`]: { says: ["The south windmill is turning."], once: true, cpu: 2.6 },
  [`${root}/hall/generator.sh`]: { says: ["The generator is running."], once: true, cpu: 6.5 },
};

const town: Program[] = [
  { pid: 212, user: "root", name: "street-lights", cpu: 1.2, memory: 0.5 },
  { pid: 287, user: "rosa", name: "bread-oven", cpu: 3.1, memory: 1.0 },
  { pid: 305, user: "root", name: "water-pump", cpu: 4.0, memory: 0.8 },
  { pid: 318, user: "iris", name: "music-box", cpu: 0.9, memory: 0.4 },
];

const base = { files, locks };

export const powerStages: Stage[] = [
  {
    ...base,
    id: "pow-ps",
    title: "What is running?",
    command: "ps",
    kind: "normal",
    mapPosition: stagePositions["pow-ps"],
    storyLine: "Welcome to the Power Station, {name}. Some machines here will not stop, and the lamps are flickering in every street. First, let's see what is running.",
    programs: { running: town, machines },
    learn: {
      lines: [
        "A program that is running is called a process. Every process has its own number, the PID.",
        "`ps` prints the processes of your own terminal. `bash` is the shell itself, which reads your commands.",
        "`ps aux` prints all processes of all users. `USER` is the owner, and `COMMAND` is the name of the program.",
        "The list can be long, so you can search in it with a pipe: `ps aux | grep oven`.",
      ],
      example: { command: "ps", output: "    PID TTY          TIME CMD\n    640 pts/0    00:00:00 bash\n    647 pts/0    00:00:00 ps", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at the processes of your own terminal: `ps`.", command: "ps" },
        { instruction: "Now look at every process: `ps aux`. The numbers under `PID` are important.", command: "ps aux" },
        { instruction: "Find only the oven: `ps aux | grep oven`.", command: "ps aux | grep oven" },
      ],
    },
    task: {
      startDirectory: `${root}/control`,
      description: "The control board needs the PID of `water-pump`. Find it, and write only this number into the file `pump.txt`.",
      discovery: "The board knows the pump now. One light after another comes on!",
      hints: ["Find the pump with `ps aux`. The PID is the second word of its line. Then use `echo` and `>`, as in the Factory.", "Type `ps aux | grep water`, then `echo 305 > pump.txt`."],
      checks: [{ type: "file", path: `${root}/control/pump.txt`, exactly: "305" }],
      solution: ["ps aux | grep water", "echo 305 > pump.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What is a process?",
        options: ["A program that is running", "A file with commands in it", "A user of the computer"], correctIndex: 0,
        explanation: "A script in a file is not a process yet. It becomes one when you run it.",
      },
      {
        id: "q2", question: "What is a PID?",
        options: ["The number of one process", "The time when a program started", "The password of a program"], correctIndex: 0,
        explanation: "Two processes never have the same PID at the same time, so the number is always clear.",
      },
      {
        id: "q3", question: "You want to see the processes of all users. What do you type?",
        options: ["`ps aux`", "`ps`", "`ls -a`"], correctIndex: 0,
        explanation: "`ps` alone prints only the processes of your own terminal.",
      },
    ],
  },
  {
    ...base,
    id: "pow-top",
    title: "Watch the power",
    command: "top",
    kind: "normal",
    mapPosition: stagePositions["pow-top"],
    storyLine: "Look at this meter! Some machine is taking nearly all the power. Let's find out which one.",
    programs: { machines, running: [...town, { pid: 351, user: "player", name: "popcorn-maker", cpu: 86.4, memory: 2.1 }, { pid: 367, user: "iris", name: "photo-album", cpu: 1.8, memory: 41.5 }] },
    learn: {
      lines: [
        "`ps` shows one moment, like a photo. `top` is like a window: it stays open, and its numbers change.",
        "`%CPU` shows how much processor time a process uses. The processor does the work of the computer.",
        "`%MEM` shows how much memory it uses. A program can use much memory and still do very little work.",
        "The busiest process is always at the top of the list. That is where the name comes from.",
        "While `top` is open, you cannot type commands. Press `q` to leave.",
      ],
      example: { command: "pgrep -l music", output: "318 music-box", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Open the window: `top`. Watch the numbers for a moment, and then press `q` to leave.", command: "top", key: "q" },
        { instruction: "`ps aux` has the same two columns. Look at one line: `ps aux | grep photo`.", command: "ps aux | grep photo" },
      ],
    },
    task: {
      startDirectory: `${root}/meters`,
      description: "Which machine uses the most processor time? Write its name into the file `report.txt`.",
      discovery: "A popcorn maker! It was making popcorn for the whole island, and nobody was eating it.",
      hints: ["Open `top` and look at the first line of the list. Be careful: look at `%CPU`, not at `%MEM`. Press `q` before you write.", "Type `top`, press `q`, then type `echo popcorn-maker > report.txt`."],
      checks: [{ type: "file", path: `${root}/meters/report.txt`, exactly: "popcorn-maker" }],
      solution: ["top", "q", "echo popcorn-maker > report.txt"],
    },
    quiz: [
      {
        id: "q1", question: "How do you leave `top`?",
        options: ["Press `q`", "Type `exit`", "Close the computer"], correctIndex: 0,
        explanation: "`q` is for quit. It also works in many other programs, such as `less`.",
      },
      {
        id: "q2", question: "Which process is first in the list of `top`?",
        options: ["The one that uses the most processor time", "The one that started first", "The one with the shortest name"], correctIndex: 0,
        explanation: "The busiest process comes first, so you find a problem quickly.",
      },
      {
        id: "q3", question: "A process has 2.0 under `%CPU` and 60.0 under `%MEM`. What does this mean?",
        options: ["It uses much memory, but does little work now", "It works very hard, but uses little memory", "It is 60 minutes old"], correctIndex: 0,
        explanation: "Processor time and memory are two different things. A program can use much of one and little of the other.",
      },
    ],
  },
  {
    ...base,
    id: "pow-stop",
    title: "Stop it now",
    command: "Ctrl+C",
    kind: "normal",
    mapPosition: stagePositions["pow-stop"],
    storyLine: "Ding, ding, ding! That bell has been ringing since Tuesday. Someone started a test, and it never ended.",
    programs: { running: town, machines },
    learn: {
      lines: [
        "Some programs end by themselves. Others run until somebody stops them.",
        "While a program runs in front of you, the terminal waits for it. You do not get a new prompt.",
        "Hold the `Ctrl` key and press `C`. This stops the program in front of you, and the prompt comes back.",
        "In most programs `Ctrl+C` means copy, but in a terminal it means stop. The terminal shows it as `^C`.",
      ],
      example: { command: "cat tests/test-bell.sh", output: "#!/bin/bash\nwhile true; do\n  echo \"Ding! Testing the bell...\"\n  sleep 1\ndone", directory: root },
    },
    practice: {
      startDirectory: `${root}/tests`,
      steps: [
        { instruction: "Start the fan: `./fan.sh`. It never ends, so stop it with `Ctrl+C`.", command: "./fan.sh", key: "Ctrl+C" },
        { instruction: "Now run a test that ends by itself: `./test-lamp.sh`. Wait until the prompt comes back.", command: "./test-lamp.sh" },
      ],
    },
    task: {
      startDirectory: `${root}/tests`,
      description: "Three scripts here have a name that starts with `test`. Two of them end by themselves, and one never ends. Run them, find that one, and stop it.",
      discovery: "Finally, silence! Even the birds look happy.",
      hints: ["Run each test and wait about three seconds. If the prompt does not come back, press `Ctrl+C`.", "Type `./test-bell.sh`, and then press `Ctrl+C`."],
      checks: [{ type: "key", key: "Ctrl+C", program: "test-bell.sh" }],
      solution: ["./test-lamp.sh", "./test-bell.sh", "Ctrl+C"],
    },
    quiz: [
      {
        id: "q1", question: "What does `Ctrl+C` do in a terminal?",
        options: ["It stops the program in front", "It copies the last line", "It clears the screen"], correctIndex: 0,
        explanation: "In other programs it copies text, but in a terminal it stops what is running.",
      },
      {
        id: "q2", question: "You ran a command, and no new prompt comes. What is probably true?",
        options: ["The command is still running", "The command was deleted", "The computer is off"], correctIndex: 0,
        explanation: "The terminal waits until the program in front ends. Wait a little, or stop it.",
      },
      {
        id: "q3", question: "What does `^C` on the screen mean?",
        options: ["Somebody pressed `Ctrl+C`", "The file name was wrong", "The program needs more time"], correctIndex: 0,
        explanation: "The sign `^` is a short way to write the `Ctrl` key.",
      },
    ],
  },
  {
    ...base,
    id: "pow-jobs",
    title: "Work in the background",
    command: "&, jobs, fg, bg",
    kind: "normal",
    mapPosition: stagePositions["pow-jobs"],
    storyLine: "The windmills are standing still. We need two at the same time, {name}, but a windmill never ends, and we have only one terminal.",
    programs: { running: town, machines },
    learn: {
      lines: [
        "Write `&` at the end of a command, and it runs in the background: `./test-mill.sh &`. The prompt comes back at once.",
        "The shell answers with something like `[1] 647`. The first number is the job, and the second is the PID.",
        "`jobs` prints everything that you started in this terminal.",
        "`fg` brings a job to the front again. `Ctrl+Z` pauses the program in front, and gives you the prompt back.",
        "A paused job does nothing. `bg` lets it continue in the background. `fg` is for foreground, and `bg` is for background.",
        "If there are many jobs, say which one you mean: `fg %2`.",
      ],
      example: { command: "cat windmills/test-mill.sh", output: "#!/bin/bash\necho \"The small test mill is turning.\"\nsleep infinity", directory: root },
    },
    practice: {
      startDirectory: `${root}/windmills`,
      steps: [
        { instruction: "Start the test mill in the background: `./test-mill.sh &`.", command: "./test-mill.sh &" },
        { instruction: "Look at your jobs: `jobs`.", command: "jobs" },
        { instruction: "Bring the mill to the front: `fg`. Then pause it with `Ctrl+Z`.", command: "fg", key: "Ctrl+Z" },
        { instruction: "It is paused now. Let it continue in the background: `bg`.", command: "bg" },
      ],
    },
    task: {
      startDirectory: `${root}/windmills`,
      description: "Start `north-mill.sh` and `south-mill.sh`. Both must run in the background at the same time. Then print the list of your jobs.",
      discovery: "Look, both windmills are turning, and your hands are free!",
      hints: ["Start each script with `./`, and write one more sign at the end of the line. If a mill is in front, press `Ctrl+Z` and type `bg`.", "Type `./north-mill.sh &`, then `./south-mill.sh &`, then `jobs`."],
      checks: [
        { type: "process", name: "north-mill.sh", running: true, background: true },
        { type: "process", name: "south-mill.sh", running: true, background: true },
        { type: "output", includes: ["north-mill.sh", "south-mill.sh"] },
      ],
      solution: ["./north-mill.sh &", "./south-mill.sh &", "jobs"],
    },
    quiz: [
      {
        id: "q1", question: "What does the `&` at the end of a command do?",
        options: ["It runs the command in the background", "It runs the command two times", "It stops the command"], correctIndex: 0,
        explanation: "The program keeps running, and you can type the next command at once.",
      },
      {
        id: "q2", question: "You press `Ctrl+Z`. What happens to the program in front?",
        options: ["It is paused", "It ends", "It becomes faster"], correctIndex: 0,
        explanation: "The program is still there, but it does nothing. `Ctrl+C` would end it.",
      },
      {
        id: "q3", question: "A job is `Stopped` in the list of `jobs`. How does it continue in the background?",
        options: ["`bg`", "`jobs`", "`ps`"], correctIndex: 0,
        explanation: "`bg` lets it continue in the background, and `fg` lets it continue in front of you.",
      },
    ],
  },
  {
    ...base,
    id: "pow-kill",
    title: "Send a stop signal",
    command: "kill",
    kind: "normal",
    mapPosition: stagePositions["pow-kill"],
    storyLine: "Cover your ears, {name}! The steam whistle will not stop, and it runs in no terminal, so `Ctrl+C` cannot help us.",
    programs: { machines, running: [...town, { pid: 402, user: "player", name: "toaster", cpu: 8.5, memory: 0.6 }, { pid: 417, user: "player", name: "steam-whistle", cpu: 22.7, memory: 1.3, stubborn: true }] },
    learn: {
      lines: [
        "`kill` sends a signal to a process. You tell it the PID: `kill 402`.",
        "The name sounds hard, but a normal `kill` is polite. It asks the program to end, so the program can save its work first.",
        "You can stop only your own processes. For those of other users you need `sudo`, and a very good reason.",
        "Some programs do not listen. `kill -9 402` forces the process to end at once.",
        "With `-9` the program cannot save anything. So always ask politely first, and look at the list again.",
      ],
      example: { command: "pgrep -l toaster", output: "402 toaster", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Find the toaster and its PID: `ps aux`.", command: "ps aux" },
        { instruction: "Ask it to end: `kill 402`.", command: "kill 402" },
        { instruction: "Is it gone? Look again: `ps aux`.", command: "ps aux" },
        { instruction: "Now try the water pump: `kill 305`. It belongs to `root`, so this will not work. That is a good thing!", command: "kill 305", fails: true },
      ],
    },
    task: {
      startDirectory: `${root}/boiler`,
      description: "Stop `steam-whistle`. Ask it politely first, and look if it is gone. If it does not listen, force it.",
      discovery: "Pfff... The whistle is quiet, and the boiler is as calm as a cat.",
      hints: ["Find the PID with `ps aux`. After a polite `kill`, look at the list again. The whistle does not listen, so you need the stronger signal.", "Type `kill 417`, and then `kill -9 417`."],
      checks: [
        { type: "process", name: "steam-whistle", running: false },
        { type: "process", name: "street-lights", running: true },
      ],
      solution: ["ps aux | grep whistle", "kill 417", "ps aux", "kill -9 417"],
    },
    quiz: [
      {
        id: "q1", question: "What does `kill 402` do?",
        options: ["It asks process 402 to end", "It deletes a file with the name 402", "It stops 402 processes"], correctIndex: 0,
        explanation: "The number is a PID. The program gets a signal and can finish its work.",
      },
      {
        id: "q2", question: "When do you use `kill -9`?",
        options: ["Only when a normal `kill` does not help", "Always, because it is faster", "To start a program again"], correctIndex: 0,
        explanation: "`-9` gives the program no time to save its work, so it is the last thing to try.",
      },
      {
        id: "q3", question: "You see `Operation not permitted` after `kill 305`. Why?",
        options: ["The process belongs to another user", "The process has already ended", "The number is too high"], correctIndex: 0,
        explanation: "You can stop only your own processes. This protects the work of other people.",
      },
    ],
  },
  {
    ...base,
    id: "pow-env",
    title: "What every program knows",
    command: "env, export",
    kind: "normal",
    mapPosition: stagePositions["pow-env"],
    storyLine: "The big signal lamp works, but it does not know which color to show. We must tell it, {name}.",
    files: {
      ...files,
      [`${root}/signals/signal.sh`]: script("# The lamp reads its color from the variable COLOR", "if [ -z \"$COLOR\" ]; then", "  echo \"Which COLOR? The signal lamp stays dark.\"", "else", "  echo \"The signal lamp shines $COLOR.\"", "fi"),
    },
    locks: { ...locks, [`${root}/signals/signal.sh`]: "player:helpers rwxr-xr-x" },
    learn: {
      lines: [
        "A variable is a name with a value. `SIZE=big` makes one. Do not put spaces around the `=`.",
        "A `$` in front of the name gives you the value: `echo $SIZE` prints `big`.",
        "Some variables are always there. `$HOME` is your home directory, and `$USER` is your name.",
        "`$PATH` is a list of directories where the shell looks for commands. Yours is not one of them, so your own scripts need `./` in front.",
        "A new variable stays inside the shell. After `export SIZE`, every program that you start can read it too.",
        "`env` prints all variables that programs can read. `export SIZE=big` makes a variable and exports it at once.",
      ],
      example: { command: "echo $HOME", output: "/home/player", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Look at a variable that is always there: `echo $PATH`.", command: "echo $PATH" },
        { instruction: "Make your own: `SIZE=big`.", command: "SIZE=big" },
        { instruction: "The shell knows it. Try `echo $SIZE`.", command: "echo $SIZE" },
        { instruction: "Can programs read it too? Look with `env | grep SIZE`. Nothing!", command: "env | grep SIZE", fails: true },
        { instruction: "Give it to all programs: `export SIZE`.", command: "export SIZE" },
        { instruction: "Now look again: `env | grep SIZE`.", command: "env | grep SIZE" },
      ],
    },
    task: {
      startDirectory: `${root}/signals`,
      description: "The program `signal.sh` reads the variable `COLOR`. Make the signal lamp shine `green`.",
      discovery: "Green! Everybody on the hill can see it: the power station is safe.",
      hints: ["The program must be able to read the variable, so a normal variable is not enough. Then start the program.", "Type `export COLOR=green`, and then `./signal.sh`."],
      checks: [{ type: "output", exactly: "The signal lamp shines green." }],
      solution: ["export COLOR=green", "./signal.sh"],
    },
    quiz: [
      {
        id: "q1", question: "How do you print the value of the variable `CITY`?",
        options: ["`echo $CITY`", "`echo CITY`", "`cat CITY`"], correctIndex: 0,
        explanation: "Without the `$`, `echo` prints only the word `CITY`.",
      },
      {
        id: "q2", question: "What does `export` do?",
        options: ["Programs that you start can read the variable", "It saves the variable on another computer", "It prints the variable"], correctIndex: 0,
        explanation: "Without `export`, only the shell itself knows the variable.",
      },
      {
        id: "q3", question: "What is in `$PATH`?",
        options: ["The directories where the shell looks for commands", "The directory where you are", "Your last command"], correctIndex: 0,
        explanation: "When you type `ls`, the shell looks through these directories until it finds it.",
      },
    ],
  },
  {
    ...base,
    id: "pow-alias",
    title: "Settings that stay",
    command: "alias, source",
    kind: "normal",
    mapPosition: stagePositions["pow-alias"],
    storyLine: "The engineers type the same long command all day. Their fingers are tired. Let's give it a short name!",
    files: { ...files, "/home/player/.bashrc": text("# Every new shell reads this file first", "alias la='ls -a'"), [`${root}/office/plan.txt`]: text("Look at the busiest process.", "Drink tea.", "Look again.") },
    programs: { machines, running: town },
    learn: {
      lines: [
        "`alias` gives a command a short name. After `alias ll='ls -l'`, you only type `ll`.",
        "The quotes `'` keep the whole command together.",
        "But when you close the terminal, the shell forgets your aliases, and your variables too.",
        "Every new shell first reads the file `.bashrc` in your home directory. What you write there is ready each time.",
        "A shell that is already open does not see your change. `source ~/.bashrc` reads the file again, now.",
      ],
      example: { command: "cat ~/.bashrc", output: "# Every new shell reads this file first\nalias la='ls -a'", directory: `${root}/office` },
    },
    practice: {
      startDirectory: `${root}/office`,
      steps: [
        { instruction: "Make a short name: `alias ll='ls -l'`.", command: "alias ll='ls -l'" },
        { instruction: "Use it: `ll`.", command: "ll" },
        { instruction: "This one is gone tomorrow. Look at the file with the settings that stay: `cat ~/.bashrc`.", command: "cat ~/.bashrc" },
        { instruction: "The alias `la` comes from this file. Try `la`.", command: "la" },
      ],
    },
    task: {
      startDirectory: `${root}/office`,
      description: "The long command is `ps aux --sort=-%cpu`. Give it the short name `busy`:\n1. Write the alias into `~/.bashrc`.\n2. Load the file.\n3. Run `busy`.",
      discovery: "Four letters instead of twenty. The engineers dance around the table!",
      hints: ["Open the file with `nano ~/.bashrc`, and add a line that looks like the one with `la`. Then load the file with `source`.", "The new line is `alias busy='ps aux --sort=-%cpu'`. Save it, and type `source ~/.bashrc`, and then `busy`."],
      checks: [
        { type: "file", path: "/home/player/.bashrc", includes: ["alias busy="] },
        { type: "commandOutput", commandName: "busy", includes: "%CPU" },
      ],
      solution: ["nano ~/.bashrc", { edit: "# Every new shell reads this file first\nalias la='ls -a'\nalias busy='ps aux --sort=-%cpu'\n" }, "source ~/.bashrc", "busy"],
    },
    quiz: [
      {
        id: "q1", question: "What does `alias gs='grep storm'` do?",
        options: ["It makes `gs` a short name for `grep storm`", "It looks for `gs` in the file `storm`", "It renames the command `grep`"], correctIndex: 0,
        explanation: "The long command still works. You only have a shorter name for it.",
      },
      {
        id: "q2", question: "Why do you write an alias into `~/.bashrc`?",
        options: ["Every new shell reads this file, so the alias stays", "Aliases work only in this file", "It makes the alias faster"], correctIndex: 0,
        explanation: "An alias that you only type in the terminal is gone when you close it.",
      },
      {
        id: "q3", question: "You changed `~/.bashrc`, but nothing is different. What did you forget?",
        options: ["`source ~/.bashrc`, or a new terminal", "`chmod 777 ~/.bashrc`", "To write the file two times"], correctIndex: 0,
        explanation: "The shell read the file when it started. `source` tells it to read the file again.",
      },
    ],
  },
  {
    ...base,
    id: "pow-wheel",
    title: "The runaway wheel",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["pow-wheel"],
    storyLine: "This is the big hall. One of its two wheels is turning much too fast, and it takes the power of the whole island. Please be careful, {name}: the street lights run here too.",
    closingLine: "The lights are steady in every street. You did that, {name}! Only the Harbour is still dark. Its ships cannot talk to anyone.",
    programs: { machines, running: [...town, { pid: 511, user: "player", name: "left-wheel", cpu: 3.2, memory: 1.9 }, { pid: 512, user: "player", name: "right-wheel", cpu: 84.6, memory: 1.9, stubborn: true }] },
    learn: {
      lines: ["We must stop the right process, and only that one. Look twice, and stop once.", "Then our own generator can take over the work."],
      recap: [
        { command: "ps aux", meaning: "show all processes" },
        { command: "top", meaning: "watch the busiest ones, q to leave" },
        { command: "Ctrl+C", meaning: "stop the program in front" },
        { command: "Ctrl+Z", meaning: "pause it, then bg or fg" },
        { command: "&", meaning: "run in the background" },
        { command: "jobs", meaning: "show what you started" },
        { command: "kill", meaning: "ask a process to end" },
        { command: "kill -9", meaning: "force it to end" },
        { command: "export", meaning: "give a variable to programs" },
        { command: "alias", meaning: "give a command a short name" },
      ],
    },
    task: {
      startDirectory: `${root}/hall`,
      description: "1. One of the two wheels uses far too much processor time. Stop it.\n2. The other wheel and `street-lights` must keep running. If you stop the wrong one, press Reset files.\n3. Then start `generator.sh` in the background.",
      discovery: "The wheel slows down, the generator hums, and the lights stop flickering. All of them!",
      hints: ["Compare `left-wheel` and `right-wheel` in `top`. If a polite `kill` does not help, you know a stronger one. For the generator, remember the sign at the end of the line.", "Type `kill 512`, `kill -9 512`, and then `./generator.sh &`."],
      checks: [
        { type: "process", name: "right-wheel", running: false },
        { type: "process", name: "left-wheel", running: true },
        { type: "process", name: "street-lights", running: true },
        { type: "process", name: "generator.sh", running: true, background: true },
      ],
      solution: ["top", "q", "kill 512", "ps aux", "kill -9 512", "./generator.sh &"],
    },
    quiz: [],
  },
];
