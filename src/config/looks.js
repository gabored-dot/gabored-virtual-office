// Avatar appearance only (not activity data). Presets for the founding team; others get a deterministic look.
export const LOOKS = {
  gab: { color: '#f5b942', shirt: '#1f2a44', pants: '#2b2f3a', skin: '#e0ac82', hair: '#2a1d17', badge: true },
  tintin: { color: '#f2708a', shirt: '#f2708a', pants: '#3d4f7a', skin: '#f0c19a', hair: '#4a2b1a', longHair: true, headphones: true, skirt: '#3d4f7a', accent: '#2ee6c5' },
  snikie: { color: '#2ee6c5', shirt: '#33415c', pants: '#222831', skin: '#d9a77c', hair: '#111', glasses: true },
};
const SH = ['#1f2a44', '#7a3b69', '#2f6b5a', '#8a4b2d', '#3b5ba5', '#5a4a8a'], SK = ['#e0ac82', '#f0c19a', '#d9a77c', '#b97d56', '#f5d0b0'], HR = ['#2a1d17', '#111', '#4a2b1a', '#7a4b25', '#a0522d'], CO = ['#f5b942', '#f2708a', '#2ee6c5', '#8b7cff', '#7dcfff'];
const hash = p => [...p.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const lookFor = p => LOOKS[p.avatar_key] || { shirt: SH[hash(p) % 6], pants: '#2b2f3a', skin: SK[(hash(p) >> 3) % 5], hair: HR[(hash(p) >> 5) % 5], glasses: (hash(p) >> 7) % 3 === 0 };
export const colorFor = p => LOOKS[p.avatar_key]?.color || CO[hash(p) % 5];
