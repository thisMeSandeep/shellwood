import { Howl, Howler } from "howler";

export type Effect = "click" | "success" | "error" | "coin" | "unlock" | "locked" | "purchase" | "victory";
type Music = "map-day" | "map-night";

const url = (name: string) => `./sounds/${name}.mp3`;
const effects = new Map<string, Howl>();
const loops = new Map<string, Howl>();
let musicVolume = 0.3;
let effectsVolume = 0.6;
let muted = false;
let quiet = false;
let currentMusic: Music | null = null;
let birdsPlaying = false;
let rainPlaying = false;
let lastStep = 0;

const effect = (name: string) => {
  let sound = effects.get(name);
  if (!sound) effects.set(name, (sound = new Howl({ src: [url(name)] })));
  return sound;
};

export function playEffect(name: Effect): void {
  const sound = effect(name);
  sound.volume(effectsVolume);
  sound.play();
}

export function playFootstep(): void {
  let step = 1 + Math.floor(Math.random() * 3);
  if (step === lastStep) step = (step % 3) + 1;
  lastStep = step;
  const sound = effect(`footstep-${step}`);
  sound.volume(effectsVolume * 0.4);
  sound.play();
}

const musicLevel = () => musicVolume * (quiet ? 0.35 : 1);

function fadeTo(name: string, volume: number): void {
  let sound = loops.get(name);
  if (!sound) {
    if (volume === 0) return;
    loops.set(name, (sound = new Howl({ src: [url(name)], loop: true, volume: 0 })));
  }
  const playing = sound;
  if (volume > 0 && !playing.playing()) playing.play();
  playing.off("fade");
  playing.fade(playing.volume(), volume, 1000);
  if (volume === 0) playing.once("fade", () => playing.pause());
}

function refresh(): void {
  for (const name of ["map-day", "map-night"] as const) fadeTo(name, name === currentMusic ? musicLevel() : 0);
  fadeTo("birds", birdsPlaying && !quiet ? effectsVolume * 0.35 : 0);
  fadeTo("rain", rainPlaying ? effectsVolume * 0.4 : 0);
}

/** quiet lowers the music while the player is inside a stage. */
export function playMapMusic(night: boolean, inStage: boolean, raining: boolean): void {
  currentMusic = night ? "map-night" : "map-day";
  birdsPlaying = !night && !raining;
  rainPlaying = raining;
  quiet = inStage;
  refresh();
}

export function setVolumes(music: number, effectLevel: number, mute: boolean): void {
  musicVolume = music;
  effectsVolume = effectLevel;
  muted = mute;
  Howler.mute(muted || document.hidden);
  if (currentMusic) refresh();
}

document.addEventListener("visibilitychange", () => Howler.mute(muted || document.hidden));
