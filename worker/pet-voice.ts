// Times in ms, frequencies in Hz. The pitch passes its points at even steps, for noise it is the
// centre of the band. A flutter swings the loudness, a vibrato the pitch.
export type Tone = {
  at: number;
  ms: number;
  wave: number[] | "noise";
  pitch: number[];
  gain: number;
  attack?: number;
  hold?: number;
  q?: number;
  flutter?: { hz: number; depth: number };
  vibrato?: { hz: number; cents: number };
};

// The strength of each harmonic.
const PURE = [1];
const BEAK = [1, 0.1, 0.03];
const THROAT = [1, 0.3, 0.1];
const POUT = [1, 0.5, 0.3, 0.12];

function scaled(shape: number[], hz: number): number[] {
  return shape.map((step) => Math.round(step * hz));
}

// Stays below 2 kHz: calls as high as a real chick's grate when they repeat.
export function coo(at: number, hz: number, gain: number, ms: number): Tone[] {
  const scoop = [0.8, 0.97, 1.01, 1, 1.03];
  return [
    {
      at,
      ms,
      wave: BEAK,
      pitch: scaled(scoop, hz),
      gain,
      attack: ms * 0.3,
      hold: ms * 0.3,
      vibrato: { hz: 6, cents: 18 },
    },
    { at, ms, wave: "noise", pitch: scaled(scoop, hz), gain: gain * 0.3, attack: ms * 0.3, q: 4 },
  ];
}

export function giggle(at: number, hz: number, gain: number, ms: number): Tone[] {
  return [
    {
      at,
      ms,
      wave: BEAK,
      pitch: scaled([0.75, 1, 0.8, 1.08], hz),
      gain,
      attack: ms * 0.2,
      hold: ms * 0.55,
    },
  ];
}

export function mallet(at: number, hz: number, gain: number, ms: number): Tone[] {
  return [
    { at, ms, wave: [1, 0.06], pitch: [hz], gain, attack: 5 },
    { at, ms: ms / 3, wave: PURE, pitch: [hz * 3], gain: gain * 0.12, attack: 3 },
  ];
}

export function nibble(at: number, hz: number): Tone[] {
  const crumb = (delay: number, centre: number, gain: number): Tone => ({
    at: at + delay,
    ms: 28,
    wave: "noise",
    pitch: [centre, centre * 0.75],
    gain,
    attack: 4,
    q: 2,
  });
  return [
    { at, ms: 75, wave: [1, 0.08], pitch: scaled([0.65, 0.95, 1], hz), gain: 0.38, attack: 4 },
    crumb(6, 1500, 0.5),
    crumb(38, 1900, 0.3),
  ];
}

export function gulp(at: number, hz: number, gain: number, ms = 130): Tone[] {
  return [
    {
      at,
      ms,
      wave: [1, 0.12],
      pitch: scaled([0.8, 0.6, 0.75, 1.3, 2], hz),
      gain,
      attack: 12,
      hold: ms * 0.65,
    },
  ];
}

export function sip(at: number, tune: number): Tone[] {
  return [
    {
      at,
      ms: 85,
      wave: "noise",
      pitch: scaled([1700, 2300, 3100], tune),
      gain: 0.7,
      attack: 50,
      q: 5,
      flutter: { hz: 40, depth: 0.5 },
    },
    {
      at: at + 60,
      ms: 65,
      wave: PURE,
      pitch: scaled([700, 850, 1500], tune),
      gain: 0.35,
      attack: 10,
      hold: 25,
    },
  ];
}

export function yawn(at: number, hz: number, gain: number, ms: number): Tone[] {
  const arch = [0.62, 0.8, 1, 1.05, 0.86, 0.6];
  return [
    {
      at,
      ms: ms - 50,
      wave: BEAK,
      pitch: scaled(arch, hz),
      gain,
      attack: ms * 0.3,
      hold: ms * 0.3,
      vibrato: { hz: 8, cents: 45 },
    },
    {
      at,
      ms: ms - 50,
      wave: "noise",
      pitch: scaled(arch, hz),
      gain: gain * 0.6,
      attack: ms * 0.4,
      q: 3,
    },
    { at: at + ms - 60, ms: 60, wave: THROAT, pitch: scaled([0.35, 0.5], hz), gain, attack: 8 },
  ];
}

export function purr(at: number, gain: number, ms: number): Tone {
  return {
    at,
    ms,
    wave: "noise",
    pitch: [700, 950],
    gain,
    attack: ms * 0.6,
    q: 4,
    flutter: { hz: 34, depth: 0.7 },
  };
}

export function whistle(at: number, pitch: number[], gain: number, ms: number): Tone {
  return {
    at,
    ms,
    wave: PURE,
    pitch,
    gain,
    attack: ms * 0.35,
    hold: ms * 0.25,
    vibrato: { hz: 11, cents: 40 },
  };
}

export function snore(at: number, gain: number, ms: number): Tone[] {
  return [
    purr(at, gain * 1.1, ms * 0.5),
    whistle(at + ms * 0.45, [1175, 1568, 1520], gain * 0.3, ms * 0.55),
  ];
}

export function whimper(at: number, hz: number, gain: number, ms: number): Tone[] {
  return [
    {
      at,
      ms,
      wave: THROAT,
      pitch: scaled([0.85, 1.05, 1, 0.85, 0.95], hz),
      gain,
      attack: ms * 0.25,
      hold: ms * 0.45,
      vibrato: { hz: 14, cents: 45 },
    },
  ];
}

export function sigh(at: number, hz: number, gain: number, ms: number): Tone[] {
  const fall = [0.85, 1, 0.9, 0.72, 0.62];
  return [
    {
      at,
      ms,
      wave: BEAK,
      pitch: scaled(fall, hz),
      gain,
      attack: ms * 0.25,
      hold: ms * 0.35,
      vibrato: { hz: 8, cents: 30 },
    },
    {
      at,
      ms,
      wave: "noise",
      pitch: scaled(fall, hz * 2),
      gain: gain * 0.6,
      attack: ms * 0.3,
      q: 3,
    },
  ];
}

export function huff(at: number, hz: number, gain: number, ms: number): Tone[] {
  return [
    {
      at,
      ms,
      wave: POUT,
      pitch: scaled([0.8, 1.1, 1, 0.78], hz),
      gain,
      attack: 14,
      hold: ms * 0.45,
    },
  ];
}

export function boing(at: number, from: number, to: number, gain: number, ms: number): Tone[] {
  return [
    {
      at,
      ms,
      wave: [1, 0.15],
      pitch: [from, from * 1.2, to],
      gain,
      attack: 15,
      hold: ms * 0.5,
      vibrato: { hz: 22, cents: 90 },
    },
  ];
}

// The sources that the page starts for a tone.
export function sources({ flutter, vibrato }: Tone): number {
  return 1 + (flutter ? 1 : 0) + (vibrato ? 1 : 0);
}
