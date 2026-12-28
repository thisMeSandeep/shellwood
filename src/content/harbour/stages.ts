import type { Computer, Network } from "../../shell/network.ts";
import type { Stage } from "../types.ts";
import { stagePositions } from "./layout.ts";

const root = "/home/player/harbour", away = "/home/player";

const text = (...lines: string[]) => `${lines.join("\n")}\n`;

const files: Record<string, string> = {
  [`${root}/gate/notes.txt`]: text("The sign above the gate is empty.", "Captains need our address to find us."),
  [`${root}/tower/harbours.txt`]: text("north-harbour", "east-harbour", "west-harbour"),
  [`${root}/weather/old-report.txt`]: text("Last week: rain, rain, and a little rain."),
  [`${root}/keeper/notes.txt`]: text("The keeper wrote everything about the lamp in the computer of the lighthouse."),
  [`${root}/cargo/flag.txt`]: text("A blue flag with a white star."),
  [`${root}/cargo/ship-list.txt`]: text("Sea Star: 40 boxes of apples", "Blue Whale: 12 boxes of lamps", "Little Duck: 1 box of cheese"),
  [`${root}/office/notes.txt`]: text("A storm passed last night.", "Since then, one harbour is silent."),
};

const tomorrow = text("Tomorrow: sunny, with a light wind from the west.", "The sea is calm. All ships can leave.");

const computers: Record<string, Computer> = {
  lighthouse: {
    address: "10.0.0.7",
    greeting: "Welcome to the lighthouse. Please do not wake the seagulls.",
    people: ["iris"],
    pages: { "/": text("This is the lighthouse.", "Please do not feed the seagulls.") },
    files: {
      [`${away}/shell.txt`]: text("A pink shell from the beach."),
      [`${away}/lamp/logbook.txt`]: text("Monday: the lamp is good.", "Tuesday: a seagull sat on the switch. The lamp is dark.", "Wednesday: the lamp needs its code word again: sunflower"),
      [`${away}/lamp/parts.txt`]: text("1 lamp", "1 mirror", "0 seagulls"),
    },
  },
  "weather-station": {
    address: "10.0.0.9",
    pages: {
      "/": text("Welcome to the weather station.", "Our pages: today.txt, tomorrow.txt, moon.txt"),
      "/moon.txt": text("Tonight: a full moon, and no clouds."),
      "/today.txt": text("Today: strong wind from the north.", "Small ships must stay in the harbour."),
      "/tomorrow.txt": tomorrow,
    },
  },
  "north-harbour": {
    address: "10.0.0.21", delay: 12, greeting: "Welcome to the north harbour. It is cold here.",
    files: { [`${away}/arrivals/old-list.txt`]: text("Nothing arrived yesterday."), [`${away}/cargo.txt`]: text("For Shellwood: 30 warm hats, 5 boxes of fish") },
  },
  "east-harbour": { address: "10.0.0.22", delay: 18 },
  "west-harbour": { address: "10.0.0.23", delay: 25 },
};

const networkWith = (changes: Record<string, Partial<Computer>> = {}): Network => ({
  name: "harbour", address: "10.0.0.5",
  computers: Object.fromEntries(Object.entries(computers).map(([name, computer]) => [name, { ...computer, ...changes[name] }])),
});

const base = { files, network: networkWith() };

const cable = (name: string) => ({ on: "lighthouse", file: `${away}/cables/${name}.txt`, line: "power on" });

export const harbourStages: Stage[] = [
  {
    ...base,
    id: "net-name",
    title: "Name and address",
    command: "hostname, ip addr",
    kind: "normal",
    mapPosition: stagePositions["net-name"],
    storyLine: "Smell the sea, {name}! This is the harbour, our last place. Ships cannot find us, because nobody remembers our address. Let's start with that.",
    learn: {
      lines: [
        "A network is a group of computers that can talk to each other. Every computer in it has a name and an address.",
        "`hostname` prints the name of the computer that you are using. A computer in a network is also called a host.",
        "`ip addr` prints its addresses. Look for the lines that start with `inet`. An address is four numbers, such as `10.0.0.9`.",
        "There are two addresses. `127.0.0.1` means \"myself\", and it is the same on every computer. The other one is for the network.",
        "After the address you see `/24`. It tells how big the network is, and it is not part of the address.",
      ],
      example: { command: "hostname", output: "harbour", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "What is the name of this computer? Type `hostname`.", command: "hostname" },
        { instruction: "Now look at its addresses: `ip addr`.", command: "ip addr" },
        { instruction: "That is a lot of text. Print only the important lines: `ip addr | grep inet`.", command: "ip addr | grep inet" },
      ],
    },
    task: {
      startDirectory: `${root}/gate`,
      description: "The sign above the gate is empty. Write the address of this harbour into the file `sign.txt`, so that other computers can find us. Write only the four numbers with their dots.",
      discovery: "There it is, in big letters! Now every captain knows where we are.",
      hints: ["Look at the lines with `inet` in `ip addr`. Do not take the address that means \"myself\", and leave out the `/24`.", "Type `echo 10.0.0.5 > sign.txt`."],
      checks: [{ type: "file", path: `${root}/gate/sign.txt`, exactly: "10.0.0.5" }],
      solution: ["ip addr", "echo 10.0.0.5 > sign.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What does `hostname` print?",
        options: ["The name of the computer", "Your user name", "The name of the directory"], correctIndex: 0,
        explanation: "Your user name comes from `whoami`. `hostname` is about the computer.",
      },
      {
        id: "q2", question: "Which address can other computers use to reach this computer?",
        options: ["`10.0.0.5`", "`127.0.0.1`", "Both of them"], correctIndex: 0,
        explanation: "`127.0.0.1` always means \"myself\". Another computer would only find itself there.",
      },
      {
        id: "q3", question: "You see `inet 10.0.0.9/24`. What is the address?",
        options: ["`10.0.0.9`", "`10.0.0.9/24`", "`24`"], correctIndex: 0,
        explanation: "The part after the `/` only tells how big the network is.",
      },
    ],
  },
  {
    ...base,
    id: "net-ping",
    title: "Can you hear me?",
    command: "ping",
    kind: "normal",
    mapPosition: stagePositions["net-ping"],
    storyLine: "This tower can call every other harbour. But is anybody listening? Let's knock on some doors.",
    network: networkWith({ "west-harbour": { silent: true } }),
    learn: {
      lines: [
        "`ping` sends a small message to another computer and waits for its answer. It is like calling \"Hello?\" over the water.",
        "`ping -c 3 lighthouse` sends three messages and stops. The `-c` is for count.",
        "Without `-c`, `ping` never stops by itself. You know the key for that: `Ctrl+C`.",
        "Look at the end. `0% packet loss` means that every message was answered. `100% packet loss` means that nobody answered.",
        "`time` shows how long the answer took. `ms` is a thousandth of a second, so this is very fast.",
      ],
      example: { command: "ping -c 3 lighthouse | grep loss", output: "3 packets transmitted, 3 received, 0% packet loss, time 2002ms", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Call the lighthouse three times: `ping -c 3 lighthouse`.", command: "ping -c 3 lighthouse" },
        { instruction: "Now call without `-c`: `ping lighthouse`. Watch a few answers, and then stop it with `Ctrl+C`.", command: "ping lighthouse", key: "Ctrl+C" },
      ],
    },
    task: {
      startDirectory: `${root}/tower`,
      description: "The file `harbours.txt` has the names of three harbours. One of them does not answer. Find it, and write its name into the file `silent.txt`.",
      discovery: "The west harbour is silent. A boat is already on its way to repair their cable. Good ears, {name}!",
      hints: ["Read the names with `cat harbours.txt`, and call each one with `ping -c 3`. Look at the packet loss.", "Type `ping -c 3 west-harbour`, and then `echo west-harbour > silent.txt`."],
      checks: [{ type: "file", path: `${root}/tower/silent.txt`, exactly: "west-harbour" }],
      solution: ["cat harbours.txt", "ping -c 3 north-harbour", "ping -c 3 east-harbour", "ping -c 3 west-harbour", "echo west-harbour > silent.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What is `ping` for?",
        options: ["To see if another computer answers", "To send a file to another computer", "To make the network faster"], correctIndex: 0,
        explanation: "It is often the first command that people use when a network has a problem.",
      },
      {
        id: "q2", question: "What does `100% packet loss` mean?",
        options: ["No answer came back", "Everything worked", "The computer is full"], correctIndex: 0,
        explanation: "All messages were lost. The other computer may be off, or the way to it is broken. Some computers also ignore `ping`.",
      },
      {
        id: "q3", question: "What does `-c 5` do in `ping -c 5 lighthouse`?",
        options: ["It sends five messages and stops", "It waits five minutes", "It calls five computers"], correctIndex: 0,
        explanation: "Without `-c`, `ping` continues until you press `Ctrl+C`.",
      },
    ],
  },
  {
    ...base,
    id: "net-curl",
    title: "Fetch a message",
    command: "curl, wget",
    kind: "normal",
    mapPosition: stagePositions["net-curl"],
    storyLine: "The captains are nervous. Is a storm coming? The weather station knows, but it is far away. We must ask its server.",
    learn: {
      lines: [
        "A server is a computer that gives something to everyone who asks. Websites live on servers too.",
        "`curl weather-station` asks the server for its first page, and prints the answer in the terminal.",
        "A server can have many pages. The name of a page comes after a `/`, as in a path: `weather-station/today.txt`.",
        "With `-o` and a name, `curl` saves the answer into a file and does not print it: `curl -o today.txt weather-station/today.txt`.",
        "`wget` is another tool for this. It always saves the page in a file, with the same name as the page.",
        "On the internet, addresses often start with `https://`. This game has its own small network, so you cannot reach the internet from here.",
      ],
      example: { command: "curl lighthouse", output: "This is the lighthouse.\nPlease do not feed the seagulls.", directory: root },
    },
    practice: {
      startDirectory: root,
      steps: [
        { instruction: "Ask for the first page: `curl weather-station`. It tells you which pages there are.", command: "curl weather-station" },
        { instruction: "Now read one page: `curl weather-station/today.txt`.", command: "curl weather-station/today.txt" },
        { instruction: "Save the same page into a file: `curl -o today.txt weather-station/today.txt`. A real `curl` also shows its progress here.", command: "curl -o today.txt weather-station/today.txt" },
        { instruction: "Nothing was printed, so look into the file: `cat today.txt`.", command: "cat today.txt" },
        { instruction: "Now the other tool, which saves without any option: `wget weather-station/moon.txt`.", command: "wget weather-station/moon.txt" },
      ],
    },
    task: {
      startDirectory: `${root}/weather`,
      description: "The ships want to leave tomorrow. Fetch the report for tomorrow from the server `weather-station`, and save it here as `report.txt`.",
      discovery: "Sunny, and a calm sea! The captains are throwing their hats into the air.",
      hints: ["You know the page `today.txt`. The first page of the server tells you the other name. Use `-o` to choose the name of your file.", "Type `curl -o report.txt weather-station/tomorrow.txt`."],
      checks: [{ type: "file", path: `${root}/weather/report.txt`, exactly: tomorrow.trim() }],
      solution: ["curl weather-station", "curl -o report.txt weather-station/tomorrow.txt"],
    },
    quiz: [
      {
        id: "q1", question: "What is a server?",
        options: ["A computer that gives something to those who ask", "A very fast cable", "A file with addresses"], correctIndex: 0,
        explanation: "Your browser asks servers all day. `curl` does the same in the terminal.",
      },
      {
        id: "q2", question: "What does `curl -o map.txt lighthouse/map.txt` do?",
        options: ["It saves the page into the file `map.txt`", "It opens `map.txt` on the lighthouse", "It sends your `map.txt` to the lighthouse"], correctIndex: 0,
        explanation: "The `-o` is for output. Your file can also have a different name from the page.",
      },
      {
        id: "q3", question: "You type `curl` with an address, but without `-o`. Where does the answer go?",
        options: ["To the terminal", "Into a file with the name `curl`", "Nowhere"], correctIndex: 0,
        explanation: "`curl` prints the answer, so you can also send it through a pipe to `grep`.",
      },
    ],
  },
  {
    ...base,
    id: "net-ssh",
    title: "Visit another harbour",
    command: "ssh, who",
    kind: "normal",
    mapPosition: stagePositions["net-ssh"],
    storyLine: "The lighthouse is dark, and the keeper is on holiday. The answer must be in the computer up there. We can go in without climbing one step!",
    learn: {
      lines: [
        "`ssh` lets you work on another computer. You type here, but the commands run there.",
        "You say who you are and where you want to go: `ssh player@lighthouse`. Read the `@` as \"at\".",
        "Look at the prompt after that. It changes to `player@lighthouse`. The prompt always tells you which computer you are on.",
        "The other computer has its own files. Your files from here are not there.",
        "Other people can work on the same computer at the same time. `who` shows who is there.",
        "Type `exit` to come back.",
        "Most computers ask for a password or a key first. The lighthouse already knows you, so it opens the door.",
      ],
      example: { command: "ssh player@lighthouse hostname", output: "lighthouse", directory: root },
    },
    practice: {
      startDirectory: `${root}/keeper`,
      steps: [
        { instruction: "Go to the computer of the lighthouse: `ssh player@lighthouse`.", command: "ssh player@lighthouse" },
        { instruction: "Look at your new prompt. Where are you? Ask the computer: `hostname`.", command: "hostname" },
        { instruction: "You are not alone! Look who is there: `who`.", command: "who" },
        { instruction: "Iris writes songs up there. Let's not disturb the music. Come back: `exit`.", command: "exit" },
      ],
    },
    task: {
      startDirectory: `${root}/keeper`,
      description: "The lamp needs a code word. Find it in the directory `lamp` on the lighthouse computer. Then come back, and write the word into the file `word.txt` here.",
      discovery: "Sunflower! Look up, {name}. The light goes over the whole sea!",
      hints: ["Visit the lighthouse with `ssh`, and read the files in `lamp`. Before you write, look at the prompt: you must be back in the harbour.", "Type `ssh player@lighthouse`, `cat lamp/logbook.txt`, `exit`, and then `echo sunflower > word.txt`."],
      checks: [{ type: "file", path: `${root}/keeper/word.txt`, exactly: "sunflower" }],
      solution: ["ssh player@lighthouse", "ls lamp", "cat lamp/logbook.txt", "exit", "echo sunflower > word.txt"],
    },
    quiz: [
      {
        id: "q1", question: "You typed `ssh player@lighthouse`. Where do your next commands run?",
        options: ["On the lighthouse computer", "On your own computer", "On both computers"], correctIndex: 0,
        explanation: "You only type here. All commands run on the other computer until you type `exit`.",
      },
      {
        id: "q2", question: "How can you see which computer you are on?",
        options: ["Look at the prompt, or type `hostname`", "Type `pwd`", "Type `clear`"], correctIndex: 0,
        explanation: "`pwd` prints only the directory, and both computers can have the same directories.",
      },
      {
        id: "q3", question: "Your prompt is `player@lighthouse:~$`, and you type `rm list.txt`. Which file is deleted?",
        options: ["`list.txt` on the lighthouse", "`list.txt` on your own computer", "Both files"], correctIndex: 0,
        explanation: "So always look at the prompt before you delete or change something.",
      },
    ],
  },
  {
    ...base,
    id: "net-scp",
    title: "Send the cargo",
    command: "scp",
    kind: "normal",
    mapPosition: stagePositions["net-scp"],
    storyLine: "The first ship is ready! But the north harbour will not unload it without our list. We must send a file over the sea.",
    learn: {
      lines: [
        "`scp` copies files between computers. It works like `cp`: first the file, then the place where it goes.",
        "A place on another computer has a colon: `player@lighthouse:`. Without anything after the colon, it is your home directory there.",
        "You can add a path after the colon: `scp flag.txt player@lighthouse:lamp`.",
        "It also works in the other direction. The dot is the directory where you are now: `scp player@lighthouse:shell.txt .`",
        "Do not forget the colon! Without it, `scp` only makes a copy here, and its name is `player@lighthouse`.",
      ],
      example: { command: "scp cargo/ship-list.txt player@lighthouse:", output: "ship-list.txt        100%    88      8.8KB/s   00:00", directory: root },
    },
    practice: {
      startDirectory: `${root}/cargo`,
      steps: [
        { instruction: "Send the flag to the lighthouse: `scp flag.txt player@lighthouse:`. Do you see the colon at the end?", command: "scp flag.txt player@lighthouse:" },
        { instruction: "Did it arrive? `ssh` can also run just one command there: `ssh player@lighthouse ls`.", command: "ssh player@lighthouse ls" },
        { instruction: "Now bring a file from there to here: `scp player@lighthouse:shell.txt .`", command: "scp player@lighthouse:shell.txt ." },
      ],
    },
    task: {
      startDirectory: `${root}/cargo`,
      description: "1. Send `ship-list.txt` into the directory `arrivals` on `north-harbour`.\n2. Bring the file `cargo.txt` from your home directory on `north-harbour` to this directory.",
      discovery: "The list is there, and their list is here. Load the ship! Oh, 30 warm hats. Lovely.",
      hints: ["You need `scp` two times. First your file and then the far place, and after that the other way round. You are `player` there too.", "Type `scp ship-list.txt player@north-harbour:arrivals`, and then `scp player@north-harbour:cargo.txt .`"],
      checks: [
        { type: "file", on: "north-harbour", path: `${away}/arrivals/ship-list.txt`, includes: ["Little Duck"] },
        { type: "file", path: `${root}/cargo/cargo.txt`, includes: ["30 warm hats"] },
      ],
      solution: ["scp ship-list.txt player@north-harbour:arrivals", "scp player@north-harbour:cargo.txt ."],
    },
    quiz: [
      {
        id: "q1", question: "What does `scp map.txt player@lighthouse:` do?",
        options: ["It copies `map.txt` to your home directory on the lighthouse", "It moves `map.txt`, so it is gone here", "It reads `map.txt` on the lighthouse"], correctIndex: 0,
        explanation: "It is a copy, so your own file stays where it is.",
      },
      {
        id: "q2", question: "How do you bring `song.txt` from the lighthouse to the directory where you are?",
        options: ["`scp player@lighthouse:song.txt .`", "`scp song.txt player@lighthouse:`", "`cp song.txt .`"], correctIndex: 0,
        explanation: "The first place is where the file comes from, and the second is where it goes.",
      },
      {
        id: "q3", question: "You forgot the colon: `scp map.txt player@lighthouse`. What happens?",
        options: ["You get a copy here, with the name `player@lighthouse`", "The file goes to the lighthouse", "The file is deleted"], correctIndex: 0,
        explanation: "Only the colon tells `scp` that you mean another computer.",
      },
    ],
  },
  {
    ...base,
    id: "net-connect",
    title: "Reconnect the harbours",
    command: "final task",
    kind: "final",
    mapPosition: stagePositions["net-connect"],
    storyLine: "A storm passed last night, and one harbour is silent again. This is the last problem on the whole island, {name}. I will not give you any commands. You do not need them any more.",
    closingLine: "All harbours answer. You did it, {name}! I showed you a few commands, but you repaired this island.",
    network: networkWith({
      lighthouse: {
        pages: {
          ...computers.lighthouse.pages,
          "/help.txt": text("The lighthouse controls the cables to all harbours.", "Log in to this computer and look in the directory cables.", "A cable works when its file has exactly this line:", "power on"),
        },
        files: { ...computers.lighthouse.files, [cable("north-harbour").file]: "power on\n", [cable("east-harbour").file]: "power off\n", [cable("west-harbour").file]: "power on\n" },
      },
      "north-harbour": { cable: cable("north-harbour") }, "east-harbour": { cable: cable("east-harbour") }, "west-harbour": { cable: cable("west-harbour") },
    }),
    learn: {
      lines: ["First find out which harbour is silent. Then find out why.", "Look at your prompt before you change something. Good luck, my friend."],
      recap: [
        { command: "hostname", meaning: "the name of this computer" },
        { command: "ip addr", meaning: "its addresses" },
        { command: "ping -c 3", meaning: "does the other one answer?" },
        { command: "curl", meaning: "get a page from a server" },
        { command: "curl -o", meaning: "save it into a file" },
        { command: "ssh", meaning: "work on another computer" },
        { command: "exit", meaning: "come back" },
        { command: "scp", meaning: "copy files between computers" },
      ],
    },
    task: {
      startDirectory: `${root}/office`,
      description: "1. One of `north-harbour`, `east-harbour` and `west-harbour` does not answer. Find it.\n2. The server `lighthouse` has a page `help.txt` about the cables. Read it, and repair the broken cable.\n3. Come back here, and check with three messages that the harbour answers again.",
      discovery: "\"Hello, Shellwood! We can hear you!\" That is the east harbour, {name}. Everybody is connected!",
      hints: ["Use `ping`, then `curl lighthouse/help.txt`, then `ssh`. On the lighthouse, compare the files in `cables`. Change the wrong one with `echo` and `>`.", "Type `ssh player@lighthouse`, `echo \"power on\" > cables/east-harbour.txt`, `exit`, and then `ping -c 3 east-harbour`."],
      checks: [
        { type: "file", on: "lighthouse", path: cable("east-harbour").file, exactly: "power on" },
        { type: "output", includes: ["bytes from east-harbour", " received, 0% packet loss"] },
      ],
      solution: ["ping -c 1 north-harbour", "ping -c 1 east-harbour", "curl lighthouse/help.txt", "ssh player@lighthouse", "cat cables/east-harbour.txt", "echo \"power on\" > cables/east-harbour.txt", "exit", "ping -c 3 east-harbour"],
    },
    quiz: [],
  },
];
