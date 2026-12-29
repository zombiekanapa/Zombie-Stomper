export const SR = 44100;
const LIMIT = 10 ** (-1 / 20);

export type KickParams = {
  startHz: number;
  bodyHz: number;
  pitchDecay: number;
  ampDecay: number;
  drive: number;
  fold: number;
  click: number;
  punch: number;
  tone: number;
  wobbleRate: number;
  wobbleDepth: number;
  level: number;
  length: number;
  accent: number;
  transient: number;
  harmonics: number;
  ring: number;
  ringHz: number;
  lfoRate: number;
  lfoDepth: number;
  pitch: number;
};

export type Layer = {
  on: boolean;
  wet: number;
  slave: boolean;
  shift: number;
  params: KickParams;
};

export type Patch = {
  master: KickParams;
  b: Layer;
  c: Layer;
};

export const DEFAULTS: KickParams = {
  startHz: 280,
  bodyHz: 48,
  pitchDecay: 28,
  ampDecay: 220,
  drive: 9,
  fold: 0.15,
  click: 0.35,
  punch: 0.55,
  tone: 0.35,
  wobbleRate: 0,
  wobbleDepth: 0,
  level: 0.9,
  length: 0.55,
  accent: 0.4,
  transient: 0.25,
  harmonics: 0.12,
  ring: 0,
  ringHz: 80,
  lfoRate: 0,
  lfoDepth: 0,
  pitch: 0,
};

function voice(over: Partial<KickParams>): KickParams {
  return { ...DEFAULTS, ...over };
}

export const FACTORY: { name: string; params: KickParams }[] = [
  { name: "DOME 95", params: voice({}) },
  {
    name: "ROTTERDAM",
    params: voice({
      startHz: 420,
      bodyHz: 42,
      pitchDecay: 18,
      ampDecay: 160,
      drive: 16,
      fold: 0.45,
      click: 0.7,
      punch: 0.8,
      tone: 0.22,
      level: 0.88,
      length: 0.4,
      accent: 0.75,
      transient: 0.65,
      harmonics: 0.35,
    }),
  },
  {
    name: "EARLY HOURS",
    params: voice({
      startHz: 180,
      bodyHz: 55,
      pitchDecay: 55,
      ampDecay: 420,
      drive: 4.5,
      fold: 0.05,
      click: 0.15,
      punch: 0.3,
      tone: 0.55,
      wobbleRate: 4,
      wobbleDepth: 1.2,
      level: 0.85,
      length: 0.85,
      accent: 0.2,
      transient: 0.1,
      harmonics: 0.05,
      lfoRate: 3,
      lfoDepth: 0.25,
    }),
  },
  {
    name: "HOLLOW",
    params: voice({
      startHz: 520,
      bodyHz: 36,
      pitchDecay: 40,
      ampDecay: 300,
      drive: 7,
      fold: 0.7,
      click: 0.2,
      punch: 0.2,
      tone: 0.7,
      wobbleRate: 11,
      wobbleDepth: 3.5,
      level: 0.82,
      length: 0.7,
      accent: 0.3,
      harmonics: 0.55,
      ring: 0.45,
      ringHz: 140,
      lfoRate: 7,
      lfoDepth: 0.4,
    }),
  },
  {
    name: "STOMP",
    params: voice({
      startHz: 210,
      bodyHz: 52,
      pitchDecay: 22,
      ampDecay: 140,
      drive: 12,
      fold: 0.25,
      click: 0.9,
      punch: 1,
      tone: 0.28,
      level: 0.92,
      length: 0.35,
      accent: 0.9,
      transient: 0.85,
      harmonics: 0.2,
    }),
  },
];

export function makeLayer(on = false): Layer {
  return { on, wet: 0.45, slave: true, shift: on ? -5 : 0, params: voice({ startHz: 360, bodyHz: 40, pitch: 7 }) };
}

export function makePatch(master: KickParams = FACTORY[0].params): Patch {
  return { master: { ...master }, b: makeLayer(false), c: makeLayer(false) };
}

function hashNoise(i: number) {
  let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967295;
}

function renderVoice(p: KickParams, seed: number): Float32Array {
  const n = Math.max(1, Math.floor(SR * p.length));
  const out = new Float32Array(n);
  const pitchTau = Math.max(0.004, p.pitchDecay / 1000);
  const ampTau = Math.max(0.02, p.ampDecay / 1000);
  const toneA = Math.exp((-2 * Math.PI * (400 + p.tone * 8000)) / SR);
  const ratio = 2 ** (p.pitch / 12);
  let phase = 0;
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const sweep = Math.exp(-t / pitchTau);
    let freq = (p.bodyHz + (p.startHz - p.bodyHz) * sweep) * ratio;
    if (p.wobbleDepth > 0 && p.wobbleRate > 0) {
      freq *= 2 ** ((Math.sin(2 * Math.PI * p.wobbleRate * t) * p.wobbleDepth) / 12);
    }
    phase += (2 * Math.PI * freq) / SR;
    let osc = Math.sin(phase);
    const tri = (2 / Math.PI) * Math.asin(Math.max(-1, Math.min(1, osc)));
    osc = osc * 0.72 + tri * 0.28;
    if (p.harmonics > 0) {
      osc += Math.sin(phase * 2) * p.harmonics * 0.45 + Math.sin(phase * 3) * p.harmonics * 0.22;
    }
    const amp = Math.exp(-t / ampTau);
    const punchEnv = Math.exp(-t / 0.012) * p.punch;
    const accentEnv = 1 + p.accent * Math.exp(-t / 0.018) * 1.8;
    let s = osc * amp * (1 + punchEnv * 2.2) * accentEnv;
    const click = (hashNoise(i + seed) * 2 - 1) * Math.exp(-t / 0.0016) * p.click * 0.85;
    const spike = (hashNoise(i + seed + 17) * 2 - 1) * Math.exp(-t / 0.0007) * p.transient;
    s += click + spike;
    const driven = Math.tanh(s * p.drive);
    const folded = Math.sin(driven * (1 + p.fold * 4));
    s = driven * (1 - p.fold) + folded * p.fold;
    lp = lp * toneA + s * (1 - toneA);
    s = s * (1 - p.tone * 0.65) + lp * (p.tone * 0.65);
    if (p.ring > 0) {
      const mod = Math.sin(2 * Math.PI * p.ringHz * t);
      s *= 1 - p.ring + p.ring * mod;
    }
    if (p.lfoDepth > 0 && p.lfoRate > 0) {
      const lfo = 0.5 * (1 + Math.sin(2 * Math.PI * p.lfoRate * t));
      s *= 1 - p.lfoDepth * (1 - lfo);
    }
    out[i] = s * p.level;
  }
  return out;
}

function mixInto(dest: Float32Array, src: Float32Array, gain: number) {
  const n = Math.min(dest.length, src.length);
  for (let i = 0; i < n; i++) dest[i] += src[i] * gain;
}

function fadeToZero(out: Float32Array) {
  const n = out.length;
  if (!n) return;
  const fin = Math.min(n, Math.floor(SR * 0.0015));
  const fout = Math.min(n, Math.floor(SR * 0.02));
  for (let i = 0; i < fin; i++) out[i] *= i / fin;
  for (let i = 0; i < fout; i++) out[n - 1 - i] *= i / (fout - 1 || 1);
  out[n - 1] = 0;
}

function limit(out: Float32Array) {
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(out[i] / LIMIT) * LIMIT * 0.999;
  }
}

export function renderPatch(patch: Patch): Float32Array {
  const voices: Float32Array[] = [renderVoice(patch.master, 1)];
  const gains = [1];
  for (const [layer, seed] of [
    [patch.b, 100003],
    [patch.c, 200003],
  ] as const) {
    if (!layer.on || layer.wet <= 0) continue;
    const src = layer.slave
      ? { ...patch.master, pitch: patch.master.pitch + layer.shift }
      : { ...layer.params, pitch: layer.params.pitch + layer.shift };
    voices.push(renderVoice(src, seed));
    gains.push(layer.wet);
  }
  const n = voices.reduce((m, v) => Math.max(m, v.length), 1);
  const out = new Float32Array(n);
  voices.forEach((v, i) => mixInto(out, v, gains[i]));
  fadeToZero(out);
  limit(out);
  return out;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function chaosVoice(): KickParams {
  return voice({
    startHz: rand(90, 860),
    bodyHz: rand(30, 110),
    pitchDecay: rand(8, 100),
    ampDecay: rand(80, 800),
    drive: rand(1.5, 22),
    fold: rand(0, 0.9),
    click: rand(0, 1),
    punch: rand(0, 1),
    tone: rand(0, 1),
    wobbleRate: Math.random() > 0.55 ? rand(1, 18) : 0,
    wobbleDepth: rand(0, 5),
    level: rand(0.6, 1),
    length: rand(0.25, 1),
    accent: rand(0, 1),
    transient: rand(0, 1),
    harmonics: rand(0, 0.8),
    ring: Math.random() > 0.6 ? rand(0.1, 0.8) : 0,
    ringHz: rand(30, 400),
    lfoRate: Math.random() > 0.5 ? rand(0.4, 16) : 0,
    lfoDepth: rand(0, 0.7),
    pitch: Math.round(rand(-12, 12)),
  });
}

export function chaosPatch(): Patch {
  return {
    master: chaosVoice(),
    b: { on: Math.random() > 0.35, wet: rand(0.15, 0.85), slave: Math.random() > 0.5, shift: Math.round(rand(-12, 12)), params: chaosVoice() },
    c: { on: Math.random() > 0.55, wet: rand(0.1, 0.7), slave: Math.random() > 0.5, shift: Math.round(rand(-12, 12)), params: chaosVoice() },
  };
}
