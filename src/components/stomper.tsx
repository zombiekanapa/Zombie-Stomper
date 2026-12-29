import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, RotateCcw, Save, Shuffle, Trash2 } from "lucide-react";
import {
  FACTORY,
  SR,
  chaosPatch,
  makePatch,
  renderPatch,
  type KickParams,
  type Layer,
  type Patch,
} from "@/lib/kick";
import { downloadBlob, encodeAiff, encodeMp3, encodeWav } from "@/lib/encode";

const STORE = "zombie-stomper-presets-v2";
const APP = "Z\u2622MBIE-ST\u2622MPER";

type Saved = { name: string; patch: Patch };

const FIELDS: { key: keyof KickParams; label: string; min: number; max: number; step: number; unit: string }[] = [
  { key: "startHz", label: "START", min: 80, max: 900, step: 1, unit: "Hz" },
  { key: "bodyHz", label: "BODY", min: 28, max: 120, step: 1, unit: "Hz" },
  { key: "pitchDecay", label: "SWEEP", min: 6, max: 120, step: 1, unit: "ms" },
  { key: "ampDecay", label: "DECAY", min: 60, max: 900, step: 1, unit: "ms" },
  { key: "drive", label: "DRIVE", min: 1, max: 24, step: 0.1, unit: "" },
  { key: "fold", label: "FOLD", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "click", label: "CLICK", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "punch", label: "PUNCH", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "tone", label: "TONE", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "accent", label: "INCREASE ACCENT", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "transient", label: "INCREASE TRANSIENT", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "harmonics", label: "INCREASE HARMONICS", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "ring", label: "RING MODULATOR", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "ringHz", label: "RING HZ", min: 20, max: 800, step: 1, unit: "Hz" },
  { key: "lfoRate", label: "LFO", min: 0, max: 20, step: 0.1, unit: "Hz" },
  { key: "lfoDepth", label: "LFO DEPTH", min: 0, max: 1, step: 0.01, unit: "" },
  { key: "pitch", label: "PITCH SHIFT", min: -24, max: 24, step: 1, unit: "ST" },
  { key: "wobbleRate", label: "MOD HZ", min: 0, max: 24, step: 0.1, unit: "Hz" },
  { key: "wobbleDepth", label: "MOD DEPTH", min: 0, max: 8, step: 0.1, unit: "ST" },
  { key: "level", label: "LEVEL", min: 0.2, max: 1, step: 0.01, unit: "" },
  { key: "length", label: "LENGTH", min: 0.2, max: 1.2, step: 0.01, unit: "S" },
];

function fmt(v: number) {
  return Number.isInteger(v) ? String(v) : v.toFixed(v < 10 ? 2 : 1);
}

function loadSaved(): Saved[] {
  try {
    const raw = localStorage.getItem(STORE);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Saved[];
    return Array.isArray(parsed) ? parsed.filter((s) => s?.patch?.master) : [];
  } catch {
    return [];
  }
}

export function Stomper() {
  const [patch, setPatch] = useState<Patch>(() => makePatch());
  const [saved, setSaved] = useState<Saved[]>([]);
  const [presetName, setPresetName] = useState("MY KICK");
  const [active, setActive] = useState(FACTORY[0].name);
  const [note, setNote] = useState("SPACE OR STOMP TO HIT. LIMITER -1 DB.");
  const [loop, setLoop] = useState(false);
  const [bpm, setBpm] = useState(170);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const samples = useMemo(() => renderPatch(patch), [patch]);
  const samplesRef = useRef(samples);
  samplesRef.current = samples;

  useEffect(() => {
    setSaved(loadSaved());
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = c.clientWidth;
    const h = c.clientHeight;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#000000";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3a0000";
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();
    g.strokeStyle = "#ff1a1a";
    g.lineWidth = 1.5;
    g.beginPath();
    const data = samples;
    const step = Math.max(1, Math.floor(data.length / w));
    for (let x = 0; x < w; x++) {
      const i = Math.min(data.length - 1, x * step);
      const y = h / 2 - data[i] * (h * 0.46);
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }, [samples]);

  const play = useCallback(async () => {
    const data = samplesRef.current;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) ctxRef.current = new Ctx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") await ctx.resume();
    const buf = ctx.createBuffer(1, data.length, SR);
    buf.getChannelData(0).set(data);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start();
  }, []);

  useEffect(() => {
    if (!loop) return;
    void play();
    const id = window.setInterval(() => void play(), (60 / bpm) * 1000);
    return () => window.clearInterval(id);
  }, [loop, bpm, play]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        void play();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [play]);

  function setField(key: keyof KickParams, value: number) {
    setActive("CUSTOM");
    setPatch((p) => ({ ...p, master: { ...p.master, [key]: value } }));
  }

  function setLayer(which: "b" | "c", next: Partial<Layer>) {
    setActive("CUSTOM");
    setPatch((p) => ({ ...p, [which]: { ...p[which], ...next } }));
  }

  function apply(name: string, master: KickParams) {
    setActive(name);
    setPatch(makePatch(master));
    setNote(`LOADED ${name}.`);
  }

  function savePreset() {
    const name = presetName.trim().slice(0, 24) || "UNTITLED";
    const next = [...saved.filter((s) => s.name !== name), { name, patch }];
    setSaved(next);
    localStorage.setItem(STORE, JSON.stringify(next));
    setActive(name);
    setNote(`SAVED ${name} ON THIS DEVICE.`);
  }

  function removePreset(name: string) {
    const next = saved.filter((s) => s.name !== name);
    setSaved(next);
    localStorage.setItem(STORE, JSON.stringify(next));
  }

  function runChaos() {
    const next = chaosPatch();
    setPatch(next);
    setActive("CHAOS");
    setNote("CHAOS ENGINE ROLLED A NEW PATCH.");
  }

  function exportAs(kind: "wav" | "aiff" | "mp3") {
    const slug = active.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kick";
    if (kind === "wav") downloadBlob(encodeWav(samples), `${slug}.wav`);
    else if (kind === "aiff") downloadBlob(encodeAiff(samples), `${slug}.aiff`);
    else downloadBlob(encodeMp3(samples), `${slug}.mp3`);
    setNote(`EXPORTED MONO 16-BIT 44.1 KHZ ${kind.toUpperCase()}. FADED TO ZERO. LIMITED TO -1 DB.`);
  }

  function LayerRow({ id, title }: { id: "b" | "c"; title: string }) {
    const layer = patch[id];
    return (
      <div className="flex flex-col gap-2 border border-line p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs">{title}</span>
          <button
            type="button"
            onClick={() => setLayer(id, layer.on ? { on: false } : { on: true, params: { ...patch.master } })}
            className={`border px-3 py-2 text-xs ${layer.on ? "border-line bg-fg text-bg" : "border-line text-fg"}`}
          >
            {layer.on ? "REMOVE" : "ADD"}
          </button>
        </div>
        {layer.on && (
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between">
                <span>DRY/WET</span>
                <span>{fmt(layer.wet)}</span>
              </span>
              <input
                className="knob-input"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={layer.wet}
                aria-label={`${title} dry wet`}
                onChange={(e) => setLayer(id, { wet: Number(e.target.value) })}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs">
              <span className="flex justify-between">
                <span>SHIFT</span>
                <span>{layer.shift} ST</span>
              </span>
              <input
                className="knob-input"
                type="range"
                min={-24}
                max={24}
                step={1}
                value={layer.shift}
                aria-label={`${title} shift`}
                onChange={(e) => setLayer(id, { shift: Number(e.target.value) })}
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setLayer(id, layer.slave ? { slave: false, params: { ...patch.master } } : { slave: true })
              }
              className="self-end border border-line px-3 py-2 text-xs"
            >
              {layer.slave ? "SLAVE WAVE" : "MASTER WAVE"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-4 px-4 py-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.28em]">HARDCORE KICK MACHINE</p>
          <h1 className="font-display text-4xl leading-none normal-case sm:text-5xl">{APP}</h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Sweep, distort, stack layers, loop. Every hit fades to silence and the master is limited to -1 dB.
          </p>
        </div>
        <p className="text-xs">{note}</p>
      </header>

      <section className="panel grid gap-4 p-4 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => void play()}
            className="flex h-28 items-center justify-center border border-line bg-fg font-display text-3xl text-bg transition active:scale-[0.98]"
          >
            STOMP
          </button>
          <p className="text-center text-xs text-muted">or press space</p>
          <canvas ref={canvasRef} className="h-28 w-full border border-line" />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setLoop((v) => !v)}
              className={`flex-1 border px-3 py-2 text-xs ${loop ? "border-line bg-fg text-bg" : "border-line"}`}
            >
              LOOP {loop ? "ON" : "OFF"}
            </button>
          </div>
          <label className="flex flex-col gap-1 text-xs">
            <span className="flex justify-between">
              <span>TEMPO</span>
              <span>{bpm} BPM</span>
            </span>
            <input
              className="knob-input"
              type="range"
              min={50}
              max={300}
              step={1}
              value={bpm}
              aria-label="Tempo"
              onChange={(e) => setBpm(Number(e.target.value))}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
          {FIELDS.map((f) => (
            <label key={f.key} className="flex flex-col gap-1">
              <span className="flex items-baseline justify-between text-xs text-muted">
                <span>{f.label}</span>
                <span>
                  {fmt(patch.master[f.key])}
                  {f.unit ? ` ${f.unit}` : ""}
                </span>
              </span>
              <input
                className="knob-input"
                type="range"
                min={f.min}
                max={f.max}
                step={f.step}
                value={patch.master[f.key]}
                onChange={(e) => setField(f.key, Number(e.target.value))}
                aria-label={f.label}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="panel grid gap-3 p-4 md:grid-cols-2">
        <LayerRow id="b" title="LAYER B" />
        <LayerRow id="c" title="LAYER C" />
        <p className="text-xs text-muted md:col-span-2">
          Slave wave copies the main kick plus shift. Master wave is that layer's own generator. Dry/wet is how loud the layer sits on the main hit. Master output: limiter -1 dB.
        </p>
      </section>

      <section className="panel flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg tracking-wide">PRESETS</h2>
          <div className="flex gap-2">
            <button type="button" className="inline-flex items-center gap-1 border border-line px-3 py-2 text-xs" onClick={runChaos}>
              <Shuffle size={14} /> Chaos engine
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs"
              onClick={() => apply(FACTORY[0].name, FACTORY[0].params)}
            >
              <RotateCcw size={14} /> Reset dome
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {FACTORY.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => apply(p.name, p.params)}
              className={`border px-3 py-2 text-xs ${active === p.name ? "border-line bg-fg text-bg" : "border-line"}`}
            >
              {p.name}
            </button>
          ))}
          {saved.map((p) => (
            <span key={p.name} className="inline-flex items-center">
              <button
                type="button"
                onClick={() => {
                  setPatch(p.patch);
                  setActive(p.name);
                  setNote(`LOADED ${p.name}.`);
                }}
                className={`border px-3 py-2 text-xs ${active === p.name ? "border-line bg-fg text-bg" : "border-line"}`}
              >
                {p.name}
              </button>
              <button
                type="button"
                aria-label={`Delete ${p.name}`}
                onClick={() => removePreset(p.name)}
                className="border border-l-0 border-line px-2 py-2"
              >
                <Trash2 size={14} />
              </button>
            </span>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            maxLength={24}
            className="min-w-40 flex-1 border border-line bg-black px-3 py-2 text-sm text-fg outline-none"
            aria-label="Preset name"
          />
          <button type="button" onClick={savePreset} className="inline-flex items-center gap-2 bg-fg px-4 py-2 text-sm text-bg">
            <Save size={16} /> Save preset
          </button>
        </div>
      </section>

      <section className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg tracking-wide">EXPORT</h2>
          <p className="text-xs text-muted">Mono · 16-bit · 44,100 Hz · fade to 0 · limiter -1 dB</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["wav", "aiff", "mp3"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => exportAs(k)}
              className="inline-flex items-center gap-2 border border-line px-4 py-2 text-sm"
            >
              <Download size={16} /> {k.toUpperCase()}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
