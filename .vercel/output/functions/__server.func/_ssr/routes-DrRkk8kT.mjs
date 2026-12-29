import { r as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as Download, i as RotateCcw, n as Trash2, r as Save } from "../_libs/lucide-react.mjs";
import { t as Sr } from "../_libs/breezystack__lamejs.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-DrRkk8kT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SR = 44100;
var FACTORY = [
	{
		name: "DOME 95",
		params: {
			startHz: 280,
			bodyHz: 48,
			pitchDecay: 28,
			ampDecay: 220,
			drive: 9,
			fold: .15,
			click: .35,
			punch: .55,
			tone: .35,
			wobbleRate: 0,
			wobbleDepth: 0,
			level: .9,
			length: .55
		}
	},
	{
		name: "ROTTERDAM",
		params: {
			startHz: 420,
			bodyHz: 42,
			pitchDecay: 18,
			ampDecay: 160,
			drive: 16,
			fold: .45,
			click: .7,
			punch: .8,
			tone: .22,
			wobbleRate: 0,
			wobbleDepth: 0,
			level: .88,
			length: .4
		}
	},
	{
		name: "EARLY HOURS",
		params: {
			startHz: 180,
			bodyHz: 55,
			pitchDecay: 55,
			ampDecay: 420,
			drive: 4.5,
			fold: .05,
			click: .15,
			punch: .3,
			tone: .55,
			wobbleRate: 4,
			wobbleDepth: 1.2,
			level: .85,
			length: .85
		}
	},
	{
		name: "HOLLOW",
		params: {
			startHz: 520,
			bodyHz: 36,
			pitchDecay: 40,
			ampDecay: 300,
			drive: 7,
			fold: .7,
			click: .2,
			punch: .2,
			tone: .7,
			wobbleRate: 11,
			wobbleDepth: 3.5,
			level: .82,
			length: .7
		}
	},
	{
		name: "STOMP",
		params: {
			startHz: 210,
			bodyHz: 52,
			pitchDecay: 22,
			ampDecay: 140,
			drive: 12,
			fold: .25,
			click: .9,
			punch: 1,
			tone: .28,
			wobbleRate: 0,
			wobbleDepth: 0,
			level: .92,
			length: .35
		}
	}
];
function hashNoise(i) {
	let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b);
	x ^= x >>> 13;
	x = Math.imul(x, 0xc2b2ae35);
	x ^= x >>> 16;
	return (x >>> 0) / 0xffffffff;
}
function renderKick(p) {
	const n = Math.max(1, Math.floor(SR * p.length));
	const out = new Float32Array(n);
	const pitchTau = Math.max(.004, p.pitchDecay / 1e3);
	const ampTau = Math.max(.02, p.ampDecay / 1e3);
	const toneA = Math.exp(-2 * Math.PI * (400 + p.tone * 8e3) / SR);
	let phase = 0;
	let lp = 0;
	for (let i = 0; i < n; i++) {
		const t = i / SR;
		const sweep = Math.exp(-t / pitchTau);
		let freq = p.bodyHz + (p.startHz - p.bodyHz) * sweep;
		if (p.wobbleDepth > 0 && p.wobbleRate > 0) {
			const wob = Math.sin(2 * Math.PI * p.wobbleRate * t) * p.wobbleDepth;
			freq *= Math.pow(2, wob / 12);
		}
		phase += 2 * Math.PI * freq / SR;
		let osc = Math.sin(phase);
		const tri = 2 / Math.PI * Math.asin(Math.max(-1, Math.min(1, osc)));
		osc = osc * .72 + tri * .28;
		const amp = Math.exp(-t / ampTau);
		const punchEnv = Math.exp(-t / .012) * p.punch;
		let s = osc * amp * (1 + punchEnv * 2.2);
		const clickWin = Math.exp(-t / .0016);
		const click = (hashNoise(i) * 2 - 1) * clickWin * p.click * .85;
		s += click;
		const driven = Math.tanh(s * p.drive);
		const folded = Math.sin(driven * (1 + p.fold * 4));
		s = driven * (1 - p.fold) + folded * p.fold;
		lp = lp * toneA + s * (1 - toneA);
		const mix = s * (1 - p.tone * .65) + lp * (p.tone * .65);
		out[i] = mix * p.level * .95;
	}
	let peak = 1e-4;
	for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
	const g = peak > .98 ? .98 / peak : 1;
	if (g !== 1) for (let i = 0; i < n; i++) out[i] *= g;
	return out;
}
function toInt16(samples) {
	const pcm = new Int16Array(samples.length);
	for (let i = 0; i < samples.length; i++) {
		const s = Math.max(-1, Math.min(1, samples[i]));
		pcm[i] = s < 0 ? s * 32768 : s * 32767;
	}
	return pcm;
}
function writeAscii(view, offset, text) {
	for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
}
function encodeWav(samples) {
	const pcm = toInt16(samples);
	const bytes = pcm.length * 2;
	const buf = new ArrayBuffer(44 + bytes);
	const v = new DataView(buf);
	writeAscii(v, 0, "RIFF");
	v.setUint32(4, 36 + bytes, true);
	writeAscii(v, 8, "WAVE");
	writeAscii(v, 12, "fmt ");
	v.setUint32(16, 16, true);
	v.setUint16(20, 1, true);
	v.setUint16(22, 1, true);
	v.setUint32(24, SR, true);
	v.setUint32(28, SR * 2, true);
	v.setUint16(32, 2, true);
	v.setUint16(34, 16, true);
	writeAscii(v, 36, "data");
	v.setUint32(40, bytes, true);
	let o = 44;
	for (let i = 0; i < pcm.length; i++, o += 2) v.setInt16(o, pcm[i], true);
	return new Blob([buf], { type: "audio/wav" });
}
function encodeAiff(samples) {
	const pcm = toInt16(samples);
	const bytes = pcm.length * 2;
	const buf = new ArrayBuffer(54 + bytes);
	const v = new DataView(buf);
	writeAscii(v, 0, "FORM");
	v.setUint32(4, 46 + bytes, false);
	writeAscii(v, 8, "AIFF");
	writeAscii(v, 12, "COMM");
	v.setUint32(16, 18, false);
	v.setInt16(20, 1, false);
	v.setUint32(22, pcm.length, false);
	v.setInt16(26, 16, false);
	writeIeee754Extended(v, 28, SR);
	writeAscii(v, 38, "SSND");
	v.setUint32(42, 8 + bytes, false);
	v.setUint32(46, 0, false);
	v.setUint32(50, 0, false);
	let o = 54;
	for (let i = 0; i < pcm.length; i++, o += 2) v.setInt16(o, pcm[i], false);
	return new Blob([buf], { type: "audio/aiff" });
}
function writeIeee754Extended(view, offset, value) {
	const sign = value < 0 ? 1 : 0;
	let abs = Math.abs(value);
	let exp = 16398;
	if (abs === 0) {
		for (let i = 0; i < 10; i++) view.setUint8(offset + i, 0);
		return;
	}
	while (abs >= 32768) {
		abs /= 2;
		exp++;
	}
	while (abs < 16384) {
		abs *= 2;
		exp--;
	}
	const hi = Math.floor(abs);
	const frac = abs - hi;
	view.setUint8(offset, sign << 7 | exp >> 8 & 127);
	view.setUint8(offset + 1, exp & 255);
	view.setUint8(offset + 2, hi >> 8 & 255);
	view.setUint8(offset + 3, hi & 255);
	let f = frac;
	for (let i = 0; i < 6; i++) {
		f *= 256;
		const b = Math.floor(f);
		view.setUint8(offset + 4 + i, b);
		f -= b;
	}
}
function encodeMp3(samples) {
	const pcm = toInt16(samples);
	const enc = new Sr(1, SR, 160);
	const block = 1152;
	const parts = [];
	for (let i = 0; i < pcm.length; i += block) {
		const chunk = pcm.subarray(i, Math.min(pcm.length, i + block));
		const buf = enc.encodeBuffer(chunk);
		if (buf.length) parts.push(Uint8Array.from(buf));
	}
	const end = enc.flush();
	if (end.length) parts.push(Uint8Array.from(end));
	return new Blob(parts, { type: "audio/mpeg" });
}
function downloadBlob(blob, filename) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	setTimeout(() => URL.revokeObjectURL(url), 1500);
}
var STORE = "zombie-stomper-presets-v1";
var FIELDS = [
	{
		key: "startHz",
		label: "START",
		min: 80,
		max: 900,
		step: 1,
		unit: "Hz"
	},
	{
		key: "bodyHz",
		label: "BODY",
		min: 28,
		max: 120,
		step: 1,
		unit: "Hz"
	},
	{
		key: "pitchDecay",
		label: "SWEEP",
		min: 6,
		max: 120,
		step: 1,
		unit: "ms"
	},
	{
		key: "ampDecay",
		label: "DECAY",
		min: 60,
		max: 900,
		step: 1,
		unit: "ms"
	},
	{
		key: "drive",
		label: "DRIVE",
		min: 1,
		max: 24,
		step: .1,
		unit: ""
	},
	{
		key: "fold",
		label: "FOLD",
		min: 0,
		max: 1,
		step: .01,
		unit: ""
	},
	{
		key: "click",
		label: "CLICK",
		min: 0,
		max: 1,
		step: .01,
		unit: ""
	},
	{
		key: "punch",
		label: "PUNCH",
		min: 0,
		max: 1,
		step: .01,
		unit: ""
	},
	{
		key: "tone",
		label: "TONE",
		min: 0,
		max: 1,
		step: .01,
		unit: ""
	},
	{
		key: "wobbleRate",
		label: "MOD HZ",
		min: 0,
		max: 24,
		step: .1,
		unit: "Hz"
	},
	{
		key: "wobbleDepth",
		label: "MOD DEPTH",
		min: 0,
		max: 8,
		step: .1,
		unit: "st"
	},
	{
		key: "level",
		label: "LEVEL",
		min: .2,
		max: 1,
		step: .01,
		unit: ""
	},
	{
		key: "length",
		label: "LENGTH",
		min: .2,
		max: 1.2,
		step: .01,
		unit: "s"
	}
];
function fmt(v) {
	return Number.isInteger(v) ? String(v) : v.toFixed(v < 10 ? 2 : 1);
}
function loadSaved() {
	try {
		const raw = localStorage.getItem(STORE);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}
function Stomper() {
	const [params, setParams] = (0, import_react.useState)(FACTORY[0].params);
	const [saved, setSaved] = (0, import_react.useState)([]);
	const [presetName, setPresetName] = (0, import_react.useState)("MY KICK");
	const [active, setActive] = (0, import_react.useState)(FACTORY[0].name);
	const [note, setNote] = (0, import_react.useState)("Space or STOMP to hit.");
	const canvasRef = (0, import_react.useRef)(null);
	const ctxRef = (0, import_react.useRef)(null);
	const samples = (0, import_react.useMemo)(() => renderKick(params), [params]);
	(0, import_react.useEffect)(() => {
		setSaved(loadSaved());
	}, []);
	(0, import_react.useEffect)(() => {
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
		g.fillStyle = "#100e0c";
		g.fillRect(0, 0, w, h);
		g.strokeStyle = "#3a342c";
		g.beginPath();
		g.moveTo(0, h / 2);
		g.lineTo(w, h / 2);
		g.stroke();
		g.strokeStyle = "#e4ff3a";
		g.lineWidth = 1.5;
		g.beginPath();
		const step = Math.max(1, Math.floor(samples.length / w));
		for (let x = 0; x < w; x++) {
			const i = Math.min(samples.length - 1, x * step);
			const y = h / 2 - samples[i] * (h * .42);
			if (x === 0) g.moveTo(x, y);
			else g.lineTo(x, y);
		}
		g.stroke();
	}, [samples]);
	const play = (0, import_react.useCallback)(async () => {
		const Ctx = window.AudioContext || window.webkitAudioContext;
		if (!ctxRef.current) ctxRef.current = new Ctx();
		const ctx = ctxRef.current;
		if (ctx.state === "suspended") await ctx.resume();
		const buf = ctx.createBuffer(1, samples.length, SR);
		buf.getChannelData(0).set(samples);
		const src = ctx.createBufferSource();
		src.buffer = buf;
		src.connect(ctx.destination);
		src.start();
		setNote("Hit.");
	}, [samples]);
	(0, import_react.useEffect)(() => {
		const onKey = (e) => {
			const tag = e.target?.tagName;
			if (tag === "INPUT" || tag === "TEXTAREA") return;
			if (e.code === "Space") {
				e.preventDefault();
				play();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [play]);
	function setField(key, value) {
		setActive("CUSTOM");
		setParams((p) => ({
			...p,
			[key]: value
		}));
	}
	function apply(name, next) {
		setActive(name);
		setParams(next);
		setNote(`Loaded ${name}.`);
	}
	function savePreset() {
		const name = presetName.trim().slice(0, 24) || "UNTITLED";
		const next = [...saved.filter((s) => s.name !== name), {
			name,
			params
		}];
		setSaved(next);
		localStorage.setItem(STORE, JSON.stringify(next));
		setActive(name);
		setNote(`Saved “${name}” on this device.`);
	}
	function removePreset(name) {
		const next = saved.filter((s) => s.name !== name);
		setSaved(next);
		localStorage.setItem(STORE, JSON.stringify(next));
	}
	function exportAs(kind) {
		const slug = active.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kick";
		if (kind === "wav") downloadBlob(encodeWav(samples), `${slug}.wav`);
		else if (kind === "aiff") downloadBlob(encodeAiff(samples), `${slug}.aiff`);
		else downloadBlob(encodeMp3(samples), `${slug}.mp3`);
		setNote(`Exported mono 16-bit 44.1 kHz ${kind.toUpperCase()}.`);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "mx-auto flex min-h-screen max-w-5xl flex-col gap-4 px-4 py-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-wrap items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs tracking-[0.28em] text-blood",
						children: "HARDCORE KICK MACHINE"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-4xl leading-none text-fg sm:text-5xl",
						children: "ZOMBIE-STOMPER"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-xl text-sm text-muted",
						children: "1990s dome-style kick: fast pitch sweep, drive, fold, click and a slow pitch wobble. Presets stay in this browser."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-acid",
					children: note
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel grid gap-4 p-4 md:grid-cols-[220px_1fr]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => void play(),
							className: "flex h-28 items-center justify-center rounded-2xl bg-acid font-display text-3xl text-acid-ink transition active:scale-[0.98]",
							children: "STOMP"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-center text-xs text-muted",
							children: "or press space"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
							ref: canvasRef,
							className: "h-28 w-full rounded-xl border border-line"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3",
					children: FIELDS.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex flex-col gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-baseline justify-between text-xs text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: f.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-fg",
								children: [fmt(params[f.key]), f.unit ? ` ${f.unit}` : ""]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "knob-input",
							type: "range",
							min: f.min,
							max: f.max,
							step: f.step,
							value: params[f.key],
							onChange: (e) => setField(f.key, Number(e.target.value)),
							"aria-label": f.label
						})]
					}, f.key))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel flex flex-col gap-3 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg tracking-wide",
							children: "PRESETS"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "inline-flex items-center gap-1 text-xs text-muted",
							onClick: () => apply(FACTORY[0].name, FACTORY[0].params),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { size: 14 }), " Reset dome"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [FACTORY.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => apply(p.name, p.params),
							className: `rounded-full border px-3 py-2 text-xs ${active === p.name ? "border-acid bg-acid text-acid-ink" : "border-line bg-raised text-fg"}`,
							children: p.name
						}, p.name)), saved.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => apply(p.name, p.params),
								className: `rounded-l-full border px-3 py-2 text-xs ${active === p.name ? "border-acid bg-acid text-acid-ink" : "border-line bg-raised text-fg"}`,
								children: p.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": `Delete ${p.name}`,
								onClick: () => removePreset(p.name),
								className: "rounded-r-full border border-l-0 border-line bg-raised px-2 py-2 text-muted",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { size: 14 })
							})]
						}, p.name))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: presetName,
							onChange: (e) => setPresetName(e.target.value),
							maxLength: 24,
							className: "min-w-40 flex-1 rounded-lg border border-line bg-raised px-3 py-2 text-sm text-fg outline-none focus:border-acid",
							"aria-label": "Preset name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: savePreset,
							className: "inline-flex items-center gap-2 rounded-lg bg-fg px-4 py-2 text-sm text-bg",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { size: 16 }), " Save preset"]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "font-display text-lg tracking-wide",
					children: "EXPORT"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: "Mono · 16-bit · 44,100 Hz"
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: [
						"wav",
						"aiff",
						"mp3"
					].map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => exportAs(k),
						className: "inline-flex items-center gap-2 rounded-lg border border-line bg-raised px-4 py-2 text-sm text-fg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { size: 16 }),
							" ",
							k.toUpperCase()
						]
					}, k))
				})]
			})
		]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stomper, {});
}
export { Home as component };
