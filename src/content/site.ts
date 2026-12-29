// Words for search engines, for shared links, and for the part below the start screen.
export const site = {
  title: "Shellwood: Learn Linux Commands by Playing a Free Game",
  description: "Learn Linux commands in a cosy pixel-art game. Type real commands in a safe terminal, solve 57 small tasks and light up 8 places. Free, in your browser.",
  color: "#3a2216",
  background: "#17282c",
};

export const author = { handle: "@DevSandeepSingh", url: "https://x.com/DevSandeepSingh" };

export const about = {
  title: "What is Shellwood?",
  lines: [
    "Shellwood is a free game that teaches Linux commands to beginners. You walk through a small pixel-art world where everything listens to commands, and you help its people by typing them.",
    "The terminal in the game works like a real one, but it is only pretend. You cannot break anything on your computer.",
    "Each of the 57 stages explains one idea, lets you practise it, and then gives you a task. You need no account, and your progress stays in your browser.",
  ],
  listTitle: "What you will learn",
  listLine: "Every place teaches one topic. You can also read its lesson as a guide.",
};

export interface Guide {
  placeId: string;
  slug: string; // part of the address: never change it after release
  title: string;
  description: string;
  intro: string;
}

export const guideIndex = {
  title: "Linux Commands for Beginners: A Guide in 8 Lessons",
  description: "The most important Linux commands, explained in plain words with examples: files, searching, pipes, permissions, processes, networking and archives.",
  intro: "These are the commands that people use every day in a Linux terminal. Each lesson explains them one at a time, in plain words and with an example. Start at the top if the terminal is new for you.",
};

/** One guide for each place, in the order of the game. */
export const guides: Guide[] = [
  {
    placeId: "village", slug: "navigation", title: "Linux Navigation Commands: pwd, ls and cd",
    description: "Learn to find your way in the Linux terminal: where you are with pwd, what is there with ls, and how to move with cd. With examples for beginners.",
    intro: "Before you can do anything in a terminal, you must know where you are and how to move. Three short commands are enough for that.",
  },
  {
    placeId: "workshop", slug: "files-and-directories", title: "Linux File Commands: mkdir, touch, cp, mv and rm",
    description: "Create, edit, copy, move, rename and delete files and directories in the Linux terminal with mkdir, touch, nano, cp, mv and rm. With clear examples.",
    intro: "These commands do what you usually do with a mouse: make a folder, copy a file, give it a new name, or delete it.",
  },
  {
    placeId: "library", slug: "reading-and-searching", title: "Read and Search Files in Linux: cat, less, grep, find",
    description: "Read files with cat, head, tail and less, search in them with grep, find files by name with find, and look up any Linux command with man.",
    intro: "Much of the work in a terminal is reading: a short note, a very long list, or one line that hides in a hundred files.",
  },
  {
    placeId: "factory", slug: "pipes-and-text", title: "Linux Pipes and Redirection: |, >, sort, uniq and cut",
    description: "Connect Linux commands with pipes, save output and errors in files, and work with text using echo, wc, sort, uniq, cut and history. With examples.",
    intro: "Every Linux command does one small job. The real power comes when you connect them, so that one command works with the result of another.",
  },
  {
    placeId: "castle", slug: "permissions", title: "Linux File Permissions Explained: chmod, chown, sudo",
    description: "What does -rw-r--r-- mean? Learn to read Linux file permissions, change them with chmod letters and numbers, and use chown and sudo with care.",
    intro: "Every file on Linux has an owner and a lock. When you see \"Permission denied\", this lesson explains why, and what you can do.",
  },
  {
    placeId: "power-station", slug: "processes", title: "Linux Process Commands: ps, top, kill and Jobs",
    description: "See what is running with ps and top, stop a program with Ctrl+C or kill, use background jobs, and set variables and aliases in your .bashrc file.",
    intro: "A computer runs many programs at the same time. These commands show them, stop them, or let them work while you do something else.",
  },
  {
    placeId: "harbour", slug: "networking", title: "Linux Network Commands: ping, curl, ssh and scp",
    description: "Find your address with ip addr, test a connection with ping, download files with curl and wget, and work on another computer with ssh and scp.",
    intro: "Computers talk to each other all day. With these commands you can check a connection, download a file, and work on a computer that is far away.",
  },
  {
    placeId: "mines", slug: "storage-and-archives", title: "Linux Disk Space and Archives: df, du, gzip and tar",
    description: "Is your disk full? Find out with df, see what fills it with du, check the memory with free, and pack files into small archives with gzip and tar.",
    intro: "Every disk becomes full one day. These commands show what takes the room, and how to pack many files into one small archive.",
  },
];
