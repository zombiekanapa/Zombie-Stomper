import { Mp3Encoder } from "@breezystack/lamejs";
import { SR } from "./kick";

function toInt16(samples: Float32Array) {
  const pcm = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return pcm;
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
}

export function encodeWav(samples: Float32Array) {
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

export function encodeAiff(samples: Float32Array) {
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

function writeIeee754Extended(view: DataView, offset: number, value: number) {
  const sign = value < 0 ? 1 : 0;
  let abs = Math.abs(value);
  let exp = 16383 + 15;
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
  view.setUint8(offset, (sign << 7) | ((exp >> 8) & 0x7f));
  view.setUint8(offset + 1, exp & 0xff);
  view.setUint8(offset + 2, (hi >> 8) & 0xff);
  view.setUint8(offset + 3, hi & 0xff);
  let f = frac;
  for (let i = 0; i < 6; i++) {
    f *= 256;
    const b = Math.floor(f);
    view.setUint8(offset + 4 + i, b);
    f -= b;
  }
}

export function encodeMp3(samples: Float32Array) {
  const pcm = toInt16(samples);
  const enc = new Mp3Encoder(1, SR, 160);
  const block = 1152;
  const parts: Uint8Array[] = [];
  for (let i = 0; i < pcm.length; i += block) {
    const chunk = pcm.subarray(i, Math.min(pcm.length, i + block));
    const buf = enc.encodeBuffer(chunk);
    if (buf.length) parts.push(Uint8Array.from(buf));
  }
  const end = enc.flush();
  if (end.length) parts.push(Uint8Array.from(end));
  return new Blob(parts as BlobPart[], { type: "audio/mpeg" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
