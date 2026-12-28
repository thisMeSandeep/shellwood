import type { Point } from "../map/path.ts";
import type { Network } from "../shell/network.ts";
import type { Key, Programs } from "../shell/processes.ts";
import type { Disk } from "../shell/storageCommands.ts";

export interface Stage {
  id: string; // never change after release; saved progress uses it
  title: string;
  command: string; // shown beside the title
  kind: "normal" | "final";
  mapPosition: Point;
  storyLine: string;
  closingLine?: string;
  plainPrompt?: boolean; // hide the current directory from the prompt
  files: Record<string, string>;
  locks?: Record<string, string>; // owner, group and permissions of some paths, such as "rosa:cooks rw-r-----"
  programs?: Programs; // what is running, and what the scripts do
  network?: Network; // the other computers
  history?: string[]; // commands that somebody typed here before the player
  disk?: Disk; // a small disk that can become full
  archives?: Record<string, Record<string, string>>; // packed files, and what is in them
  learn: { lines: string[]; example?: Example; recap?: { command: string; meaning: string }[] };
  practice?: { startDirectory: string; steps: PracticeStep[] };
  task: {
    startDirectory: string;
    description: string;
    discovery?: string; // what Mira says about the thing the player found
    hints: string[];
    checks: Check[];
    solution: (string | { edit: string })[]; // used by the automated test; keys such as "Ctrl+C" are pressed, not typed. "edit" is the text to save in nano
  };
  quiz: QuizQuestion[];
}

export interface Example {
  command: string;
  output: string;
  directory?: string; // the home directory if missing
  endDirectory?: string; // for commands that move
}

export interface PracticeStep {
  instruction: string;
  command: string;
  fails?: boolean; // the command must show an error here
  key?: Key; // the player ends or pauses the program with this key
  edit?: string; // the player must save something in nano. The automated test saves this text
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type Check =
  | { type: "currentDirectory"; path: string }
  | { type: "exists"; path: string; kind: "file" | "directory" }
  | { type: "missing"; path: string }
  /** Looks into a tar archive. Every name must be in it. */
  | { type: "archive"; path: string; includes: string[] }
  | { type: "fileContains"; path: string; text: string }
  /** Looks at a file, here or on another computer. Spaces and empty lines at its start and end do not matter. */
  | { type: "file"; on?: string; path: string; includes?: string[]; excludes?: string[]; exactly?: string }
  /** Looks at the owner and the permissions. "?" stands for any letter, as in "rwx??????". */
  | { type: "lock"; path: string; owner?: string; letters?: string }
  /** Looks at a program by its name: is it running, and in the background? */
  | { type: "process"; name: string; running: boolean; background?: boolean }
  /** The player just pressed this key while this program was in front. */
  | { type: "key"; key: Key; program: string }
  | { type: "commandOutput"; commandName: string; includes: string }
  /** Looks only at what was printed, so any command that finds the answer is correct. */
  | { type: "output"; includes?: string[]; excludes?: string[]; exactly?: string };
