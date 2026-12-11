import * as THREE from 'three';

export type ElfMurmurMood = 'whisper' | 'mumble' | 'chuckle' | 'startle';
export type ReindeerSoundVariant =
  | 'snort'
  | 'grunt'
  | 'jingle'
  | 'call'
  | 'hoof'
  | 'leap'
  | 'land'
  | 'happyFeed';
export type BunnySoundVariant = 'squeak' | 'sniff' | 'hop' | 'pet';
export type OwlSoundVariant = 'hoot' | 'flap';
export type FoxSoundVariant = 'yip' | 'chirp' | 'pet';

interface AudioSlot<T extends THREE.Audio<AudioNode>> {
  node: T;
  busyUntil: number;
}

interface CarolMelodyNote {
  note: string;
  offset: number;
  dur: number;
  vel: number;
  shimmer?: string;
}

interface CarolSection {
  durationSec: number;
  padEvents: Array<{ notes: string[]; offset: number; dur: number }>;
  harpEvents: Array<{ note: string; offset: number; dur: number; vel: number }>;
  melody: CarolMelodyNote[];
  sleighOffsets: number[];
  chimeEvents?: Array<{ notes: string[]; offset: number; dur: number; vel: number }>;
}

const NOTE_SEMITONES: Record<string, number> = {
  C: -9,
  D: -7,
  E: -5,
  F: -4,
  G: -2,
  A: 0,
  B: 2,
};

function noteToFreq(note: string): number {
  const m = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(note.trim());
  if (!m) return 440;
  const letter = m[1].toUpperCase();
  const acc = m[2];
  const octave = parseInt(m[3], 10);
  let semitoneFromA4 = (NOTE_SEMITONES[letter] ?? 0) + (octave - 4) * 12;
  if (acc === '#') semitoneFromA4 += 1;
  else if (acc === 'b') semitoneFromA4 -= 1;
  return 440 * Math.pow(2, semitoneFromA4 / 12);
}

const PAD_BASE_NOTES = ['C3', 'C4'] as const;
const HARP_BASE_NOTES = ['C3', 'C4', 'C5'] as const;
const CELESTA_BASE_NOTES = ['C5', 'C6'] as const;
const CHIME_BASE_NOTES = ['C5', 'C6'] as const;

const CAROLS_B = 0.48;
const CAROLS_F = 0.46;

function buildCarolSuite(): CarolSection[] {
  const b = CAROLS_B;
  const f = CAROLS_F;
  return [
    // MOVEMENT I — Silent Night (Full Verse, C Major, 3/4)
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 6.2 * b },
        { notes: ['C3', 'G3', 'B3', 'E4'], offset: 6 * b, dur: 6.2 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 0, dur: 1.5 * b, vel: 0.42 },
        { note: 'G3', offset: 1 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'E4', offset: 2 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'C4', offset: 3 * b, dur: 1.5 * b, vel: 0.38 },
        { note: 'G3', offset: 4 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'E4', offset: 5 * b, dur: 1.4 * b, vel: 0.3 },
        { note: 'C3', offset: 6 * b, dur: 1.5 * b, vel: 0.42 },
        { note: 'G3', offset: 7 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'E4', offset: 8 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'C4', offset: 9 * b, dur: 1.5 * b, vel: 0.38 },
        { note: 'G3', offset: 10 * b, dur: 1.3 * b, vel: 0.3 },
        { note: 'E4', offset: 11 * b, dur: 1.4 * b, vel: 0.3 },
      ],
      melody: [
        { note: 'G5', offset: 0 * b, dur: 1.4 * b, vel: 0.62, shimmer: 'G6' },
        { note: 'A5', offset: 1.5 * b, dur: 0.55 * b, vel: 0.56 },
        { note: 'G5', offset: 2 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'E5', offset: 3 * b, dur: 2.7 * b, vel: 0.6, shimmer: 'E6' },
        { note: 'G5', offset: 6 * b, dur: 1.4 * b, vel: 0.62, shimmer: 'G6' },
        { note: 'A5', offset: 7.5 * b, dur: 0.55 * b, vel: 0.56 },
        { note: 'G5', offset: 8 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'E5', offset: 9 * b, dur: 2.7 * b, vel: 0.6, shimmer: 'E6' },
      ],
      sleighOffsets: [0, 3 * b, 6 * b, 9 * b],
      chimeEvents: [{ notes: ['C6', 'G6'], offset: 9 * b, dur: 2.6 * b, vel: 0.32 }],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 0, dur: 6.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 6 * b, dur: 6.2 * b },
      ],
      harpEvents: [
        { note: 'G3', offset: 0, dur: 1.5 * b, vel: 0.42 },
        { note: 'D4', offset: 1 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'F4', offset: 2 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'G3', offset: 3 * b, dur: 1.5 * b, vel: 0.38 },
        { note: 'D4', offset: 4 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'B4', offset: 5 * b, dur: 1.4 * b, vel: 0.3 },
        { note: 'C3', offset: 6 * b, dur: 1.5 * b, vel: 0.42 },
        { note: 'G3', offset: 7 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'E4', offset: 8 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'C4', offset: 9 * b, dur: 1.5 * b, vel: 0.36 },
        { note: 'G4', offset: 10 * b, dur: 1.4 * b, vel: 0.3 },
      ],
      melody: [
        { note: 'D6', offset: 0 * b, dur: 1.8 * b, vel: 0.62, shimmer: 'G6' },
        { note: 'D6', offset: 2 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'B5', offset: 3 * b, dur: 2.7 * b, vel: 0.6, shimmer: 'B6' },
        { note: 'C6', offset: 6 * b, dur: 1.8 * b, vel: 0.64, shimmer: 'C7' },
        { note: 'C6', offset: 8 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'G5', offset: 9 * b, dur: 2.7 * b, vel: 0.58, shimmer: 'G6' },
      ],
      sleighOffsets: [0, 3 * b, 6 * b, 9 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 6.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 6 * b, dur: 6.2 * b },
      ],
      harpEvents: [
        { note: 'F3', offset: 0, dur: 1.5 * b, vel: 0.42 },
        { note: 'C4', offset: 1 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'A4', offset: 2 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'F3', offset: 3 * b, dur: 1.5 * b, vel: 0.38 },
        { note: 'C4', offset: 4 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'A4', offset: 5 * b, dur: 1.4 * b, vel: 0.3 },
        { note: 'C3', offset: 6 * b, dur: 1.5 * b, vel: 0.42 },
        { note: 'G3', offset: 7 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'E4', offset: 8 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'C4', offset: 9 * b, dur: 1.5 * b, vel: 0.36 },
        { note: 'G3', offset: 10 * b, dur: 1.4 * b, vel: 0.3 },
      ],
      melody: [
        { note: 'A5', offset: 0 * b, dur: 1.8 * b, vel: 0.62, shimmer: 'A6' },
        { note: 'A5', offset: 2 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'C6', offset: 3 * b, dur: 1.4 * b, vel: 0.64, shimmer: 'C7' },
        { note: 'B5', offset: 4.5 * b, dur: 0.55 * b, vel: 0.54 },
        { note: 'A5', offset: 5 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'G5', offset: 6 * b, dur: 1.4 * b, vel: 0.62, shimmer: 'G6' },
        { note: 'A5', offset: 7.5 * b, dur: 0.55 * b, vel: 0.56 },
        { note: 'G5', offset: 8 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'E5', offset: 9 * b, dur: 2.7 * b, vel: 0.58, shimmer: 'E6' },
      ],
      sleighOffsets: [0, 3 * b, 6 * b, 9 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 0, dur: 6.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 6 * b, dur: 6.2 * b },
      ],
      harpEvents: [
        { note: 'G3', offset: 0, dur: 1.5 * b, vel: 0.4 },
        { note: 'D4', offset: 1 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'B4', offset: 2 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'F4', offset: 3 * b, dur: 1.5 * b, vel: 0.36 },
        { note: 'D4', offset: 4 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'B4', offset: 5 * b, dur: 1.4 * b, vel: 0.3 },
        { note: 'C3', offset: 6 * b, dur: 1.6 * b, vel: 0.42 },
        { note: 'G3', offset: 7 * b, dur: 1.4 * b, vel: 0.34 },
        { note: 'E4', offset: 8 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'C4', offset: 9 * b, dur: 1.5 * b, vel: 0.36 },
        { note: 'G4', offset: 10 * b, dur: 1.4 * b, vel: 0.3 },
      ],
      melody: [
        { note: 'D6', offset: 0 * b, dur: 1.8 * b, vel: 0.62, shimmer: 'G6' },
        { note: 'D6', offset: 2 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'F6', offset: 3 * b, dur: 1.4 * b, vel: 0.62, shimmer: 'A6' },
        { note: 'D6', offset: 4.5 * b, dur: 0.55 * b, vel: 0.54 },
        { note: 'B5', offset: 5 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'C6', offset: 6 * b, dur: 2.7 * b, vel: 0.64, shimmer: 'G6' },
        { note: 'E6', offset: 9 * b, dur: 2.7 * b, vel: 0.62, shimmer: 'C7' },
      ],
      sleighOffsets: [0, 3 * b, 6 * b, 9 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 3.2 * b },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 3 * b, dur: 3.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 6 * b, dur: 6.4 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 0, dur: 1.5 * b, vel: 0.4 },
        { note: 'G3', offset: 1 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'E4', offset: 2 * b, dur: 1.4 * b, vel: 0.32 },
        { note: 'G3', offset: 3 * b, dur: 1.5 * b, vel: 0.38 },
        { note: 'D4', offset: 4 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'F4', offset: 5 * b, dur: 1.4 * b, vel: 0.3 },
        { note: 'C3', offset: 6 * b, dur: 1.8 * b, vel: 0.42 },
        { note: 'G3', offset: 7.5 * b, dur: 1.6 * b, vel: 0.34 },
        { note: 'E4', offset: 9 * b, dur: 1.8 * b, vel: 0.32 },
        { note: 'C5', offset: 10.5 * b, dur: 1.6 * b, vel: 0.28 },
      ],
      melody: [
        { note: 'C6', offset: 0 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'G5', offset: 1 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'E5', offset: 2 * b, dur: 0.95 * b, vel: 0.54 },
        { note: 'G5', offset: 3 * b, dur: 1.4 * b, vel: 0.58, shimmer: 'G6' },
        { note: 'F5', offset: 4.5 * b, dur: 0.55 * b, vel: 0.52 },
        { note: 'D5', offset: 5 * b, dur: 0.95 * b, vel: 0.54 },
        { note: 'C5', offset: 6 * b, dur: 5.2 * b, vel: 0.62, shimmer: 'C6' },
      ],
      sleighOffsets: [0, 6 * b],
      chimeEvents: [{ notes: ['C6', 'E6', 'G6'], offset: 6 * b, dur: 3.4 * b, vel: 0.34 }],
    },

    // MOVEMENT II — Snowfall Breathing Interlude
    {
      durationSec: 14 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 7.2 * b },
        { notes: ['D3', 'A3', 'C4', 'E4'], offset: 7 * b, dur: 7.2 * b },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * b, dur: 2.0 * b, vel: 0.36 },
        { note: 'C4', offset: 1.5 * b, dur: 1.8 * b, vel: 0.3 },
        { note: 'G4', offset: 3 * b, dur: 1.8 * b, vel: 0.28 },
        { note: 'A4', offset: 4.5 * b, dur: 2.0 * b, vel: 0.26 },
        { note: 'D3', offset: 7 * b, dur: 2.0 * b, vel: 0.36 },
        { note: 'A3', offset: 8.5 * b, dur: 1.8 * b, vel: 0.3 },
        { note: 'E4', offset: 10 * b, dur: 1.8 * b, vel: 0.28 },
        { note: 'F4', offset: 11.5 * b, dur: 2.0 * b, vel: 0.26 },
      ],
      melody: [
        { note: 'E6', offset: 2 * b, dur: 2.6 * b, vel: 0.36 },
        { note: 'C6', offset: 9 * b, dur: 2.8 * b, vel: 0.34 },
      ],
      sleighOffsets: [],
      chimeEvents: [
        { notes: ['A5', 'E6'], offset: 3.5 * b, dur: 3.0 * b, vel: 0.24 },
        { notes: ['C6', 'G6'], offset: 10.5 * b, dur: 3.0 * b, vel: 0.24 },
      ],
    },
    {
      durationSec: 14 * b,
      padEvents: [
        { notes: ['E3', 'G3', 'B3', 'D4'], offset: 0, dur: 4.8 * b },
        { notes: ['A3', 'C4', 'E4', 'B4'], offset: 4.5 * b, dur: 4.8 * b },
        { notes: ['G3', 'C4', 'D4', 'F4'], offset: 9 * b, dur: 5.2 * b },
      ],
      harpEvents: [
        { note: 'E3', offset: 0 * b, dur: 1.8 * b, vel: 0.34 },
        { note: 'B3', offset: 1.5 * b, dur: 1.6 * b, vel: 0.28 },
        { note: 'G4', offset: 3 * b, dur: 1.6 * b, vel: 0.26 },
        { note: 'A3', offset: 4.5 * b, dur: 1.8 * b, vel: 0.34 },
        { note: 'E4', offset: 6 * b, dur: 1.6 * b, vel: 0.28 },
        { note: 'B4', offset: 7.5 * b, dur: 1.6 * b, vel: 0.26 },
        { note: 'G3', offset: 9 * b, dur: 1.8 * b, vel: 0.34 },
        { note: 'D4', offset: 10.5 * b, dur: 1.6 * b, vel: 0.28 },
        { note: 'F4', offset: 12 * b, dur: 1.8 * b, vel: 0.26 },
      ],
      melody: [
        { note: 'B5', offset: 1.5 * b, dur: 2.2 * b, vel: 0.36 },
        { note: 'G5', offset: 6 * b, dur: 2.2 * b, vel: 0.34 },
        { note: 'D5', offset: 10.5 * b, dur: 2.6 * b, vel: 0.36 },
      ],
      sleighOffsets: [],
      chimeEvents: [{ notes: ['G5', 'D6'], offset: 9 * b, dur: 3.2 * b, vel: 0.26 }],
    },

    // MOVEMENT III — We Wish You a Merry Christmas
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 3.2 * b },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 3 * b, dur: 3.2 * b },
        { notes: ['D3', 'A3', 'C4', 'F#4'], offset: 6 * b, dur: 3.2 * b },
        { notes: ['G3', 'B3', 'D4', 'G4'], offset: 9 * b, dur: 3.2 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'G3', offset: 1 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'E4', offset: 2 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'F3', offset: 3 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'C4', offset: 4 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'A4', offset: 5 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'D3', offset: 6 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'A3', offset: 7 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'F#4', offset: 8 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'G3', offset: 9 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'D4', offset: 10 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'B4', offset: 11 * b, dur: 1.2 * b, vel: 0.32 },
      ],
      melody: [
        { note: 'G4', offset: 0 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'C5', offset: 1 * b, dur: 0.9 * b, vel: 0.62, shimmer: 'C6' },
        { note: 'C5', offset: 2 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'D5', offset: 2.5 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'C5', offset: 3 * b, dur: 0.5 * b, vel: 0.56 },
        { note: 'B4', offset: 3.5 * b, dur: 0.5 * b, vel: 0.54 },
        { note: 'A4', offset: 4 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'A4', offset: 5 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'A4', offset: 6 * b, dur: 0.9 * b, vel: 0.58 },
        { note: 'D5', offset: 7 * b, dur: 0.9 * b, vel: 0.64, shimmer: 'D6' },
        { note: 'D5', offset: 8 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'E5', offset: 8.5 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'D5', offset: 9 * b, dur: 0.5 * b, vel: 0.56 },
        { note: 'C5', offset: 9.5 * b, dur: 0.5 * b, vel: 0.54 },
        { note: 'B4', offset: 10 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'G4', offset: 11 * b, dur: 0.95 * b, vel: 0.56 },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 10 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['E3', 'G#3', 'B3', 'E4'], offset: 0, dur: 3.2 * b },
        { notes: ['A3', 'C4', 'E4', 'G4'], offset: 3 * b, dur: 3.2 * b },
        { notes: ['F3', 'A3', 'D4', 'G4'], offset: 6 * b, dur: 3.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 9 * b, dur: 3.6 * b },
      ],
      harpEvents: [
        { note: 'E3', offset: 0 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'B3', offset: 1 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'G#4', offset: 2 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'A3', offset: 3 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'E4', offset: 4 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'C5', offset: 5 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'D3', offset: 6 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'G3', offset: 7 * b, dur: 1.2 * b, vel: 0.36 },
        { note: 'B3', offset: 8 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'C3', offset: 9 * b, dur: 1.8 * b, vel: 0.44 },
        { note: 'G3', offset: 10 * b, dur: 1.6 * b, vel: 0.36 },
        { note: 'E4', offset: 11 * b, dur: 1.6 * b, vel: 0.34 },
      ],
      melody: [
        { note: 'G4', offset: 0 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'E5', offset: 1 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'E6' },
        { note: 'E5', offset: 2 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'F5', offset: 2.5 * b, dur: 0.5 * b, vel: 0.58 },
        { note: 'E5', offset: 3 * b, dur: 0.5 * b, vel: 0.56 },
        { note: 'D5', offset: 3.5 * b, dur: 0.5 * b, vel: 0.54 },
        { note: 'C5', offset: 4 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'A4', offset: 5 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'G4', offset: 6 * b, dur: 0.5 * b, vel: 0.54 },
        { note: 'G4', offset: 6.5 * b, dur: 0.5 * b, vel: 0.54 },
        { note: 'A4', offset: 7 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'D5', offset: 8 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'B4', offset: 9 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'C5', offset: 10 * b, dur: 2.0 * b, vel: 0.64, shimmer: 'C6' },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 10 * b],
      chimeEvents: [{ notes: ['C6', 'E6', 'G6'], offset: 10 * b, dur: 2.2 * b, vel: 0.32 }],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 4.2 * b },
        { notes: ['G3', 'B3', 'D4', 'G4'], offset: 4 * b, dur: 3.2 * b },
        { notes: ['D3', 'A3', 'C4', 'F#4'], offset: 7 * b, dur: 3.2 * b },
        { notes: ['G3', 'B3', 'D4', 'G4'], offset: 10 * b, dur: 2.4 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 1 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'G3', offset: 2 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'E4', offset: 3 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'G3', offset: 4 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'D4', offset: 5 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'B4', offset: 6 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'D3', offset: 7 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'A3', offset: 8 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'F#4', offset: 9 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'G3', offset: 10 * b, dur: 1.5 * b, vel: 0.4 },
        { note: 'D4', offset: 11 * b, dur: 1.3 * b, vel: 0.32 },
      ],
      melody: [
        { note: 'G4', offset: 0 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'C5', offset: 1 * b, dur: 0.9 * b, vel: 0.62, shimmer: 'C6' },
        { note: 'C5', offset: 2 * b, dur: 0.9 * b, vel: 0.6 },
        { note: 'C5', offset: 3 * b, dur: 0.9 * b, vel: 0.6 },
        { note: 'B4', offset: 4 * b, dur: 1.8 * b, vel: 0.6, shimmer: 'B5' },
        { note: 'B4', offset: 6 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'C5', offset: 7 * b, dur: 0.9 * b, vel: 0.6, shimmer: 'C6' },
        { note: 'B4', offset: 8 * b, dur: 0.9 * b, vel: 0.58 },
        { note: 'A4', offset: 9 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'G4', offset: 10 * b, dur: 1.8 * b, vel: 0.6, shimmer: 'G5' },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 10 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 4.2 * b },
        { notes: ['G3', 'C4', 'E4', 'G4'], offset: 4 * b, dur: 3.2 * b },
        { notes: ['F3', 'A3', 'D4', 'G4'], offset: 7 * b, dur: 3.2 * b },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 10 * b, dur: 2.6 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 1 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'G3', offset: 2 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'E4', offset: 3 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'G3', offset: 4 * b, dur: 1.4 * b, vel: 0.42 },
        { note: 'C4', offset: 5 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'G4', offset: 6 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'D3', offset: 7 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'G3', offset: 8 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'B3', offset: 9 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'C3', offset: 10 * b, dur: 1.8 * b, vel: 0.44 },
        { note: 'G3', offset: 11 * b, dur: 1.6 * b, vel: 0.34 },
      ],
      melody: [
        { note: 'D5', offset: 0 * b, dur: 0.9 * b, vel: 0.6 },
        { note: 'E5', offset: 1 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'E6' },
        { note: 'D5', offset: 2 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'C5', offset: 3 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'G5', offset: 4 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'G6' },
        { note: 'G4', offset: 5 * b, dur: 0.9 * b, vel: 0.54 },
        { note: 'G4', offset: 6 * b, dur: 0.48 * b, vel: 0.52 },
        { note: 'G4', offset: 6.5 * b, dur: 0.48 * b, vel: 0.52 },
        { note: 'A4', offset: 7 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'D5', offset: 8 * b, dur: 0.95 * b, vel: 0.62, shimmer: 'D6' },
        { note: 'B4', offset: 9 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'C5', offset: 10 * b, dur: 2.2 * b, vel: 0.66, shimmer: 'C6' },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 10 * b],
      chimeEvents: [{ notes: ['C6', 'E6', 'G6'], offset: 10 * b, dur: 2.4 * b, vel: 0.36 }],
    },

    // MOVEMENT IV — O Christmas Tree (F Major)
    {
      durationSec: 13 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 1 * b, dur: 3.2 * b },
        { notes: ['D3', 'A3', 'C4', 'F4'], offset: 4 * b, dur: 3.2 * b },
        { notes: ['G3', 'Bb3', 'D4', 'F4'], offset: 7 * b, dur: 3.0 * b },
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 9.5 * b, dur: 1.6 * b },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 11 * b, dur: 2.4 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'F3', offset: 1 * b, dur: 1.5 * b, vel: 0.42 },
        { note: 'C4', offset: 2 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'A4', offset: 3 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'D3', offset: 4 * b, dur: 1.5 * b, vel: 0.4 },
        { note: 'A3', offset: 5 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'F4', offset: 6 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'G3', offset: 7 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'D4', offset: 8 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'C3', offset: 9.5 * b, dur: 1.4 * b, vel: 0.38 },
        { note: 'F3', offset: 11 * b, dur: 1.8 * b, vel: 0.42 },
        { note: 'C4', offset: 12 * b, dur: 1.4 * b, vel: 0.34 },
      ],
      melody: [
        { note: 'C5', offset: 0 * b, dur: 0.9 * b, vel: 0.56 },
        { note: 'F5', offset: 1 * b, dur: 0.72 * b, vel: 0.62, shimmer: 'F6' },
        { note: 'F5', offset: 1.75 * b, dur: 0.28 * b, vel: 0.54 },
        { note: 'F5', offset: 2 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'G5', offset: 3 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'A5', offset: 4 * b, dur: 0.72 * b, vel: 0.64, shimmer: 'A6' },
        { note: 'A5', offset: 4.75 * b, dur: 0.28 * b, vel: 0.56 },
        { note: 'A5', offset: 5 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'A5', offset: 6 * b, dur: 0.48 * b, vel: 0.56 },
        { note: 'G5', offset: 6.5 * b, dur: 0.48 * b, vel: 0.56 },
        { note: 'A5', offset: 7 * b, dur: 0.95 * b, vel: 0.62 },
        { note: 'Bb5', offset: 8 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'Bb6' },
        { note: 'E5', offset: 9 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'G5', offset: 10 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'F5', offset: 11 * b, dur: 2.0 * b, vel: 0.64, shimmer: 'F6' },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 11 * b],
    },
    {
      durationSec: 12 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 0, dur: 3.2 * b },
        { notes: ['G3', 'Bb3', 'D4', 'F4'], offset: 3 * b, dur: 3.2 * b },
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 6 * b, dur: 3.2 * b },
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 9 * b, dur: 3.4 * b },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'C4', offset: 1 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'A4', offset: 2 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'G3', offset: 3 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'D4', offset: 4 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'Bb4', offset: 5 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'C3', offset: 6 * b, dur: 1.4 * b, vel: 0.4 },
        { note: 'G3', offset: 7 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'E4', offset: 8 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'F3', offset: 9 * b, dur: 1.6 * b, vel: 0.42 },
        { note: 'C4', offset: 10 * b, dur: 1.4 * b, vel: 0.34 },
        { note: 'A4', offset: 11 * b, dur: 1.4 * b, vel: 0.3 },
      ],
      melody: [
        { note: 'C6', offset: 0 * b, dur: 0.48 * b, vel: 0.62, shimmer: 'C7' },
        { note: 'C6', offset: 0.5 * b, dur: 0.48 * b, vel: 0.58 },
        { note: 'A5', offset: 1 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'D6', offset: 2 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'F6' },
        { note: 'C6', offset: 3 * b, dur: 0.72 * b, vel: 0.62 },
        { note: 'C6', offset: 3.75 * b, dur: 0.28 * b, vel: 0.54 },
        { note: 'Bb5', offset: 4 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'Bb5', offset: 5 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'Bb5', offset: 6 * b, dur: 0.48 * b, vel: 0.58 },
        { note: 'Bb5', offset: 6.5 * b, dur: 0.48 * b, vel: 0.56 },
        { note: 'G5', offset: 7 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'C6', offset: 8 * b, dur: 0.95 * b, vel: 0.64, shimmer: 'C7' },
        { note: 'Bb5', offset: 9 * b, dur: 0.72 * b, vel: 0.6 },
        { note: 'Bb5', offset: 9.75 * b, dur: 0.28 * b, vel: 0.54 },
        { note: 'A5', offset: 10 * b, dur: 1.9 * b, vel: 0.62, shimmer: 'A6' },
      ],
      sleighOffsets: [0, 3 * b, 6 * b, 9 * b],
    },
    {
      durationSec: 13 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 1 * b, dur: 3.2 * b },
        { notes: ['D3', 'A3', 'C4', 'F4'], offset: 4 * b, dur: 3.2 * b },
        { notes: ['Bb3', 'D4', 'F4', 'A4'], offset: 7 * b, dur: 2.6 * b },
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 9.5 * b, dur: 1.6 * b },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 11 * b, dur: 2.6 * b },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * b, dur: 1.2 * b, vel: 0.34 },
        { note: 'F3', offset: 1 * b, dur: 1.5 * b, vel: 0.4 },
        { note: 'C4', offset: 2 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'A4', offset: 3 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'D3', offset: 4 * b, dur: 1.5 * b, vel: 0.4 },
        { note: 'A3', offset: 5 * b, dur: 1.3 * b, vel: 0.34 },
        { note: 'F4', offset: 6 * b, dur: 1.3 * b, vel: 0.32 },
        { note: 'Bb3', offset: 7 * b, dur: 1.4 * b, vel: 0.38 },
        { note: 'F4', offset: 8 * b, dur: 1.2 * b, vel: 0.32 },
        { note: 'C3', offset: 9.5 * b, dur: 1.4 * b, vel: 0.38 },
        { note: 'F3', offset: 11 * b, dur: 2.0 * b, vel: 0.42 },
        { note: 'C4', offset: 12 * b, dur: 1.8 * b, vel: 0.32 },
      ],
      melody: [
        { note: 'C5', offset: 0 * b, dur: 0.9 * b, vel: 0.54 },
        { note: 'F5', offset: 1 * b, dur: 0.72 * b, vel: 0.6 },
        { note: 'F5', offset: 1.75 * b, dur: 0.28 * b, vel: 0.52 },
        { note: 'F5', offset: 2 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'G5', offset: 3 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'A5', offset: 4 * b, dur: 0.72 * b, vel: 0.62, shimmer: 'A6' },
        { note: 'A5', offset: 4.75 * b, dur: 0.28 * b, vel: 0.54 },
        { note: 'A5', offset: 5 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'A5', offset: 6 * b, dur: 0.48 * b, vel: 0.54 },
        { note: 'G5', offset: 6.5 * b, dur: 0.48 * b, vel: 0.54 },
        { note: 'A5', offset: 7 * b, dur: 0.95 * b, vel: 0.6 },
        { note: 'Bb5', offset: 8 * b, dur: 0.95 * b, vel: 0.62 },
        { note: 'E5', offset: 9 * b, dur: 0.95 * b, vel: 0.56 },
        { note: 'G5', offset: 10 * b, dur: 0.95 * b, vel: 0.58 },
        { note: 'F5', offset: 11 * b, dur: 2.2 * b, vel: 0.64, shimmer: 'F6' },
      ],
      sleighOffsets: [1 * b, 4 * b, 7 * b, 11 * b],
      chimeEvents: [{ notes: ['F5', 'A5', 'C6'], offset: 11 * b, dur: 2.4 * b, vel: 0.34 }],
    },

    // MOVEMENT V — Deck the Halls (4/4, F Major)
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['Bb3', 'D4', 'F4', 'A4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 12 * f, dur: 2.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 14 * f, dur: 2.4 * f },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'C4', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'F3', offset: 4 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'A4', offset: 6 * f, dur: 1.4 * f, vel: 0.32 },
        { note: 'Bb3', offset: 8 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'F4', offset: 10 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.4 * f, vel: 0.38 },
        { note: 'F3', offset: 14 * f, dur: 1.8 * f, vel: 0.42 },
      ],
      melody: [
        { note: 'C6', offset: 0 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'C7' },
        { note: 'Bb5', offset: 1.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'A5', offset: 2 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'G5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'F5', offset: 4 * f, dur: 0.9 * f, vel: 0.6, shimmer: 'F6' },
        { note: 'G5', offset: 5 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A5', offset: 6 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'F5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G5', offset: 8 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'A5', offset: 8.5 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'Bb5', offset: 9 * f, dur: 0.48 * f, vel: 0.6 },
        { note: 'G5', offset: 9.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'A5', offset: 10 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'A6' },
        { note: 'G5', offset: 11.5 * f, dur: 0.48 * f, vel: 0.54 },
        { note: 'F5', offset: 12 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'E5', offset: 13 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'F5', offset: 14 * f, dur: 1.8 * f, vel: 0.62, shimmer: 'F6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['D3', 'A3', 'C4', 'F4'], offset: 8 * f, dur: 2.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 10 * f, dur: 2.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'G3', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'F3', offset: 4 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'C4', offset: 6 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'D3', offset: 8 * f, dur: 1.4 * f, vel: 0.38 },
        { note: 'G3', offset: 10 * f, dur: 1.4 * f, vel: 0.38 },
        { note: 'C3', offset: 12 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'G3', offset: 14 * f, dur: 1.5 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'G5', offset: 0 * f, dur: 1.35 * f, vel: 0.6 },
        { note: 'A5', offset: 1.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'Bb5', offset: 2 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'G5', offset: 3 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'A5', offset: 4 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'A6' },
        { note: 'Bb5', offset: 5.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'C6', offset: 6 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'C7' },
        { note: 'G5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A5', offset: 8 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'B5', offset: 8.5 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'C6', offset: 9 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'D6', offset: 10 * f, dur: 0.48 * f, vel: 0.62 },
        { note: 'E6', offset: 10.5 * f, dur: 0.48 * f, vel: 0.62 },
        { note: 'F6', offset: 11 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'A6' },
        { note: 'E6', offset: 12 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'D6', offset: 13 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'C6', offset: 14 * f, dur: 1.8 * f, vel: 0.64, shimmer: 'G6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['Bb3', 'D4', 'F4', 'A4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'Bb3', 'E4'], offset: 12 * f, dur: 2.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 14 * f, dur: 2.6 * f },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'C4', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'F3', offset: 4 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'A4', offset: 6 * f, dur: 1.4 * f, vel: 0.32 },
        { note: 'Bb3', offset: 8 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'F4', offset: 10 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.4 * f, vel: 0.38 },
        { note: 'F3', offset: 14 * f, dur: 2.0 * f, vel: 0.42 },
      ],
      melody: [
        { note: 'C6', offset: 0 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'C7' },
        { note: 'Bb5', offset: 1.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'A5', offset: 2 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'G5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'F5', offset: 4 * f, dur: 0.9 * f, vel: 0.6, shimmer: 'F6' },
        { note: 'G5', offset: 5 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A5', offset: 6 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'F5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'D6', offset: 8 * f, dur: 0.48 * f, vel: 0.62, shimmer: 'F6' },
        { note: 'D6', offset: 8.5 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'D6', offset: 9 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'D6', offset: 9.5 * f, dur: 0.48 * f, vel: 0.58 },
        { note: 'C6', offset: 10 * f, dur: 1.35 * f, vel: 0.64, shimmer: 'C7' },
        { note: 'Bb5', offset: 11.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'A5', offset: 12 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'G5', offset: 13 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'F5', offset: 14 * f, dur: 2.0 * f, vel: 0.64, shimmer: 'F6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
      chimeEvents: [{ notes: ['F5', 'C6', 'F6'], offset: 14 * f, dur: 2.4 * f, vel: 0.34 }],
    },

    // MOVEMENT VI — Starlight Modulating Interlude
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['Bb2', 'F3', 'A3', 'D4'], offset: 0, dur: 5.8 * f },
        { notes: ['G3', 'Bb3', 'D4', 'A4'], offset: 5.5 * f, dur: 5.5 * f },
        { notes: ['C3', 'G3', 'Bb3', 'D4'], offset: 11 * f, dur: 5.4 * f },
      ],
      harpEvents: [
        { note: 'Bb2', offset: 0 * f, dur: 2.0 * f, vel: 0.34 },
        { note: 'F3', offset: 2 * f, dur: 1.8 * f, vel: 0.28 },
        { note: 'D4', offset: 4 * f, dur: 1.8 * f, vel: 0.26 },
        { note: 'G3', offset: 5.5 * f, dur: 2.0 * f, vel: 0.34 },
        { note: 'D4', offset: 7.5 * f, dur: 1.8 * f, vel: 0.28 },
        { note: 'A4', offset: 9.5 * f, dur: 1.8 * f, vel: 0.26 },
        { note: 'C3', offset: 11 * f, dur: 2.0 * f, vel: 0.34 },
        { note: 'G3', offset: 13 * f, dur: 1.8 * f, vel: 0.28 },
        { note: 'D4', offset: 14.5 * f, dur: 1.8 * f, vel: 0.24 },
      ],
      melody: [
        { note: 'A5', offset: 2 * f, dur: 2.8 * f, vel: 0.34 },
        { note: 'F5', offset: 7.5 * f, dur: 2.8 * f, vel: 0.32 },
        { note: 'G5', offset: 12.5 * f, dur: 3.0 * f, vel: 0.34 },
      ],
      sleighOffsets: [],
      chimeEvents: [
        { notes: ['F5', 'C6'], offset: 4 * f, dur: 3.2 * f, vel: 0.22 },
        { notes: ['D5', 'A5'], offset: 11.5 * f, dur: 3.2 * f, vel: 0.22 },
      ],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 4.5 * f },
        { notes: ['D3', 'A3', 'C4', 'E4'], offset: 4.5 * f, dur: 4.0 * f },
        { notes: ['G3', 'C4', 'D4', 'F4'], offset: 8.5 * f, dur: 4.0 * f },
        { notes: ['C3', 'G3', 'B3', 'E4'], offset: 12.5 * f, dur: 4.0 * f },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * f, dur: 1.8 * f, vel: 0.34 },
        { note: 'C4', offset: 2 * f, dur: 1.6 * f, vel: 0.28 },
        { note: 'D3', offset: 4.5 * f, dur: 1.8 * f, vel: 0.34 },
        { note: 'A3', offset: 6.5 * f, dur: 1.6 * f, vel: 0.28 },
        { note: 'G3', offset: 8.5 * f, dur: 1.8 * f, vel: 0.34 },
        { note: 'D4', offset: 10.5 * f, dur: 1.6 * f, vel: 0.28 },
        { note: 'C3', offset: 12.5 * f, dur: 2.0 * f, vel: 0.36 },
        { note: 'G3', offset: 14.5 * f, dur: 1.8 * f, vel: 0.28 },
      ],
      melody: [
        { note: 'E6', offset: 1.5 * f, dur: 2.4 * f, vel: 0.34 },
        { note: 'C6', offset: 6 * f, dur: 2.4 * f, vel: 0.32 },
        { note: 'B5', offset: 10 * f, dur: 2.4 * f, vel: 0.34 },
        { note: 'E5', offset: 13.5 * f, dur: 2.6 * f, vel: 0.36 },
      ],
      sleighOffsets: [],
      chimeEvents: [{ notes: ['G5', 'B5', 'E6'], offset: 12.5 * f, dur: 3.4 * f, vel: 0.26 }],
    },

    // MOVEMENT VII — Jingle Bells (Verse + Chorus, C Major)
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 8.2 * f },
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 8 * f, dur: 8.2 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'G3', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C4', offset: 4 * f, dur: 1.4 * f, vel: 0.38 },
        { note: 'G3', offset: 6 * f, dur: 1.3 * f, vel: 0.32 },
        { note: 'F3', offset: 8 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'C4', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'A4', offset: 12 * f, dur: 1.6 * f, vel: 0.34 },
        { note: 'C4', offset: 14 * f, dur: 1.4 * f, vel: 0.3 },
      ],
      melody: [
        { note: 'G4', offset: 0 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 1 * f, dur: 0.9 * f, vel: 0.62, shimmer: 'E6' },
        { note: 'D5', offset: 2 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G4', offset: 4 * f, dur: 2.3 * f, vel: 0.58, shimmer: 'G5' },
        { note: 'G4', offset: 6.5 * f, dur: 0.45 * f, vel: 0.52 },
        { note: 'G4', offset: 7 * f, dur: 0.45 * f, vel: 0.52 },
        { note: 'G4', offset: 8 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 9 * f, dur: 0.9 * f, vel: 0.62, shimmer: 'E6' },
        { note: 'D5', offset: 10 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C5', offset: 11 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A4', offset: 12 * f, dur: 3.2 * f, vel: 0.6, shimmer: 'A5' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['D3', 'A3', 'C4', 'F4'], offset: 0, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 4 * f, dur: 8.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'D3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'A3', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'G3', offset: 4 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'D4', offset: 6 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'G3', offset: 8 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'F4', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.8 * f, vel: 0.42 },
        { note: 'G3', offset: 14 * f, dur: 1.5 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'A4', offset: 0 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'F5', offset: 1 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'F6' },
        { note: 'E5', offset: 2 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'D5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'B4', offset: 4 * f, dur: 3.2 * f, vel: 0.6, shimmer: 'B5' },
        { note: 'G5', offset: 8 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'G6' },
        { note: 'G5', offset: 9 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'F5', offset: 10 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'D5', offset: 11 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'E5', offset: 12 * f, dur: 3.2 * f, vel: 0.64, shimmer: 'E6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 8.2 * f },
        { notes: ['A3', 'C4', 'E4', 'G4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'G3', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'E4', offset: 4 * f, dur: 1.4 * f, vel: 0.36 },
        { note: 'G3', offset: 6 * f, dur: 1.3 * f, vel: 0.32 },
        { note: 'A3', offset: 8 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'E4', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'F3', offset: 12 * f, dur: 1.6 * f, vel: 0.4 },
        { note: 'C4', offset: 14 * f, dur: 1.4 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'G4', offset: 0 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 1 * f, dur: 0.9 * f, vel: 0.62, shimmer: 'E6' },
        { note: 'D5', offset: 2 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G4', offset: 4 * f, dur: 3.2 * f, vel: 0.58, shimmer: 'G5' },
        { note: 'G4', offset: 8 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 9 * f, dur: 0.9 * f, vel: 0.62, shimmer: 'E6' },
        { note: 'D5', offset: 10 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C5', offset: 11 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A4', offset: 12 * f, dur: 2.3 * f, vel: 0.6, shimmer: 'A5' },
        { note: 'A4', offset: 14.5 * f, dur: 0.9 * f, vel: 0.54 },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['D3', 'A3', 'C4', 'F4'], offset: 0, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'D3', offset: 0 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'A3', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C3', offset: 4 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'G3', offset: 6 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'G3', offset: 8 * f, dur: 1.5 * f, vel: 0.4 },
        { note: 'D4', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.8 * f, vel: 0.42 },
        { note: 'G3', offset: 14 * f, dur: 1.5 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'A4', offset: 0 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'F5', offset: 1 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'F6' },
        { note: 'E5', offset: 2 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'D5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G5', offset: 4 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'G6' },
        { note: 'G5', offset: 5 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'G5', offset: 6 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'G5', offset: 7 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'A5', offset: 8 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'A6' },
        { note: 'G5', offset: 9 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'F5', offset: 10 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'D5', offset: 11 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C5', offset: 12 * f, dur: 3.4 * f, vel: 0.64, shimmer: 'C6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
      chimeEvents: [{ notes: ['G5', 'C6', 'E6'], offset: 12 * f, dur: 2.4 * f, vel: 0.3 }],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 8.2 * f },
        { notes: ['C3', 'G3', 'B3', 'E4'], offset: 8 * f, dur: 8.2 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'G3', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C4', offset: 4 * f, dur: 1.5 * f, vel: 0.38 },
        { note: 'G3', offset: 6 * f, dur: 1.3 * f, vel: 0.32 },
        { note: 'C3', offset: 8 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'G3', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'E4', offset: 12 * f, dur: 1.6 * f, vel: 0.36 },
        { note: 'C4', offset: 14 * f, dur: 1.4 * f, vel: 0.32 },
      ],
      melody: [
        { note: 'E5', offset: 0 * f, dur: 0.85 * f, vel: 0.6 },
        { note: 'E5', offset: 1 * f, dur: 0.85 * f, vel: 0.6 },
        { note: 'E5', offset: 2 * f, dur: 1.7 * f, vel: 0.64, shimmer: 'E6' },
        { note: 'E5', offset: 4 * f, dur: 0.85 * f, vel: 0.6 },
        { note: 'E5', offset: 5 * f, dur: 0.85 * f, vel: 0.6 },
        { note: 'E5', offset: 6 * f, dur: 1.7 * f, vel: 0.64, shimmer: 'E6' },
        { note: 'E5', offset: 8 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'G5', offset: 9 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'G6' },
        { note: 'C5', offset: 10 * f, dur: 1.3 * f, vel: 0.62 },
        { note: 'D5', offset: 11.5 * f, dur: 0.45 * f, vel: 0.56 },
        { note: 'E5', offset: 12 * f, dur: 3.2 * f, vel: 0.64, shimmer: 'C6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f, 14 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.4 * f },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'C4', offset: 2 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C3', offset: 4 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'G3', offset: 6 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'G3', offset: 8 * f, dur: 1.5 * f, vel: 0.42 },
        { note: 'D4', offset: 10 * f, dur: 1.3 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.8 * f, vel: 0.44 },
        { note: 'G3', offset: 14 * f, dur: 1.6 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'F5', offset: 0 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'F5', offset: 1 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'F5', offset: 2 * f, dur: 1.3 * f, vel: 0.62, shimmer: 'F6' },
        { note: 'F5', offset: 3.5 * f, dur: 0.45 * f, vel: 0.56 },
        { note: 'F5', offset: 4 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'E5', offset: 5 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'E5', offset: 6 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 7 * f, dur: 0.45 * f, vel: 0.52 },
        { note: 'E5', offset: 7.5 * f, dur: 0.45 * f, vel: 0.52 },
        { note: 'G5', offset: 8 * f, dur: 0.9 * f, vel: 0.62, shimmer: 'G6' },
        { note: 'G5', offset: 9 * f, dur: 0.9 * f, vel: 0.6 },
        { note: 'F5', offset: 10 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'D5', offset: 11 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'C5', offset: 12 * f, dur: 3.4 * f, vel: 0.66, shimmer: 'C6' },
      ],
      sleighOffsets: [0, 2 * f, 4 * f, 6 * f, 8 * f, 10 * f, 12 * f],
      chimeEvents: [{ notes: ['C6', 'E6', 'G6'], offset: 12 * f, dur: 2.6 * f, vel: 0.34 }],
    },

    // MOVEMENT VIII — Joy to the World & Winter Peace Coda (C Major)
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'G3', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'F3', offset: 4 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'C4', offset: 6 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'G3', offset: 8 * f, dur: 1.6 * f, vel: 0.4 },
        { note: 'D4', offset: 10 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 1.8 * f, vel: 0.42 },
        { note: 'G3', offset: 14 * f, dur: 1.4 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'C6', offset: 0 * f, dur: 1.8 * f, vel: 0.64, shimmer: 'C7' },
        { note: 'B5', offset: 2 * f, dur: 1.3 * f, vel: 0.6, shimmer: 'G6' },
        { note: 'A5', offset: 3.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'G5', offset: 4 * f, dur: 2.6 * f, vel: 0.62, shimmer: 'E6' },
        { note: 'F5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'E5', offset: 8 * f, dur: 1.8 * f, vel: 0.58, shimmer: 'C6' },
        { note: 'D5', offset: 10 * f, dur: 1.8 * f, vel: 0.56 },
        { note: 'C5', offset: 12 * f, dur: 2.6 * f, vel: 0.62, shimmer: 'C6' },
        { note: 'G5', offset: 15 * f, dur: 0.9 * f, vel: 0.6 },
      ],
      sleighOffsets: [0, 4 * f, 8 * f, 12 * f],
      chimeEvents: [{ notes: ['C6', 'G6'], offset: 0 * f, dur: 2.4 * f, vel: 0.32 }],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'F4'], offset: 0, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'G4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['A3', 'C4', 'E4', 'G4'], offset: 12 * f, dur: 4.2 * f },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'C4', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'G3', offset: 4 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'D4', offset: 6 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'C3', offset: 8 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'G3', offset: 10 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'A3', offset: 12 * f, dur: 1.6 * f, vel: 0.4 },
        { note: 'E4', offset: 14 * f, dur: 1.4 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'A5', offset: 0 * f, dur: 2.6 * f, vel: 0.62, shimmer: 'F6' },
        { note: 'A5', offset: 3 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'B5', offset: 4 * f, dur: 2.6 * f, vel: 0.62, shimmer: 'G6' },
        { note: 'B5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C6', offset: 8 * f, dur: 3.0 * f, vel: 0.66, shimmer: 'C7' },
        { note: 'C6', offset: 12 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'B5', offset: 13 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A5', offset: 14 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G5', offset: 15 * f, dur: 0.9 * f, vel: 0.56 },
      ],
      sleighOffsets: [0, 4 * f, 8 * f, 12 * f],
    },
    {
      durationSec: 16 * f,
      padEvents: [
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 0, dur: 4.2 * f },
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 4 * f, dur: 4.2 * f },
        { notes: ['G3', 'B3', 'D4', 'F4'], offset: 8 * f, dur: 4.2 * f },
        { notes: ['C3', 'G3', 'C4', 'E4'], offset: 12 * f, dur: 4.6 * f },
      ],
      harpEvents: [
        { note: 'C3', offset: 0 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'G3', offset: 2 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'F3', offset: 4 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'C4', offset: 6 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'G3', offset: 8 * f, dur: 1.6 * f, vel: 0.42 },
        { note: 'D4', offset: 10 * f, dur: 1.4 * f, vel: 0.34 },
        { note: 'C3', offset: 12 * f, dur: 2.0 * f, vel: 0.44 },
        { note: 'G3', offset: 14 * f, dur: 1.8 * f, vel: 0.34 },
      ],
      melody: [
        { note: 'G5', offset: 0 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'G6' },
        { note: 'F5', offset: 1.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'E5', offset: 2 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'C6', offset: 3 * f, dur: 0.9 * f, vel: 0.64, shimmer: 'C7' },
        { note: 'C6', offset: 4 * f, dur: 0.9 * f, vel: 0.62 },
        { note: 'B5', offset: 5 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'A5', offset: 6 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G5', offset: 7 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'G5', offset: 8 * f, dur: 1.35 * f, vel: 0.62, shimmer: 'G6' },
        { note: 'F5', offset: 9.5 * f, dur: 0.48 * f, vel: 0.56 },
        { note: 'E5', offset: 10 * f, dur: 0.9 * f, vel: 0.58 },
        { note: 'D5', offset: 11 * f, dur: 0.9 * f, vel: 0.56 },
        { note: 'E5', offset: 12 * f, dur: 0.75 * f, vel: 0.58 },
        { note: 'D5', offset: 12.8 * f, dur: 0.75 * f, vel: 0.56 },
        { note: 'C5', offset: 13.6 * f, dur: 2.8 * f, vel: 0.66, shimmer: 'C6' },
      ],
      sleighOffsets: [0, 4 * f, 8 * f, 12 * f],
      chimeEvents: [{ notes: ['C6', 'E6', 'G6'], offset: 13.6 * f, dur: 2.8 * f, vel: 0.38 }],
    },
    {
      durationSec: 16 * b,
      padEvents: [
        { notes: ['F3', 'A3', 'C4', 'E4'], offset: 0, dur: 5.5 * b },
        { notes: ['F3', 'Ab3', 'C4', 'D4'], offset: 5.5 * b, dur: 5.0 * b },
        { notes: ['C3', 'G3', 'B3', 'E4'], offset: 10.5 * b, dur: 5.8 * b },
      ],
      harpEvents: [
        { note: 'F3', offset: 0 * b, dur: 2.0 * b, vel: 0.36 },
        { note: 'C4', offset: 2 * b, dur: 1.8 * b, vel: 0.28 },
        { note: 'E4', offset: 4 * b, dur: 1.8 * b, vel: 0.26 },
        { note: 'F3', offset: 5.5 * b, dur: 2.0 * b, vel: 0.34 },
        { note: 'Ab3', offset: 7.5 * b, dur: 1.8 * b, vel: 0.28 },
        { note: 'D4', offset: 9 * b, dur: 1.8 * b, vel: 0.24 },
        { note: 'C3', offset: 10.5 * b, dur: 2.4 * b, vel: 0.36 },
        { note: 'G3', offset: 12.5 * b, dur: 2.0 * b, vel: 0.28 },
        { note: 'E4', offset: 14.5 * b, dur: 2.0 * b, vel: 0.24 },
      ],
      melody: [
        { note: 'A5', offset: 1.5 * b, dur: 2.6 * b, vel: 0.36 },
        { note: 'F5', offset: 7 * b, dur: 2.4 * b, vel: 0.34 },
        { note: 'G5', offset: 12 * b, dur: 3.2 * b, vel: 0.36, shimmer: 'G6' },
      ],
      sleighOffsets: [],
      chimeEvents: [{ notes: ['C6', 'G6'], offset: 11.5 * b, dur: 3.4 * b, vel: 0.28 }],
    },
  ];
}

const CAROL_SUITE = buildCarolSuite();

interface QueuedCarolNote {
  instrument: 'pad' | 'harp' | 'celesta' | 'chime' | 'sleigh';
  freq: number;
  when: number;
  vol: number;
}

const _camWorldPos = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _camUp = new THREE.Vector3(0, 1, 0);
const _fallbackWorldPos = new THREE.Vector3();
const _wheelAnchorPos = new THREE.Vector3(0, 3.55, 0);

class ThreeSpatialAudioEngine {
  private muted = false;
  private musicMuted = false;
  private insideDome = false;
  private masterVolume = 1.0;
  private lowPowerMode = false;

  // Three.js native audio graph
  private listener: THREE.AudioListener | null = null;
  private attachedCamera: THREE.Camera | null = null;
  private worldRoot: THREE.Object3D | null = null;

  private sfxBus: GainNode | null = null;
  private worldBus: GainNode | null = null;
  private musicBus: GainNode | null = null;

  // Fixed lightweight object pools (zero per-frame allocations, zero Tone.js synths)
  private uiPool: Array<AudioSlot<THREE.Audio>> = [];
  private spatialPool: Array<AudioSlot<THREE.PositionalAudio>> = [];
  private wheelSpatialPool: Array<AudioSlot<THREE.PositionalAudio>> = [];
  private wheelUiPool: Array<AudioSlot<THREE.Audio>> = [];
  private musicPool: Array<AudioSlot<THREE.Audio>> = [];

  // Buffer cache keyed by deterministic cue id
  private bufferCache = new Map<string, AudioBuffer>();
  private cachedSampleRate = 0;

  // Ambient carol lookahead scheduler
  private ambientRunning = false;
  private ambientTimerId: number | null = null;
  private carolBarIndex = 0;
  private carolCursorTime = 0;
  private pendingCarolNotes: QueuedCarolNote[] = [];

  // Cooldown throttles preventing burst saturation
  private lastPegTickTime = 0;
  private lastReindeerHoofTime = 0;
  private lastCampfireTime = 0;
  private lastTelescopeTime = 0;
  private activeVoiceCount = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const ua = navigator.userAgent || '';
      const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const isTouchOnly =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches &&
        !window.matchMedia('(pointer: fine)').matches;
      this.lowPowerMode = isMobileUa || isTouchOnly;
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        const ctx = this.listener?.context;
        if (!ctx) return;
        if (document.hidden) {
          this.clearAmbientTimer();
          this.pendingCarolNotes = [];
          this.carolCursorTime = 0;
          if (ctx.state === 'running') {
            void ctx.suspend().catch(() => undefined);
          }
        } else if (!this.muted) {
          void ctx
            .resume()
            .then(() => {
              this.syncBusGains();
              if (!this.musicMuted && this.ambientRunning) {
                this.carolCursorTime = 0;
                this.scheduleAmbientTick(120);
              }
            })
            .catch(() => undefined);
        }
      });
    }
  }

  private ensureListener(): THREE.AudioListener {
    if (!this.listener) {
      const listener = new THREE.AudioListener();
      this.listener = listener;
      const ctx = listener.context;

      // Gentle master dynamics compressor attached via Three.js AudioListener.setFilter()
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 4.2;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;
      listener.setFilter(comp);

      const sfxBus = ctx.createGain();
      const worldBus = ctx.createGain();
      const musicBus = ctx.createGain();

      sfxBus.connect(listener.getInput());
      worldBus.connect(listener.getInput());
      musicBus.connect(listener.getInput());

      this.sfxBus = sfxBus;
      this.worldBus = worldBus;
      this.musicBus = musicBus;

      this.rebuildPools();
      this.syncBusGains(true);
    }
    return this.listener;
  }

  private disposeAudioPool<T extends THREE.Audio<AudioNode>>(pool: Array<AudioSlot<T>>) {
    for (const slot of pool) {
      try {
        if (slot.node.isPlaying) slot.node.stop();
        slot.node.gain.disconnect();
        slot.node.parent?.remove(slot.node);
      } catch {
        // ignore
      }
    }
    pool.length = 0;
  }

  private configurePositional(node: THREE.PositionalAudio, refDist: number, maxDist: number, rolloff: number) {
    // 'equalpower' keeps 3D stereo azimuth & distance rolloff crisp without expensive HRTF convolution
    node.panner.panningModel = 'equalpower';
    node.setDistanceModel('linear');
    node.setRefDistance(refDist);
    node.setMaxDistance(maxDist);
    node.setRolloffFactor(rolloff);
  }

  private rebuildPools() {
    const listener = this.listener;
    if (!listener || !this.sfxBus || !this.musicBus || !this.worldBus) return;

    this.disposeAudioPool(this.uiPool);
    this.disposeAudioPool(this.wheelUiPool);
    this.disposeAudioPool(this.musicPool);
    this.disposeAudioPool(this.spatialPool);
    this.disposeAudioPool(this.wheelSpatialPool);

    const uiCount = this.lowPowerMode ? 5 : 6;
    for (let i = 0; i < uiCount; i++) {
      const node = new THREE.Audio(listener);
      node.gain.disconnect();
      node.gain.connect(this.sfxBus);
      this.uiPool.push({ node, busyUntil: 0 });
    }

    for (let i = 0; i < 2; i++) {
      const node = new THREE.Audio(listener);
      node.gain.disconnect();
      node.gain.connect(this.sfxBus);
      this.wheelUiPool.push({ node, busyUntil: 0 });
    }

    const musicCount = this.lowPowerMode ? 9 : 14;
    for (let i = 0; i < musicCount; i++) {
      const node = new THREE.Audio(listener);
      node.gain.disconnect();
      node.gain.connect(this.musicBus);
      this.musicPool.push({ node, busyUntil: 0 });
    }

    if (this.worldRoot) {
      this.buildSpatialPools(this.worldRoot);
    }
  }

  private buildSpatialPools(root: THREE.Object3D) {
    const listener = this.listener;
    if (!listener || !this.worldBus || !this.sfxBus) return;

    this.disposeAudioPool(this.spatialPool);
    this.disposeAudioPool(this.wheelSpatialPool);

    // Connect node.gain (NOT panner/getOutput) so Three.js PositionalAudio keeps panner -> gain -> bus intact
    const spatialCount = this.lowPowerMode ? 6 : 8;
    for (let i = 0; i < spatialCount; i++) {
      const node = new THREE.PositionalAudio(listener);
      this.configurePositional(node, 3.0, 26.0, 1.0);
      node.gain.disconnect();
      node.gain.connect(this.worldBus);
      root.add(node);
      this.spatialPool.push({ node, busyUntil: 0 });
    }

    for (let i = 0; i < 2; i++) {
      const node = new THREE.PositionalAudio(listener);
      this.configurePositional(node, 5.2, 42.0, 0.9);
      node.position.copy(_wheelAnchorPos);
      node.gain.disconnect();
      node.gain.connect(this.sfxBus);
      root.add(node);
      this.wheelSpatialPool.push({ node, busyUntil: 0 });
    }
  }

  public attachScene(camera: THREE.Camera, worldRoot?: THREE.Object3D | null) {
    const listener = this.ensureListener();

    if (this.attachedCamera && this.attachedCamera !== camera) {
      this.attachedCamera.remove(listener);
    }
    if (listener.parent !== camera) {
      camera.add(listener);
    }
    this.attachedCamera = camera;

    if (worldRoot && this.worldRoot !== worldRoot) {
      this.worldRoot = worldRoot;
      this.buildSpatialPools(worldRoot);
    }
    this.syncBusGains(true);
  }

  public detachScene(camera?: THREE.Camera) {
    this.stopAmbient();
    if (this.listener) {
      const targetCam = camera ?? this.attachedCamera;
      if (targetCam && this.listener.parent === targetCam) {
        targetCam.remove(this.listener);
      }
    }
    this.attachedCamera = null;
    this.disposeAudioPool(this.spatialPool);
    this.disposeAudioPool(this.wheelSpatialPool);
    this.worldRoot = null;
  }

  public setLowPowerMode(low: boolean) {
    if (this.lowPowerMode === low) return;
    this.lowPowerMode = low;
    if (this.listener) {
      this.rebuildPools();
    }
  }

  public setInsideDome(inside: boolean) {
    this.insideDome = inside;
  }

  private syncBusGains(immediate = false) {
    const listener = this.listener;
    if (!listener) return;
    const ctx = listener.context;
    const now = ctx.currentTime;

    listener.setMasterVolume(this.muted ? 0 : this.masterVolume);

    const sfxTarget = this.muted ? 0 : 0.88;
    const worldTarget = this.muted ? 0 : 0.82;
    const musicTarget = this.muted || this.musicMuted ? 0 : 0.68;

    const applyGain = (node: GainNode | null, target: number, tc: number) => {
      if (!node) return;
      if (immediate) {
        node.gain.cancelScheduledValues(now);
        node.gain.setValueAtTime(target, now);
      } else {
        node.gain.setTargetAtTime(target, now, tc);
      }
    };

    applyGain(this.sfxBus, sfxTarget, 0.025);
    applyGain(this.worldBus, worldTarget, 0.03);
    applyGain(this.musicBus, musicTarget, 0.12);
  }

  public unlock() {
    const listener = this.ensureListener();
    const ctx = listener.context;
    if (ctx.state !== 'running') {
      void ctx
        .resume()
        .then(() => {
          this.syncBusGains();
          if (!this.muted && !this.musicMuted && !this.ambientRunning) {
            this.startAmbient();
          }
        })
        .catch(() => undefined);
    } else {
      this.syncBusGains();
      if (!this.muted && !this.musicMuted && !this.ambientRunning) {
        this.startAmbient();
      }
    }
  }

  private ensureRunningContext(): AudioContext | null {
    if (this.muted) return null;
    const listener = this.ensureListener();
    const ctx = listener.context;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    return ctx.state === 'running' ? ctx : null;
  }

  private withRunningContext(cb: (ctx: AudioContext) => void) {
    if (this.muted) return;
    const listener = this.ensureListener();
    const ctx = listener.context;
    if (ctx.state === 'running') {
      cb(ctx);
      return;
    }
    void ctx
      .resume()
      .then(() => {
        if (!this.muted && ctx.state === 'running') {
          cb(ctx);
        }
      })
      .catch(() => undefined);
  }

  public isReady(): boolean {
    return (
      !this.muted &&
      this.listener !== null &&
      this.listener.context.state === 'running'
    );
  }

  public setMasterVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 1));
    this.syncBusGains();
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncBusGains();
    if (!muted && !this.musicMuted && this.listener?.context.state === 'running' && !this.ambientRunning) {
      this.startAmbient();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    this.syncBusGains();
    if (muted) {
      this.pendingCarolNotes = [];
    } else if (!this.muted && this.listener?.context.state === 'running' && !this.ambientRunning) {
      this.startAmbient();
    }
  }

  public isMusicMuted(): boolean {
    return this.musicMuted;
  }

  // ===========================================================================
  // PCM Procedural Buffer Cache (Zero Runtime DSP Graph Churn, Zero Clicks)
  // ===========================================================================
  private getOrBakeBuffer(
    key: string,
    durationSec: number,
    synth: (data: Float32Array, sr: number, len: number) => void
  ): AudioBuffer | null {
    const listener = this.ensureListener();
    const ctx = listener.context;
    const sr = ctx.sampleRate;
    if (this.cachedSampleRate !== sr) {
      this.bufferCache.clear();
      this.cachedSampleRate = sr;
    }
    const existing = this.bufferCache.get(key);
    if (existing) return existing;

    const length = Math.max(128, Math.ceil(durationSec * sr));
    const buffer = ctx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);
    synth(data, sr, length);

    // Guarantee click-free raised-cosine fade-in (min 1.5ms) & smooth end-tail (min 4ms)
    const fadeInSamples = Math.min(Math.floor(sr * 0.0025), Math.floor(length * 0.15));
    for (let i = 0; i < fadeInSamples; i++) {
      const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeInSamples));
      data[i] *= w;
    }
    const fadeOutSamples = Math.min(Math.floor(sr * 0.008), Math.floor(length * 0.2));
    for (let i = 0; i < fadeOutSamples; i++) {
      const idx = length - 1 - i;
      const w = 0.5 - 0.5 * Math.cos((Math.PI * i) / Math.max(1, fadeOutSamples));
      data[idx] *= w;
    }

    this.bufferCache.set(key, buffer);
    return buffer;
  }

  private pickIdleSlot<T extends THREE.Audio<AudioNode>>(
    pool: Array<AudioSlot<T>>,
    now: number,
    allowSteal: boolean
  ): AudioSlot<T> | null {
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (!s.node.isPlaying && now >= s.busyUntil) return s;
    }
    for (let i = 0; i < pool.length; i++) {
      if (now >= pool[i].busyUntil) return pool[i];
    }
    if (!allowSteal || pool.length === 0) return null;
    let oldest = pool[0];
    for (let i = 1; i < pool.length; i++) {
      if (pool[i].busyUntil < oldest.busyUntil) oldest = pool[i];
    }
    return oldest;
  }

  private reserveVoiceSlot(holdMs: number, priority = false): boolean {
    const cap = this.lowPowerMode ? 7 : 12;
    if (!priority && this.activeVoiceCount >= cap) return false;
    this.activeVoiceCount++;
    window.setTimeout(() => {
      this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
    }, holdMs);
    return true;
  }

  private startSlotPlayback(
    node: THREE.Audio<AudioNode>,
    buf: AudioBuffer,
    volume: number,
    playbackRate: number,
    delay: number,
    now: number
  ) {
    const rate = Math.max(0.25, Math.min(4.0, playbackRate));
    const vol = Math.max(0, Math.min(1.1, volume));
    if (node.isPlaying) node.stop();
    node.setBuffer(buf);
    node.setPlaybackRate(rate);
    node.gain.gain.cancelScheduledValues(now);
    node.gain.gain.setValueAtTime(vol, now);
    node.play(Math.max(0, delay));
    const src = node.source as AudioBufferSourceNode | null;
    if (src && src.playbackRate) {
      src.playbackRate.cancelScheduledValues(now);
      src.playbackRate.setValueAtTime(rate, now);
    }
  }

  private playUiBuffer(
    buf: AudioBuffer | null,
    volume: number,
    playbackRate = 1,
    delay = 0,
    allowSteal = false
  ) {
    if (!buf || this.muted) return;
    const ctx = this.ensureRunningContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const slot = this.pickIdleSlot(this.uiPool, now, allowSteal);
    if (!slot) return;

    try {
      this.startSlotPlayback(slot.node, buf, volume, playbackRate, delay, now);
      slot.busyUntil = now + delay + buf.duration / Math.max(0.25, playbackRate) + 0.02;
    } catch {
      // ignore transient state errors
    }
  }

  private computeFallbackWorldPos(pan: number, volume: number): THREE.Vector3 {
    const cam = this.attachedCamera;
    if (!cam) {
      _fallbackWorldPos.set(pan * 4, 1.5, -3.5);
      return _fallbackWorldPos;
    }
    cam.getWorldPosition(_camWorldPos);
    cam.getWorldDirection(_camForward);
    _camRight.crossVectors(_camForward, _camUp).normalize();

    // Map legacy normalized volume (0.02..1) + stereo pan (-0.95..0.95) into local 3D point inside dome
    const clampedVol = Math.max(0.05, Math.min(1, volume));
    const clampedPan = Math.max(-0.92, Math.min(0.92, Number.isFinite(pan) ? pan : 0));
    const dist = 3.2 + (1 - Math.sqrt(clampedVol)) * 11.5;
    const az = clampedPan * 1.15;

    _fallbackWorldPos
      .copy(_camWorldPos)
      .addScaledVector(_camForward, Math.cos(az) * dist)
      .addScaledVector(_camRight, Math.sin(az) * dist);

    if (this.worldRoot) {
      this.worldRoot.worldToLocal(_fallbackWorldPos);
    }
    return _fallbackWorldPos;
  }

  private playSpatialBuffer(
    buf: AudioBuffer | null,
    volume: number,
    panFallback: number,
    worldPos?: THREE.Vector3,
    playbackRate = 1,
    priority = false
  ) {
    if (!buf || this.muted) return;
    const ctx = this.ensureRunningContext();
    if (!ctx) return;

    if (!this.worldRoot || this.spatialPool.length === 0) {
      this.playUiBuffer(buf, volume * 0.72, playbackRate, 0, priority);
      return;
    }

    const now = ctx.currentTime;
    const slot = this.pickIdleSlot(this.spatialPool, now, priority);
    if (!slot) return;

    const pos = worldPos ?? this.computeFallbackWorldPos(panFallback, volume);
    const playVol = worldPos ? Math.max(0.05, Math.min(1.0, volume)) : Math.max(0.18, Math.min(1.0, 0.38 + volume * 0.62));

    try {
      if (slot.node.isPlaying) slot.node.stop();
      slot.node.position.copy(pos);
      slot.node.updateMatrixWorld();
      this.startSlotPlayback(slot.node, buf, playVol, playbackRate, 0, now);
      slot.busyUntil = now + buf.duration / Math.max(0.3, playbackRate) + 0.02;
    } catch {
      // ignore
    }
  }

  // ===========================================================================
  // Soft Christmas Carol Suite (Pure Three.js Audio + Lookahead Scheduler)
  // ===========================================================================
  private pickBaseBufferAndRate(
    family: 'pad' | 'harp' | 'celesta' | 'chime',
    freq: number
  ): { buf: AudioBuffer | null; rate: number } {
    const baseList =
      family === 'pad'
        ? PAD_BASE_NOTES
        : family === 'harp'
          ? HARP_BASE_NOTES
          : family === 'celesta'
            ? CELESTA_BASE_NOTES
            : CHIME_BASE_NOTES;

    let bestNote: string = baseList[0];
    let bestBaseFreq = noteToFreq(bestNote);
    let bestDist = Math.abs(Math.log2(freq / bestBaseFreq));

    for (let i = 1; i < baseList.length; i++) {
      const n = baseList[i];
      const bf = noteToFreq(n);
      const d = Math.abs(Math.log2(freq / bf));
      if (d < bestDist) {
        bestDist = d;
        bestNote = n;
        bestBaseFreq = bf;
      }
    }

    const rate = freq / bestBaseFreq;
    if (family === 'pad') {
      const buf = this.getOrBakeBuffer(`carol_pad_${bestNote}`, 2.6, (data, sr, len) => {
        const w = 2 * Math.PI * bestBaseFreq;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.42) * Math.exp(-t * 0.72);
          const s =
            Math.sin(w * t) * 0.68 +
            Math.sin(w * 2 * t) * 0.22 * Math.exp(-t * 0.45) +
            Math.sin(w * 3 * t) * 0.08 * Math.exp(-t * 0.8);
          data[i] = Math.tanh(s * 0.9) * env * 0.34;
        }
      });
      return { buf, rate };
    }
    if (family === 'harp') {
      const buf = this.getOrBakeBuffer(`carol_harp_${bestNote}`, 1.25, (data, sr, len) => {
        const w = 2 * Math.PI * bestBaseFreq;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.012) * Math.exp(-t * 2.7);
          const s =
            Math.sin(w * t) * 0.72 +
            Math.sin(w * 2 * t) * 0.24 * Math.exp(-t * 4.5) +
            Math.sin(w * 3 * t) * 0.1 * Math.exp(-t * 7.2);
          data[i] = s * env * 0.36;
        }
      });
      return { buf, rate };
    }
    if (family === 'celesta') {
      const buf = this.getOrBakeBuffer(`carol_cel_${bestNote}`, 1.35, (data, sr, len) => {
        const w = 2 * Math.PI * bestBaseFreq;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const env = Math.min(1, t / 0.006) * Math.exp(-t * 2.85);
          const ping =
            Math.sin(w * t) * 0.76 +
            Math.sin(w * 2.0 * t) * 0.22 * Math.exp(-t * 5.2) +
            Math.sin(w * 4.0 * t) * 0.12 * Math.exp(-t * 14.0);
          data[i] = ping * env * 0.42;
        }
      });
      return { buf, rate };
    }
    const buf = this.getOrBakeBuffer(`carol_chime_${bestNote}`, 1.9, (data, sr, len) => {
      const w = 2 * Math.PI * bestBaseFreq;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = Math.min(1, t / 0.008) * Math.exp(-t * 1.95);
        const bell =
          Math.sin(w * t) * 0.68 +
          Math.sin(w * 2.0 * t) * 0.24 * Math.exp(-t * 3.1) +
          Math.sin(w * 3.01 * t) * 0.12 * Math.exp(-t * 5.5);
        data[i] = bell * env * 0.38;
      }
    });
    return { buf, rate };
  }

  private getCarolSleighBuffer(): AudioBuffer | null {
    return this.getOrBakeBuffer('carol_sleigh', 0.16, (data, sr, len) => {
      const partials = [3950, 4420, 5180, 5940, 6680];
      let seed = 1337;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = Math.min(1, t / 0.005) * Math.exp(-t * 24);
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        let bell = 0;
        for (let p = 0; p < partials.length; p++) {
          bell += Math.sin(2 * Math.PI * partials[p] * t) * 0.2;
        }
        data[i] = (bell * 0.72 + n * 0.14) * env * 0.22;
      }
    });
  }

  private warmUpCarolBuffers() {
    for (const n of PAD_BASE_NOTES) this.pickBaseBufferAndRate('pad', noteToFreq(n));
    for (const n of HARP_BASE_NOTES) this.pickBaseBufferAndRate('harp', noteToFreq(n));
    for (const n of CELESTA_BASE_NOTES) this.pickBaseBufferAndRate('celesta', noteToFreq(n));
    for (const n of CHIME_BASE_NOTES) this.pickBaseBufferAndRate('chime', noteToFreq(n));
    this.getCarolSleighBuffer();
  }

  private enqueueNextCarolSection(startAt: number) {
    const sectionIdx = this.carolBarIndex % CAROL_SUITE.length;
    const passIdx = Math.floor(this.carolBarIndex / CAROL_SUITE.length);
    const section = CAROL_SUITE[sectionIdx];
    this.carolBarIndex = (this.carolBarIndex + 1) % (CAROL_SUITE.length * 6);

    const isDreamyPass = passIdx % 2 === 1;
    const isSparseHarpPass = passIdx % 3 === 2;
    const padScale = isDreamyPass ? 0.85 : 1.0;
    const harpScale = isSparseHarpPass ? 0.85 : 1.0;

    for (const pad of section.padEvents) {
      const perVoice = (0.14 * padScale) / Math.max(1, Math.sqrt(pad.notes.length));
      for (const n of pad.notes) {
        this.pendingCarolNotes.push({
          instrument: 'pad',
          freq: noteToFreq(n),
          when: startAt + pad.offset,
          vol: perVoice,
        });
      }
    }

    section.harpEvents.forEach((harp, idx) => {
      if (isSparseHarpPass && idx % 4 === 3) return;
      this.pendingCarolNotes.push({
        instrument: 'harp',
        freq: noteToFreq(harp.note),
        when: startAt + harp.offset,
        vol: harp.vel * 0.36 * harpScale,
      });
    });

    for (const step of section.melody) {
      this.pendingCarolNotes.push({
        instrument: 'celesta',
        freq: noteToFreq(step.note),
        when: startAt + step.offset,
        vol: step.vel * 0.46,
      });
      if (step.shimmer) {
        this.pendingCarolNotes.push({
          instrument: 'chime',
          freq: noteToFreq(step.shimmer),
          when: startAt + step.offset + 0.008,
          vol: (isDreamyPass ? 0.12 : 0.16),
        });
      }
    }

    section.sleighOffsets.forEach((sOff, idx) => {
      if (isDreamyPass && idx % 2 === 1) return;
      this.pendingCarolNotes.push({
        instrument: 'sleigh',
        freq: 1,
        when: startAt + sOff,
        vol: isDreamyPass ? 0.16 : 0.22,
      });
    });

    if (section.chimeEvents) {
      for (const ch of section.chimeEvents) {
        const perVoice = (ch.vel * 0.26) / Math.max(1, Math.sqrt(ch.notes.length));
        for (const n of ch.notes) {
          this.pendingCarolNotes.push({
            instrument: 'chime',
            freq: noteToFreq(n),
            when: startAt + ch.offset,
            vol: perVoice,
          });
        }
      }
    }

    this.pendingCarolNotes.sort((a, b) => a.when - b.when);
    this.carolCursorTime = startAt + section.durationSec;
  }

  private clearAmbientTimer() {
    if (this.ambientTimerId !== null) {
      window.clearTimeout(this.ambientTimerId);
      this.ambientTimerId = null;
    }
  }

  private scheduleAmbientTick(delayMs: number) {
    if (!this.ambientRunning) return;
    this.clearAmbientTimer();
    this.ambientTimerId = window.setTimeout(() => {
      this.ambientTimerId = null;
      if (!this.ambientRunning) return;

      const listener = this.listener;
      if (!listener || listener.context.state !== 'running' || this.muted || this.musicMuted) {
        this.carolCursorTime = 0;
        this.pendingCarolNotes = [];
        this.scheduleAmbientTick(900);
        return;
      }

      const ctx = listener.context;
      const now = ctx.currentTime;
      const horizon = now + 0.85;

      if (this.carolCursorTime < now + 0.05) {
        this.carolCursorTime = now + 0.08;
      }
      while (this.carolCursorTime < horizon + 0.4) {
        this.enqueueNextCarolSection(this.carolCursorTime);
      }

      while (this.pendingCarolNotes.length > 0 && this.pendingCarolNotes[0].when <= horizon) {
        const ev = this.pendingCarolNotes.shift()!;
        const delay = ev.when - now;
        if (delay < -0.08) continue;

        let buf: AudioBuffer | null = null;
        let rate = 1;
        if (ev.instrument === 'sleigh') {
          buf = this.getCarolSleighBuffer();
        } else {
          const picked = this.pickBaseBufferAndRate(ev.instrument, ev.freq);
          buf = picked.buf;
          rate = picked.rate;
        }
        if (!buf) continue;

        const slot = this.pickIdleSlot(this.musicPool, now, false);
        if (!slot) break;

        try {
          const startDelay = Math.max(0.005, delay);
          this.startSlotPlayback(slot.node, buf, ev.vol, rate, startDelay, now);
          slot.busyUntil = now + startDelay + buf.duration / Math.max(0.25, rate);
        } catch {
          // ignore
        }
      }

      this.scheduleAmbientTick(260);
    }, delayMs);
  }

  public startAmbient() {
    if (this.ambientRunning || this.musicMuted || this.muted) return;
    const listener = this.ensureListener();
    if (listener.context.state !== 'running') return;
    this.warmUpCarolBuffers();
    this.ambientRunning = true;
    this.carolCursorTime = listener.context.currentTime + 0.08;
    this.pendingCarolNotes = [];
    this.syncBusGains();
    this.scheduleAmbientTick(40);
  }

  public stopAmbient() {
    this.ambientRunning = false;
    this.clearAmbientTimer();
    this.pendingCarolNotes = [];
    this.carolCursorTime = 0;
    for (const slot of this.musicPool) {
      try {
        if (slot.node.isPlaying) slot.node.stop();
        slot.busyUntil = 0;
      } catch {
        // ignore
      }
    }
  }

  // ===========================================================================
  // Tactile Roulette Wheel & Reveal Ceremonies
  // ===========================================================================
  public playWheelWindup(worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('wheel_windup', 0.36, (data, sr, len) => {
        const toothTimes = [0.018, 0.125, 0.225];
        const toothPitches = [185, 215, 255];
        let seed = 4211;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const noise = (seed / 0xffffffff) * 2 - 1;

          // Leather glove creak sweep
          const creakEnv = t > 0.015 ? Math.min(1, (t - 0.015) / 0.025) * Math.exp(-(t - 0.015) * 9.5) : 0;
          const creakOsc = Math.sin(2 * Math.PI * (620 + t * 1800) * t) * 0.06;
          let out = (noise * 0.14 + creakOsc) * creakEnv;

          for (let k = 0; k < toothTimes.length; k++) {
            const dt = t - toothTimes[k];
            if (dt > 0 && dt < 0.065) {
              const p = toothPitches[k];
              const env = Math.min(1, dt / 0.0015) * Math.exp(-dt * 72);
              const fInst = p * (1 + 1.15 * Math.exp(-dt * 95));
              out += (Math.sin(2 * Math.PI * fInst * dt) * 0.42 + Math.sin(2 * Math.PI * p * 3.1 * dt) * 0.12) * env;
            }
          }
          data[i] = Math.tanh(out * 1.1) * 0.55;
        }
      });

      if (this.insideDome) {
        this.playSpatialBuffer(buf, 0.72, 0, posClone ?? _wheelAnchorPos, 1, true);
      } else {
        this.playUiBuffer(buf, 0.58, 1, 0, true);
      }
    });
  }

  public playPegTick(speedFactor = 0.8, worldPos?: THREE.Vector3) {
    const ctx = this.ensureRunningContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (now - this.lastPegTickTime < 0.032) return;
    this.lastPegTickTime = now;

    const clampedSpeed = Math.max(0.04, Math.min(1.2, speedFactor));
    const suspense = Math.max(0, Math.min(1, (0.36 - clampedSpeed) / 0.32));
    const variantIdx = Math.floor(Math.random() * 3);

    const buf = this.getOrBakeBuffer(`peg_tick_${variantIdx}`, 0.085, (data, sr, len) => {
      const grain = 1 + (variantIdx - 1) * 0.025;
      let seed = 881 + variantIdx * 131;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;

        const woodF = (175 + 120 * Math.exp(-t * 95)) * grain;
        const woodEnv = Math.exp(-t * 48);
        const knockF = (690 + 260 * Math.exp(-t * 140)) * grain;
        const knockEnv = Math.exp(-t * 105);
        const brassEnv = Math.exp(-t * 95);
        const flapEnv = Math.exp(-t * 155);

        const s =
          Math.sin(2 * Math.PI * woodF * t) * 0.44 * woodEnv +
          Math.sin(2 * Math.PI * knockF * t) * 0.3 * knockEnv +
          Math.sin(2 * Math.PI * 1820 * grain * t) * 0.13 * brassEnv +
          n * 0.2 * flapEnv;
        data[i] = Math.tanh(s * 1.15) * 0.52;
      }
    });

    const rate = 0.84 + clampedSpeed * 0.24 - suspense * 0.08;
    const vol = 0.38 + clampedSpeed * 0.14 + suspense * 0.16;

    if (this.insideDome && this.worldRoot && this.wheelSpatialPool.length > 0) {
      const slot = this.pickIdleSlot(this.wheelSpatialPool, now, true);
      if (slot && buf) {
        try {
          if (slot.node.isPlaying) slot.node.stop();
          slot.node.position.copy(worldPos ?? _wheelAnchorPos);
          slot.node.updateMatrixWorld();
          this.startSlotPlayback(slot.node, buf, vol * 1.15, rate, 0, now);
          slot.busyUntil = now + buf.duration / rate;
        } catch {
          // ignore
        }
      }
      return;
    }

    const slot = this.pickIdleSlot(this.wheelUiPool, now, true);
    if (slot && buf) {
      try {
        this.startSlotPlayback(slot.node, buf, vol, rate, 0, now);
        slot.busyUntil = now + buf.duration / rate;
      } catch {
        // ignore
      }
    }
  }

  public playWinChime(worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('win_chime_full', 1.95, (data, sr, len) => {
        const arpNotes = ['G4', 'C5', 'E5', 'G5', 'B5', 'C6', 'E6', 'G6', 'C7'];
        const arpFreqs = arpNotes.map(noteToFreq);
        const chordFreqs = [noteToFreq('C5'), noteToFreq('G5'), noteToFreq('C6'), noteToFreq('E6')];
        const padFreqs = [noteToFreq('C4'), noteToFreq('G4'), noteToFreq('D5'), noteToFreq('E5')];
        let seed = 9187;

        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          let s = 0;

          // Warm velvet pad bloom at 0.0s & 0.36s
          if (t > 0.01) {
            const padEnv = Math.min(1, t / 0.08) * Math.exp(-t * 1.55);
            for (let p = 0; p < padFreqs.length; p++) {
              s += Math.sin(2 * Math.PI * padFreqs[p] * t) * 0.065 * padEnv;
            }
          }

          // Sparkling celesta cascade
          for (let a = 0; a < arpFreqs.length; a++) {
            const dt = t - a * 0.046;
            if (dt > 0) {
              const env = Math.min(1, dt / 0.005) * Math.exp(-dt * 3.1);
              const f = arpFreqs[a];
              s += (Math.sin(2 * Math.PI * f * dt) * 0.14 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.04) * env;
            }
          }

          // Cathedral tubular crown chime at 0.40s
          if (t > 0.4) {
            const dt = t - 0.4;
            const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 1.6);
            for (let c = 0; c < chordFreqs.length; c++) {
              s += Math.sin(2 * Math.PI * chordFreqs[c] * dt) * 0.11 * env;
            }
          }

          // Triple sleigh shake shimmer
          const shakeTimes = [0.05, 0.24, 0.43];
          for (let k = 0; k < shakeTimes.length; k++) {
            const dt = t - shakeTimes[k];
            if (dt > 0 && dt < 0.16) {
              const env = Math.min(1, dt / 0.004) * Math.exp(-dt * 26);
              const ring = Math.sin(2 * Math.PI * 5200 * dt) * 0.5 + Math.sin(2 * Math.PI * 6450 * dt) * 0.5;
              s += (ring * 0.08 + n * 0.05) * env;
            }
          }

          data[i] = Math.tanh(s * 0.95) * 0.62;
        }
      });

      if (this.insideDome && posClone) {
        this.playSpatialBuffer(buf, 0.85, 0, posClone, 1, true);
      } else {
        this.playUiBuffer(buf, 0.62, 1, 0, true);
      }
    });
  }

  public playGiftLaunch() {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('gift_launch', 0.62, (data, sr, len) => {
        const notes = [noteToFreq('G5'), noteToFreq('B5'), noteToFreq('D6')];
        const times = [0.05, 0.16, 0.27];
        let seed = 31337;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          const swooshEnv = Math.sin(Math.min(1, t / 0.36) * Math.PI) * Math.exp(-t * 2.8);
          let s = (n * 0.11 + Math.sin(2 * Math.PI * (520 + Math.sin(t * 9) * 320) * t) * 0.06) * swooshEnv;

          for (let k = 0; k < 3; k++) {
            const dt = t - times[k];
            if (dt > 0) {
              s += Math.sin(2 * Math.PI * notes[k] * dt) * Math.exp(-dt * 6.5) * 0.16;
            }
          }
          // Velvet cushion landing squish ~0.44s
          if (t > 0.44) {
            const dt = t - 0.44;
            const thumpEnv = Math.exp(-dt * 24);
            s += Math.sin(2 * Math.PI * (145 * (1 + Math.exp(-dt * 45))) * dt) * thumpEnv * 0.3;
          }
          data[i] = Math.tanh(s) * 0.56;
        }
      });
      this.playUiBuffer(buf, 0.58, 1, 0, true);
    });
  }

  public playGiftShakePeek() {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('gift_shake_peek', 0.48, (data, sr, len) => {
        const padNotes = [noteToFreq('E5'), noteToFreq('G5'), noteToFreq('B5')];
        const padTimes = [0.03, 0.13, 0.23];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          let s = 0;
          for (const tapT of [0.05, 0.21]) {
            const dt = t - tapT;
            if (dt > 0 && dt < 0.08) {
              s += Math.sin(2 * Math.PI * 270 * dt) * Math.exp(-dt * 55) * 0.28;
            }
          }
          for (let k = 0; k < 3; k++) {
            const dt = t - padTimes[k];
            if (dt > 0) {
              s += Math.sin(2 * Math.PI * padNotes[k] * dt) * Math.min(1, dt / 0.015) * Math.exp(-dt * 6.0) * 0.16;
            }
          }
          data[i] = Math.tanh(s) * 0.54;
        }
      });
      this.playUiBuffer(buf, 0.56, 1, 0, true);
    });
  }

  public playGiftPopAndReveal() {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('gift_pop_reveal', 1.6, (data, sr, len) => {
        const notes = ['G5', 'C6', 'E6', 'G6', 'B6', 'C7'].map(noteToFreq);
        const chord = ['C6', 'E6', 'G6', 'C7'].map(noteToFreq);
        let seed = 7741;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          let s = 0;

          // Latch + Pop
          if (t > 0.01 && t < 0.08) {
            s += Math.sin(2 * Math.PI * 1780 * (t - 0.01)) * Math.exp(-(t - 0.01) * 75) * 0.24;
          }
          if (t > 0.022 && t < 0.24) {
            const dt = t - 0.022;
            s += Math.sin(2 * Math.PI * (345 * Math.exp(-dt * 12) + 95) * dt) * Math.exp(-dt * 18) * 0.45;
          }
          // Confetti fairy dust burst
          if (t > 0.05 && t < 0.35) {
            const dt = t - 0.05;
            s += (n * 0.16 + Math.sin(2 * Math.PI * 5600 * dt) * 0.09) * Math.exp(-dt * 16);
          }
          // Rising celesta cascade
          for (let k = 0; k < notes.length; k++) {
            const dt = t - (0.06 + k * 0.044);
            if (dt > 0) {
              s += Math.sin(2 * Math.PI * notes[k] * dt) * Math.exp(-dt * 3.0) * 0.14;
            }
          }
          // Golden reveal chord crown
          if (t > 0.32) {
            const dt = t - 0.32;
            const env = Math.min(1, dt / 0.01) * Math.exp(-dt * 1.85);
            for (let c = 0; c < chord.length; c++) {
              s += Math.sin(2 * Math.PI * chord[c] * dt) * 0.12 * env;
            }
          }
          data[i] = Math.tanh(s) * 0.6;
        }
      });
      this.playUiBuffer(buf, 0.65, 1, 0, true);
    });
  }

  public playSnowGlobeShake() {
    this.withRunningContext(() => {
      const cascades = [
        ['C6', 'E6', 'G6', 'C7'],
        ['G5', 'B5', 'D6', 'G6'],
        ['F5', 'A5', 'C6', 'E6'],
      ];
      const variant = Math.floor(Math.random() * cascades.length);

      const buf = this.getOrBakeBuffer(`snow_shake_${variant}`, 0.78, (data, sr, len) => {
        const freqs = cascades[variant].map(noteToFreq);
        let seed = 5501 + variant * 73;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.8 + n * 0.2;

          const swirlEnv = Math.min(1, t / 0.04) * Math.exp(-t * 4.5);
          let s = (lp * 0.24 + n * 0.06) * swirlEnv;

          for (let k = 0; k < freqs.length; k++) {
            const dt = t - (0.015 + k * 0.042);
            if (dt > 0) {
              s += Math.sin(2 * Math.PI * freqs[k] * dt) * Math.exp(-dt * 4.2) * 0.18;
            }
          }
          data[i] = Math.tanh(s) * 0.56;
        }
      });

      this.playUiBuffer(buf, 0.58, 1, 0, true);
    });
  }

  // ===========================================================================
  // Foreground & Interactive Gameplay SFX
  // ===========================================================================
  public playUiClick() {
    this.withRunningContext(() => {
      const v = Math.random() < 0.5 ? 0 : 1;
      const buf = this.getOrBakeBuffer(`ui_click_${v}`, 0.048, (data, sr, len) => {
        const fW = v === 0 ? 275 : 292;
        const fB = v === 0 ? 1140 : 1210;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          const s =
            Math.sin(2 * Math.PI * (fW * (1 + 0.9 * Math.exp(-t * 140))) * t) * Math.exp(-t * 95) * 0.45 +
            Math.sin(2 * Math.PI * fB * t) * Math.exp(-t * 80) * 0.22;
          data[i] = s * 0.55;
        }
      });
      this.playUiBuffer(buf, 0.44, 1, 0, true);
    });
  }

  public playItemSelect(slotIndex = 0) {
    this.withRunningContext(() => {
      const baseFreq = noteToFreq('C5');
      const slotNotes = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6'];
      const targetNote = slotNotes[((slotIndex % slotNotes.length) + slotNotes.length) % slotNotes.length];
      const rate = noteToFreq(targetNote) / baseFreq;

      const buf = this.getOrBakeBuffer('item_select_c5', 0.16, (data, sr, len) => {
        let seed = 2025;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          const rustle = n * Math.exp(-t * 90) * 0.14;
          const marimba =
            (Math.sin(2 * Math.PI * baseFreq * t) * 0.46 +
              Math.sin(2 * Math.PI * baseFreq * 2 * t) * 0.14 * Math.exp(-t * 28)) *
            Math.exp(-t * 18);
          data[i] = (rustle + marimba) * 0.56;
        }
      });
      this.playUiBuffer(buf, 0.48, rate, 0, true);
    });
  }

  public playCarrotPickup() {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('carrot_pickup', 0.34, (data, sr, len) => {
        const g5 = noteToFreq('G5');
        const c6 = noteToFreq('C6');
        let seed = 4040;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          const rustle = n * Math.exp(-t * 42) * 0.12;
          const n1 = Math.sin(2 * Math.PI * g5 * t) * Math.exp(-t * 11) * 0.28;
          const dt2 = t - 0.056;
          const n2 = dt2 > 0 ? Math.sin(2 * Math.PI * c6 * dt2) * Math.exp(-dt2 * 8.5) * 0.34 : 0;
          data[i] = Math.tanh(rustle + n1 + n2) * 0.56;
        }
      });
      this.playUiBuffer(buf, 0.54, 1, 0, true);
    });
  }

  public playTelescopeZoom(zoomIn: boolean, zoomNorm = 0.5) {
    this.withRunningContext((ctx) => {
      const now = ctx.currentTime;
      if (now - this.lastTelescopeTime < 0.04) return;
      this.lastTelescopeTime = now;

      const clamped = Math.max(0, Math.min(1, Number.isFinite(zoomNorm) ? zoomNorm : 0.5));
      const key = zoomIn ? 'tele_in' : 'tele_out';
      const buf = this.getOrBakeBuffer(key, 0.14, (data, sr, len) => {
        let seed = zoomIn ? 111 : 222;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          const gear = Math.sin(2 * Math.PI * 1350 * t) * Math.exp(-t * 95) * 0.24;
          const slide = n * Math.exp(-t * 50) * 0.1;
          const fSweep = 720 * (zoomIn ? 1 + t * 1.4 : 1 - t * 1.1);
          const glass = Math.sin(2 * Math.PI * fSweep * t) * Math.exp(-t * 18) * 0.26;
          data[i] = (gear + slide + glass) * 0.52;
        }
      });
      this.playUiBuffer(buf, 0.42, 0.85 + clamped * 0.38, 0, true);
    });
  }

  public playBenchSit(sitDown: boolean) {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer(sitDown ? 'bench_sit' : 'bench_stand', 0.36, (data, sr, len) => {
        const f1 = noteToFreq(sitDown ? 'D5' : 'G4');
        const f2 = noteToFreq(sitDown ? 'G4' : 'D5');
        let seed = 909;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.78 + n * 0.22;

          const woodF = sitDown ? 132 : 168;
          const wood = Math.sin(2 * Math.PI * woodF * (1 + 0.5 * Math.exp(-t * 35)) * t) * Math.exp(-t * 22) * 0.32;
          const cloth = lp * Math.min(1, t / 0.02) * Math.exp(-t * 14) * 0.22;
          const cue1 = Math.sin(2 * Math.PI * f1 * t) * Math.exp(-t * 12) * 0.14;
          const dt2 = t - 0.06;
          const cue2 = dt2 > 0 ? Math.sin(2 * Math.PI * f2 * dt2) * Math.exp(-dt2 * 10) * 0.16 : 0;
          data[i] = Math.tanh(wood + cloth + cue1 + cue2) * 0.54;
        }
      });
      this.playUiBuffer(buf, 0.52, 1, 0, true);
    });
  }

  public playCampfireWarm(start: boolean, worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer(start ? 'fire_warm_enter' : 'fire_warm_leave', 0.66, (data, sr, len) => {
        let seed = start ? 606 : 707;
        let brown = 0;
        const notes = start
          ? [noteToFreq('F4'), noteToFreq('C5'), noteToFreq('A5')]
          : [noteToFreq('G4'), noteToFreq('D4')];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          brown = brown * 0.9 + n * 0.1;

          const swell = Math.min(1, t / 0.08) * Math.exp(-t * (start ? 3.2 : 4.5));
          let s = brown * (start ? 0.52 : 0.34) * swell;

          if (start) {
            s += (Math.sin(2 * Math.PI * notes[0] * t) + Math.sin(2 * Math.PI * notes[1] * t)) * Math.exp(-t * 4.0) * 0.11;
            if (t > 0.11) {
              s += Math.sin(2 * Math.PI * notes[2] * (t - 0.11)) * Math.exp(-(t - 0.11) * 4.2) * 0.14;
            }
            for (const pt of [0.09, 0.24]) {
              const dt = t - pt;
              if (dt > 0 && dt < 0.022) s += n * Math.exp(-dt * 150) * 0.18;
            }
          } else {
            s += Math.sin(2 * Math.PI * notes[0] * t) * Math.exp(-t * 6.5) * 0.12;
            if (t > 0.08) s += Math.sin(2 * Math.PI * notes[1] * (t - 0.08)) * Math.exp(-(t - 0.08) * 5.0) * 0.12;
          }
          data[i] = Math.tanh(s) * 0.55;
        }
      });

      if (posClone) {
        this.playSpatialBuffer(buf, 0.62, 0, posClone, 1, true);
      } else {
        this.playUiBuffer(buf, 0.54, 1, 0, true);
      }
    });
  }

  public playFlightToggle(takingOff: boolean) {
    if (!this.insideDome) return;
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer(takingOff ? 'flight_takeoff' : 'flight_land', 0.42, (data, sr, len) => {
        let seed = takingOff ? 3113 : 4224;
        let lp = 0;
        const notes = takingOff
          ? [noteToFreq('E5'), noteToFreq('G5'), noteToFreq('B5'), noteToFreq('E6')]
          : [noteToFreq('B5'), noteToFreq('G5'), noteToFreq('E5')];
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.84 + n * 0.16;

          const airEnv = Math.sin(Math.min(1, t / 0.28) * Math.PI) * Math.exp(-t * 4.8);
          let s = lp * 0.24 * airEnv;

          for (let k = 0; k < notes.length; k++) {
            const dt = t - k * (takingOff ? 0.042 : 0.048);
            if (dt > 0) {
              const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 6.2);
              s += Math.sin(2 * Math.PI * notes[k] * dt) * env * (takingOff ? 0.17 : 0.13);
            }
          }
          data[i] = Math.tanh(s) * 0.5;
        }
      });
      this.playUiBuffer(buf, takingOff ? 0.44 : 0.36, 1, 0, true);
    });
  }

  public playSnowballThrow(worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('snowball_throw', 0.21, (data, sr, len) => {
        let seed = 1091;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.7 + n * 0.3;

          const mitten = Math.sin(2 * Math.PI * 185 * (1 + 0.6 * Math.exp(-t * 65)) * t) * Math.exp(-t * 44) * 0.28;
          const whooshEnv = Math.sin(Math.min(1, t / 0.18) * Math.PI) * Math.exp(-t * 7.5);
          const air = (lp * 0.48 + n * 0.15) * whooshEnv;
          data[i] = Math.tanh(mitten + air) * 0.56;
        }
      });

      if (posClone) {
        this.playSpatialBuffer(buf, 0.58, 0, posClone, 0.96 + Math.random() * 0.08, true);
      } else {
        this.playUiBuffer(buf, 0.52, 0.96 + Math.random() * 0.08, 0, true);
      }
    });
  }

  public playSnowballImpact(hitCenter = false, worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const key = hitCenter ? 'snowball_hit_center' : 'snowball_hit_soft';
      const dur = hitCenter ? 0.72 : 0.24;
      const buf = this.getOrBakeBuffer(key, dur, (data, sr, len) => {
        const bellFreqs = ['C5', 'G5', 'C6', 'E6'].map(noteToFreq);
        let seed = hitCenter ? 3331 : 2221;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.72 + n * 0.28;

          const thud = Math.sin(2 * Math.PI * (112 * (1 + Math.exp(-t * 50))) * t) * Math.exp(-t * 28) * 0.42;
          const spray = (lp * 0.36 + n * 0.14) * Math.exp(-t * 17);
          let s = thud + spray;

          if (hitCenter) {
            const bellEnv = Math.min(1, t / 0.005) * Math.exp(-t * 3.4);
            for (let b = 0; b < bellFreqs.length; b++) {
              s += Math.sin(2 * Math.PI * bellFreqs[b] * t) * 0.11 * bellEnv;
            }
          }
          data[i] = Math.tanh(s) * 0.58;
        }
      });

      if (posClone) {
        this.playSpatialBuffer(buf, hitCenter ? 0.85 : 0.65, 0, posClone, 0.95 + Math.random() * 0.1, hitCenter);
      } else {
        this.playUiBuffer(buf, hitCenter ? 0.62 : 0.48, 0.95 + Math.random() * 0.1, 0, true);
      }
    });
  }

  public playPlayerSnowballHit() {
    this.withRunningContext(() => {
      const buf = this.getOrBakeBuffer('player_snowball_hit', 0.24, (data, sr, len) => {
        let seed = 8842;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.7 + n * 0.3;

          const thump = Math.sin(2 * Math.PI * (138 * (1 + 1.1 * Math.exp(-t * 42))) * t) * Math.exp(-t * 18) * 0.46;
          const splat = (lp * 0.4 + n * 0.16) * Math.exp(-t * 14);
          const wobbleF = 390 * Math.exp(-t * 3.2);
          const wobble = Math.sin(2 * Math.PI * wobbleF * t) * Math.exp(-t * 13) * 0.2;
          data[i] = Math.tanh(thump + splat + wobble) * 0.6;
        }
      });
      this.playUiBuffer(buf, 0.6, 1, 0, true);
    });
  }

  public playSignpostHit(hasBell = false, worldPos?: THREE.Vector3) {
    const posClone = worldPos ? worldPos.clone() : undefined;
    this.withRunningContext(() => {
      const key = hasBell ? 'signpost_bell' : 'signpost_wood';
      const buf = this.getOrBakeBuffer(key, hasBell ? 0.72 : 0.24, (data, sr, len) => {
        const bellFreqs = ['C6', 'G6', 'C7'].map(noteToFreq);
        let seed = 7711;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;

          const wood1 = Math.sin(2 * Math.PI * (255 * (1 + 0.7 * Math.exp(-t * 75))) * t) * Math.exp(-t * 26) * 0.42;
          const wood2 = Math.sin(2 * Math.PI * 430 * t) * Math.exp(-t * 34) * 0.22;
          const puff = n * Math.exp(-t * 32) * 0.16;
          let s = wood1 + wood2 + puff;
          if (hasBell && t > 0.015) {
            const dt = t - 0.015;
            const env = Math.exp(-dt * 3.5);
            for (let k = 0; k < bellFreqs.length; k++) {
              s += Math.sin(2 * Math.PI * bellFreqs[k] * dt) * 0.12 * env;
            }
          }
          data[i] = Math.tanh(s) * 0.56;
        }
      });

      if (posClone) {
        this.playSpatialBuffer(buf, 0.72, 0, posClone, 0.96 + Math.random() * 0.08, true);
      } else {
        this.playUiBuffer(buf, 0.54, 0.96 + Math.random() * 0.08, 0, true);
      }
    });
  }

  // ===========================================================================
  // 3D Spatial Village Emitters (Pooled THREE.PositionalAudio)
  // ===========================================================================
  public playTreatMunch(pan: number, volume: number, crisp = true, worldPos?: THREE.Vector3) {
    if (!this.ensureRunningContext() || !this.reserveVoiceSlot(360, false)) return;
    const key = crisp ? 'treat_munch_crisp' : 'treat_munch_soft';
    const buf = this.getOrBakeBuffer(key, 0.34, (data, sr, len) => {
      const bites = crisp ? [0, 0.072, 0.145, 0.225] : [0, 0.085, 0.175];
      let seed = crisp ? 4141 : 5151;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        lp = lp * (crisp ? 0.55 : 0.8) + n * (crisp ? 0.45 : 0.2);

        let env = 0;
        let snap = 0;
        for (let b = 0; b < bites.length; b++) {
          const dt = t - bites[b];
          if (dt >= 0 && dt < 0.065) {
            env += Math.min(1, dt / 0.004) * Math.exp(-dt * 42);
            if (crisp) snap += Math.sin(2 * Math.PI * 440 * dt) * Math.exp(-dt * 85) * 0.16;
          }
        }
        data[i] = Math.tanh(lp * env * 0.55 + snap) * 0.46;
      }
    });
    this.playSpatialBuffer(buf, Math.max(0.05, volume), pan, worldPos, 0.95 + Math.random() * 0.1, false);
  }

  public playElfSnowballThrow(pan: number, volume: number, worldPos?: THREE.Vector3) {
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(250, false)) return;
    const buf = this.getOrBakeBuffer('elf_sb_throw', 0.24, (data, sr, len) => {
      let seed = 6262;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        lp = lp * 0.72 + n * 0.28;

        const whoosh = lp * Math.sin(Math.min(1, t / 0.16) * Math.PI) * Math.exp(-t * 8) * 0.4;
        const flick = Math.sin(2 * Math.PI * 240 * (1 + 0.5 * Math.exp(-t * 60)) * t) * Math.exp(-t * 48) * 0.24;
        const bell = t > 0.028 ? Math.sin(2 * Math.PI * 2320 * (t - 0.028)) * Math.exp(-(t - 0.028) * 18) * 0.14 : 0;
        data[i] = Math.tanh(whoosh + flick + bell) * 0.48;
      }
    });
    this.playSpatialBuffer(buf, volume * 0.75, pan, worldPos, 0.95 + Math.random() * 0.1, false);
  }

  public playElfMurmur(
    pan: number,
    volume: number,
    pitchMul = 1,
    mood: ElfMurmurMood = 'mumble',
    worldPos?: THREE.Vector3
  ) {
    const priority = mood === 'chuckle' || mood === 'startle';
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(420, priority)) return;

    const clampedPitch = Math.max(0.6, Math.min(1.5, Number.isFinite(pitchMul) ? pitchMul : 1));
    const buf = this.getOrBakeBuffer(`elf_${mood}`, mood === 'whisper' ? 0.34 : 0.44, (data, sr, len) => {
      let seed = 731 + mood.length * 17;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        let s = 0;

        if (mood === 'whisper') {
          const syl = [
            { f1: 450, f2: 520, off: 0, dur: 0.085 },
            { f1: 540, f2: 470, off: 0.105, dur: 0.085 },
            { f1: 480, f2: 560, off: 0.21, dur: 0.09 },
          ];
          for (const step of syl) {
            const dt = t - step.off;
            if (dt > 0 && dt < step.dur) {
              const p = dt / step.dur;
              const env = Math.sin(p * Math.PI);
              const f = step.f1 + (step.f2 - step.f1) * p;
              s += (Math.sin(2 * Math.PI * f * dt) * 0.22 + n * 0.1) * env;
            }
          }
        } else if (mood === 'mumble') {
          const syl = [
            { f: 440, off: 0, dur: 0.085 },
            { f: 560, off: 0.105, dur: 0.085 },
            { f: 495, off: 0.21, dur: 0.085 },
            { f: 610, off: 0.315, dur: 0.09 },
          ];
          for (let k = 0; k < syl.length; k++) {
            const dt = t - syl[k].off;
            if (dt > 0 && dt < syl[k].dur) {
              const p = dt / syl[k].dur;
              const env = Math.sin(p * Math.PI);
              const f = syl[k].f * (1 + (k % 2 === 0 ? 0.1 : -0.08) * p);
              s += (Math.sin(2 * Math.PI * f * dt) * 0.28 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.08) * env;
            }
          }
        } else if (mood === 'chuckle') {
          const hops = [510, 620, 710, 590];
          for (let k = 0; k < hops.length; k++) {
            const dt = t - k * 0.082;
            if (dt > 0 && dt < 0.072) {
              const p = dt / 0.072;
              const env = Math.sin(p * Math.PI) * (1 - k * 0.08);
              const f = hops[k] * (1 + 0.14 * p);
              s += (Math.sin(2 * Math.PI * f * dt) * 0.32 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.09) * env;
            }
          }
          if (t > 0.15) {
            s += Math.sin(2 * Math.PI * 1960 * (t - 0.15)) * Math.exp(-(t - 0.15) * 14) * 0.14;
          }
        } else {
          // startle
          if (t < 0.22) {
            const env = Math.min(1, t / 0.015) * Math.exp(-t * 10);
            const f = t < 0.08 ? 490 + (t / 0.08) * 440 : 930 - ((t - 0.08) / 0.14) * 280;
            s += (Math.sin(2 * Math.PI * f * t) * 0.36 + n * 0.12 * Math.exp(-t * 25)) * env;
          }
        }
        data[i] = Math.tanh(s) * 0.5;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.72, pan, worldPos, clampedPitch, priority);
  }

  public playReindeerSound(
    pan: number,
    volume: number,
    variant: ReindeerSoundVariant = 'snort',
    pitchMul = 1,
    intensity = 1,
    priority = false,
    worldPos?: THREE.Vector3
  ) {
    if (!this.insideDome) return;
    const ctx = this.ensureRunningContext();
    if (!ctx) return;

    const clampedPitch = Math.max(0.65, Math.min(1.5, Number.isFinite(pitchMul) ? pitchMul : 1));
    const clampedIntensity = Math.max(0.25, Math.min(1.3, Number.isFinite(intensity) ? intensity : 1));

    if (variant === 'hoof') {
      const now = ctx.currentTime;
      if (!priority && now - this.lastReindeerHoofTime < 0.125) return;
      if (!priority && !this.reserveVoiceSlot(150, false)) return;
      this.lastReindeerHoofTime = now;

      const idx = Math.floor(Math.random() * 3);
      const buf = this.getOrBakeBuffer(`deer_hoof_${idx}`, 0.14, (data, sr, len) => {
        let seed = 310 + idx * 97;
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const t = i / sr;
          seed = (seed * 1664525 + 1013904223) >>> 0;
          const n = (seed / 0xffffffff) * 2 - 1;
          lp = lp * 0.68 + n * 0.32;

          const thump = Math.sin(2 * Math.PI * (82 * (1 + 0.8 * Math.exp(-t * 70))) * t) * Math.exp(-t * 36) * 0.36;
          const crunch = lp * Math.min(1, t / 0.006) * Math.exp(-t * 24) * 0.32;
          const bell = idx === 2 ? Math.sin(2 * Math.PI * 2060 * t) * Math.exp(-t * 22) * 0.1 : 0;
          data[i] = Math.tanh(thump + crunch + bell) * 0.44;
        }
      });

      this.playSpatialBuffer(
        buf,
        volume * (0.36 + clampedIntensity * 0.28),
        pan,
        worldPos,
        clampedPitch * (0.94 + Math.random() * 0.12),
        priority
      );
      return;
    }

    if (!priority && !this.reserveVoiceSlot(480, false)) return;
    const dur = variant === 'happyFeed' ? 0.68 : variant === 'call' ? 0.46 : 0.36;
    const buf = this.getOrBakeBuffer(`deer_${variant}`, dur, (data, sr, len) => {
      let seed = 419 + variant.length * 41;
      let lp = 0;
      const gMaj = ['G5', 'B5', 'D6', 'G6'].map(noteToFreq);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        lp = lp * 0.78 + n * 0.22;
        let s = 0;

        const addSleigh = (off: number, scale: number, doubleShake = false) => {
          const dt = t - off;
          if (dt > 0 && dt < 0.22) {
            const env = Math.exp(-dt * 15);
            s += (Math.sin(2 * Math.PI * 1318 * dt) * 0.18 + Math.sin(2 * Math.PI * 1977 * dt) * 0.16 + n * 0.06) * env * scale;
          }
          if (doubleShake) {
            const dt2 = t - (off + 0.095);
            if (dt2 > 0 && dt2 < 0.22) {
              const env2 = Math.exp(-dt2 * 15);
              s += (Math.sin(2 * Math.PI * 1648 * dt2) * 0.16 + Math.sin(2 * Math.PI * 2637 * dt2) * 0.14 + n * 0.05) * env2 * scale;
            }
          }
        };

        if (variant === 'jingle') {
          addSleigh(0, 1.0, true);
        } else if (variant === 'snort') {
          const b1 = Math.exp(-t * 22);
          const b2 = t > 0.075 ? Math.exp(-(t - 0.075) * 26) * 0.65 : 0;
          s += lp * (b1 + b2) * 0.38;
          s += Math.sin(2 * Math.PI * (135 * Math.exp(-t * 3.5)) * t) * Math.exp(-t * 16) * 0.22;
        } else if (variant === 'grunt') {
          const env = Math.min(1, t / 0.025) * Math.exp(-t * 7.5);
          const f = 116 - t * 90;
          s += (Math.sin(2 * Math.PI * f * t) * 0.24 + Math.sin(2 * Math.PI * f * 2 * t) * 0.11 + lp * 0.12) * env;
        } else if (variant === 'call') {
          const env = Math.min(1, t / 0.02) * Math.exp(-t * 5.2);
          const f = t < 0.12 ? 188 + (t / 0.12) * 95 : 283 - ((t - 0.12) / 0.24) * 70;
          s += (Math.sin(2 * Math.PI * f * t) * 0.3 + Math.sin(2 * Math.PI * f * 2 * t) * 0.1) * env;
          addSleigh(0.04, 0.55, false);
        } else if (variant === 'leap') {
          s += lp * Math.exp(-t * 14) * 0.26;
          s += Math.sin(2 * Math.PI * (142 * (1 + 0.6 * Math.exp(-t * 35))) * t) * Math.exp(-t * 16) * 0.3;
          addSleigh(0.02, 0.85, true);
        } else if (variant === 'land') {
          s += Math.sin(2 * Math.PI * 76 * t) * Math.exp(-t * 22) * 0.38;
          if (t > 0.045) s += Math.sin(2 * Math.PI * 66 * (t - 0.045)) * Math.exp(-(t - 0.045) * 22) * 0.28;
          s += lp * Math.exp(-t * 16) * 0.26;
          addSleigh(0.03, 0.72, false);
        } else {
          // happyFeed
          s += lp * Math.exp(-t * 18) * 0.22;
          if (t > 0.04 && t < 0.32) {
            const dt = t - 0.04;
            s += Math.sin(2 * Math.PI * (205 + dt * 420) * dt) * Math.exp(-dt * 8) * 0.22;
          }
          for (let k = 0; k < gMaj.length; k++) {
            const dt = t - (0.14 + k * 0.06);
            if (dt > 0) {
              s += Math.sin(2 * Math.PI * gMaj[k] * dt) * Math.exp(-dt * 5.2) * 0.18;
            }
          }
          addSleigh(0.12, 0.75, true);
        }
        data[i] = Math.tanh(s) * 0.52;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.78, pan, worldPos, clampedPitch, priority);
  }

  public playBunnySound(
    pan: number,
    volume: number,
    variant: BunnySoundVariant = 'squeak',
    worldPos?: THREE.Vector3
  ) {
    const priority = variant === 'pet';
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(340, priority)) return;

    const dur = variant === 'pet' ? 0.44 : 0.26;
    const buf = this.getOrBakeBuffer(`bunny_${variant}`, dur, (data, sr, len) => {
      let seed = 919;
      let lp = 0;
      const c6 = noteToFreq('C6');
      const g6 = noteToFreq('G6');
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        lp = lp * 0.65 + n * 0.35;
        let s = 0;

        if (variant === 'squeak') {
          for (const st of [0, 0.105]) {
            const dt = t - st;
            if (dt > 0 && dt < 0.08) {
              const p = dt / 0.08;
              s += Math.sin(2 * Math.PI * (920 * (1 + 0.38 * p)) * dt) * Math.sin(p * Math.PI) * 0.32;
            }
          }
        } else if (variant === 'sniff') {
          for (const st of [0, 0.055, 0.115]) {
            const dt = t - st;
            if (dt > 0 && dt < 0.032) {
              s += lp * Math.sin((dt / 0.032) * Math.PI) * 0.28;
            }
          }
          if (t > 0.13 && t < 0.21) {
            const dt = t - 0.13;
            s += Math.sin(2 * Math.PI * (780 + dt * 2400) * dt) * Math.exp(-dt * 24) * 0.18;
          }
        } else if (variant === 'hop') {
          s += Math.sin(2 * Math.PI * (145 * (1 + 0.6 * Math.exp(-t * 50))) * t) * Math.exp(-t * 32) * 0.32;
          s += lp * Math.exp(-t * 28) * 0.24;
        } else {
          // pet
          if (t > 0.03 && t < 0.22) {
            const dt = t - 0.03;
            s += Math.sin(2 * Math.PI * (860 + dt * 2400) * dt) * Math.exp(-dt * 14) * 0.26;
          }
          if (t > 0.09) s += Math.sin(2 * Math.PI * c6 * (t - 0.09)) * Math.exp(-(t - 0.09) * 8) * 0.18;
          if (t > 0.18) s += Math.sin(2 * Math.PI * g6 * (t - 0.18)) * Math.exp(-(t - 0.18) * 6.5) * 0.18;
        }
        data[i] = Math.tanh(s) * 0.48;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.72, pan, worldPos, 0.94 + Math.random() * 0.12, priority);
  }

  public playFoxSound(
    pan: number,
    volume: number,
    variant: FoxSoundVariant = 'yip',
    worldPos?: THREE.Vector3
  ) {
    const priority = variant === 'pet';
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(360, priority)) return;

    const dur = variant === 'pet' ? 0.48 : 0.34;
    const buf = this.getOrBakeBuffer(`fox_${variant}`, dur, (data, sr, len) => {
      const g5 = noteToFreq('G5');
      const d6 = noteToFreq('D6');
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        let s = 0;

        if (variant === 'yip') {
          for (const st of [0, 0.145]) {
            const dt = t - st;
            if (dt > 0 && dt < 0.11) {
              const p = dt / 0.11;
              const f = p < 0.38 ? 740 * (1 + (p / 0.38) * 0.62) : 1200 * (1 - ((p - 0.38) / 0.62) * 0.44);
              s += (Math.sin(2 * Math.PI * f * dt) * 0.32 + Math.sin(2 * Math.PI * f * 2 * dt) * 0.08) * Math.sin(p * Math.PI);
            }
          }
        } else if (variant === 'chirp') {
          const notes = [620, 760, 680, 840];
          for (let k = 0; k < notes.length; k++) {
            const dt = t - k * 0.068;
            if (dt > 0 && dt < 0.055) {
              const p = dt / 0.055;
              s += Math.sin(2 * Math.PI * notes[k] * (1 + 0.22 * p) * dt) * Math.sin(p * Math.PI) * 0.28;
            }
          }
        } else {
          // pet
          if (t < 0.26) {
            const f = 510 + (t / 0.26) * 440;
            s += Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 8) * 0.28;
          }
          if (t > 0.1) s += Math.sin(2 * Math.PI * g5 * (t - 0.1)) * Math.exp(-(t - 0.1) * 6.5) * 0.18;
          if (t > 0.19) s += Math.sin(2 * Math.PI * d6 * (t - 0.19)) * Math.exp(-(t - 0.19) * 5.5) * 0.18;
        }
        data[i] = Math.tanh(s) * 0.48;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.74, pan, worldPos, 0.94 + Math.random() * 0.12, priority);
  }

  public playOwlSound(
    pan: number,
    volume: number,
    variant: OwlSoundVariant = 'hoot',
    worldPos?: THREE.Vector3
  ) {
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(620, false)) return;

    const patternIdx = variant === 'hoot' ? (Math.random() < 0.5 ? 0 : 1) : 0;
    const key = variant === 'hoot' ? `owl_hoot_${patternIdx}` : 'owl_flap';
    const dur = variant === 'hoot' ? 0.92 : 0.54;

    const buf = this.getOrBakeBuffer(key, dur, (data, sr, len) => {
      let seed = 808 + patternIdx * 37;
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        lp = lp * 0.88 + n * 0.12;
        let s = 0;

        if (variant === 'hoot') {
          const base = 365;
          const pulses =
            patternIdx === 0
              ? [
                  { start: 0, dur: 0.18, f0: base, f1: base * 1.06, amp: 0.34 },
                  { start: 0.31, dur: 0.13, f0: base * 1.08, f1: base * 1.08, amp: 0.3 },
                  { start: 0.5, dur: 0.38, f0: base * 1.07, f1: base * 0.87, amp: 0.4 },
                ]
              : [
                  { start: 0, dur: 0.21, f0: base * 0.96, f1: base * 1.08, amp: 0.35 },
                  { start: 0.33, dur: 0.42, f0: base * 1.06, f1: base * 0.84, amp: 0.4 },
                ];
          for (const h of pulses) {
            const dt = t - h.start;
            if (dt > 0 && dt < h.dur) {
              const p = dt / h.dur;
              const env = Math.sin(Math.min(1, dt / 0.045) * (Math.PI * 0.5)) * Math.sin(Math.min(1, (h.dur - dt) / 0.09) * (Math.PI * 0.5));
              const f = h.f0 + (h.f1 - h.f0) * p;
              s += (Math.sin(2 * Math.PI * f * dt) * h.amp + lp * 0.08) * env;
            }
          }
        } else {
          // 3 soft wing beats
          for (const beatT of [0, 0.155, 0.315]) {
            const dt = t - beatT;
            if (dt > 0 && dt < 0.15) {
              const env = Math.min(1, dt / 0.025) * Math.exp(-dt * 18);
              s += (lp * 0.42 + Math.sin(2 * Math.PI * 72 * dt) * 0.18) * env;
            }
          }
        }
        data[i] = Math.tanh(s) * 0.52;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.78, pan, worldPos, 0.94 + Math.random() * 0.12, false);
  }

  public playOwlHoot() {
    this.playOwlSound(0, 0.78, 'hoot');
  }

  public playCampfireCrackle(pan: number, volume: number, worldPos?: THREE.Vector3) {
    if (!this.insideDome) return;
    const ctx = this.ensureRunningContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastCampfireTime < 0.45) return;
    if (!this.reserveVoiceSlot(420, false)) return;
    this.lastCampfireTime = now;

    const variant = Math.floor(Math.random() * 3);
    const buf = this.getOrBakeBuffer(`campfire_crackle_${variant}`, 0.46, (data, sr, len) => {
      let seed = 1717 + variant * 199;
      let brown = 0;
      const popOffsets = variant === 0 ? [0.02, 0.18] : variant === 1 ? [0.06, 0.25] : [0.03, 0.14, 0.29];
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const n = (seed / 0xffffffff) * 2 - 1;
        brown = brown * 0.91 + n * 0.09;

        const bedEnv = Math.min(1, t / 0.06) * Math.exp(-t * 4.2);
        let s = brown * 0.42 * bedEnv;

        for (let p = 0; p < popOffsets.length; p++) {
          const dt = t - popOffsets[p];
          if (dt > 0 && dt < 0.026) {
            s += (n * 0.34 + Math.sin(2 * Math.PI * (240 + p * 80) * dt) * 0.18) * Math.exp(-dt * 145);
          }
        }
        data[i] = Math.tanh(s) * 0.46;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.64, pan, worldPos, 0.92 + Math.random() * 0.16, false);
  }

  public playMagicalSparkle(pan: number, volume: number, worldPos?: THREE.Vector3) {
    if (!this.insideDome || !this.ensureRunningContext() || !this.reserveVoiceSlot(480, false)) return;

    const variant = Math.floor(Math.random() * 3);
    const chords = [
      ['G5', 'B5', 'D6'],
      ['C6', 'E6', 'G6'],
      ['D6', 'G6', 'B6'],
    ];
    const buf = this.getOrBakeBuffer(`magic_sparkle_${variant}`, 0.56, (data, sr, len) => {
      const freqs = chords[variant].map(noteToFreq);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        let s = 0;
        for (let k = 0; k < freqs.length; k++) {
          const dt = t - k * 0.068;
          if (dt > 0) {
            const env = Math.min(1, dt / 0.008) * Math.exp(-dt * 4.2);
            s += Math.sin(2 * Math.PI * freqs[k] * dt) * env * 0.2;
          }
        }
        data[i] = Math.tanh(s) * 0.46;
      }
    });

    this.playSpatialBuffer(buf, volume * 0.64, pan, worldPos, 0.96 + Math.random() * 0.08, false);
  }
}

export const roletaAudio = new ThreeSpatialAudioEngine();
