import type { Row } from "../sprites/CharacterSprite.tsx";

/** A picture of the story: its moving frames are story-NAME-1, story-NAME-2 and story-NAME-3. */
export interface StoryPicture {
  name: string;
  people?: { who: "player" | "mira"; x: number; y: number; row: Row }[]; // drawn by the game, so the player sees their own character
}

export const STORY_WIDTH = 400;
export const STORY_HEIGHT = 225;

const fire: StoryPicture = { name: "fire", people: [{ who: "player", x: 158, y: 156, row: 2 }, { who: "mira", x: 243, y: 156, row: 3 }] };
const computer: StoryPicture = { name: "computer" };
const unix: StoryPicture = { name: "unix" };
const locked: StoryPicture = { name: "locked" };
const free: StoryPicture = { name: "free" };
const helsinki: StoryPicture = { name: "helsinki" };
const world: StoryPicture = { name: "world" };
const penguin: StoryPicture = { name: "penguin" };
const today: StoryPicture = { name: "today" };
const mars: StoryPicture = { name: "mars" };
const island: StoryPicture = { name: "island", people: [{ who: "player", x: 184, y: 158, row: 1 }, { who: "mira", x: 218, y: 158, row: 1 }] };

/** The true story of Linux, told by Mira before the game begins. Keep every fact correct. */
export const story: { picture: StoryPicture; text: string }[] = [
  { picture: fire, text: "Hello, {name}. I am Mira. Come and sit by the fire. Before we begin, I want to tell you a story, and it is a true one." },
  { picture: computer, text: "Inside your computer, one program looks after all the others. It starts them, it keeps your files, and it listens to your keyboard. We call it the operating system." },
  { picture: unix, text: "In 1969, Ken Thompson and Dennis Ritchie worked at Bell Labs in America. They wanted a small and simple system, so they began to build their own. It became Unix." },
  { picture: unix, text: "People used it by typing short commands. `ls`, `cp` and `cat` are more than 50 years old. Soon you will use them too." },
  { picture: locked, text: "But later, companies locked many of their systems. You could not look inside, you could not repair them, and you could not share them with a friend." },
  { picture: free, text: "In 1983, Richard Stallman had a different idea: everyone should be free to read, change and share software. So work began on a free system called GNU. After some years, only its heart was still missing: the kernel." },
  { picture: helsinki, text: "Then, in 1991, a student in Helsinki sat in front of his new computer. Linus Torvalds was 21 years old, and he was writing a kernel of his own." },
  { picture: helsinki, text: "He told other people on the internet about it. It was \"just a hobby\", he wrote, and it would not be big." },
  { picture: world, text: "But he shared it with everyone, and people all over the world began to help. His kernel and the tools of GNU became one complete system: Linux." },
  { picture: penguin, text: "Linux is free. Everyone may use it, look inside and make it better, and thousands of people do. It even has its own penguin. His name is Tux." },
  { picture: today, text: "Today Linux is almost everywhere. It runs in Android phones, behind most websites, and in the fastest computers of the world." },
  { picture: mars, text: "It has even flown on another planet. Ingenuity, the little helicopter on Mars, used Linux too." },
  { picture: island, text: "Our island listens to the same commands, {name}. But the people forgot them, and one place after another became quiet." },
  { picture: island, text: "Linus was a beginner once, and so was I. Nobody learns everything in one day. Take one small step at a time, and do not stop before every lamp on this island is on. I believe in you!" },
];

/** Enough time to read a line slowly, in seconds. */
export const readingTime = (text: string): number => Math.max(5, 2.5 + text.split(" ").length * 0.36);
