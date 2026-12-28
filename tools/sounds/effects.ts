// Makes the short effect sounds as WAV files. Usage: node tools/sounds/effects.ts <output folder>
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const RATE = 44100;
interface Note { at: number; hz: number; to?: number; length: number; volume?: number; shape?: "square" | "triangle" | "noise" }

// A soft heel and toe on stone
const footstep = (hz: number): Note[] => [
  { at: 0, hz, length: 0.07, shape: "noise", volume: 1.7 }, { at: 0.045, hz: hz * 1.7, length: 0.05, shape: "noise", volume: 0.8 },
  { at: 0, hz: 120, to: 70, length: 0.06, shape: "triangle", volume: 0.5 },
];

const sounds: Record<string, Note[]> = {
  click: [{ at: 0, hz: 520, to: 380, length: 0.05, volume: 0.5, shape: "triangle" }],
  success: [{ at: 0, hz: 659, length: 0.1 }, { at: 0.09, hz: 880, length: 0.2 }],
  error: [{ at: 0, hz: 262, to: 220, length: 0.16, shape: "triangle" }, { at: 0.14, hz: 208, to: 185, length: 0.2, shape: "triangle" }],
  coin: [{ at: 0, hz: 988, length: 0.07 }, { at: 0.07, hz: 1319, length: 0.28 }],
  unlock: [{ at: 0, hz: 523, length: 0.09 }, { at: 0.08, hz: 659, length: 0.09 }, { at: 0.16, hz: 784, length: 0.09 }, { at: 0.24, hz: 1047, length: 0.3 }],
  locked: [{ at: 0, hz: 150, to: 110, length: 0.09, shape: "triangle" }, { at: 0.1, hz: 140, to: 100, length: 0.11, shape: "triangle" }],
  purchase: [{ at: 0, hz: 784, length: 0.08 }, { at: 0.08, hz: 988, length: 0.08 }, { at: 0.16, hz: 1568, length: 0.35 }, { at: 0.16, hz: 784, length: 0.3, shape: "triangle", volume: 0.7 }],
  "footstep-1": footstep(900),
  "footstep-2": footstep(1150),
  "footstep-3": footstep(760),
  victory: [
    { at: 0, hz: 523, length: 0.14 }, { at: 0.14, hz: 659, length: 0.14 }, { at: 0.28, hz: 784, length: 0.14 }, { at: 0.42, hz: 1047, length: 0.3 },
    { at: 0.7, hz: 880, length: 0.14 }, { at: 0.84, hz: 1047, length: 0.75 }, { at: 0.84, hz: 659, length: 0.75, volume: 0.6 }, { at: 0.84, hz: 262, length: 0.8, shape: "triangle" },
  ],
};

for (const [name, notes] of Object.entries(sounds)) {
  const samples = new Float32Array(Math.ceil((Math.max(...notes.map((n) => n.at + n.length)) + 0.05) * RATE));
  for (const n of notes) {
    let phase = 0, low = 0, seed = Math.round(n.hz);
    for (let i = 0; i < n.length * RATE; i++) {
      const t = i / (n.length * RATE);
      phase += (n.hz + ((n.to ?? n.hz) - n.hz) * t) / RATE;
      const p = phase % 1;
      // A softened square wave, so the effects are not harsh
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      low += (seed / 2147483648 - low) * Math.min(1, (2 * Math.PI * n.hz) / RATE);
      const wave = n.shape === "noise" ? low * 2 : n.shape === "triangle" ? 1 - 4 * Math.abs(p - 0.5) : Math.tanh(Math.sin(p * Math.PI * 2) * 2.2) * 0.7;
      samples[Math.floor(n.at * RATE) + i] += wave * (1 - t) ** 1.6 * Math.min(1, i / 90) * (n.volume ?? 1) * 0.32;
    }
  }
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + samples.length * 2, 4); wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24);
  wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36);
  wav.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  writeFileSync(join(process.argv[2], `${name}.wav`), wav);
}
