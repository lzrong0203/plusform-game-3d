// 聲音：配樂用遊戲原本的（Lyria 做的），風聲和音效用程式合成。風聲大小跟著風場。
let ac: AudioContext | null = null, wg: GainNode, wf: BiquadFilterNode, master: GainNode, muted = false; const bgm = new Audio(); bgm.loop = true; bgm.volume = 0.42; bgm.preload = 'none';
export function startSound() {
  if (ac || new URLSearchParams(location.search).has('mute')) return; try { ac = new AudioContext(); } catch { return; } master = ac.createGain(); master.gain.value = muted ? 0 : 1;
  // 總音量有上限：好幾個聲音疊在一起也不會破音。壓縮器自己會把小聲的墊大，後面再收回來
  const lim = ac.createDynamicsCompressor(), post = ac.createGain(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.18; post.gain.value = 0.62; master.connect(lim).connect(post).connect(ac.destination);
  const s = ac.createBufferSource(); s.buffer = noise(ac); s.loop = true; const low = ac.createBiquadFilter(); low.type = 'highpass'; low.frequency.value = 230; low.Q.value = 0.6; wf = ac.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 500; wg = ac.createGain(); wg.gain.value = 0;
  s.connect(low).connect(wf).connect(wg).connect(master); s.start(); bgm.src = './audio/bgm_village.mp3'; void bgm.play().catch(() => {});
}
/** 風的底噪：頭尾接得起來，循環時不會「噗」一聲；音量固定，不會每次開遊戲不一樣大 */
function noise(a: AudioContext) {
  const n = a.sampleRate * 6, f = Math.floor(a.sampleRate * 0.5), raw = new Float32Array(n + f); let p = 0, q = 0, r = 0;
  for (let i = 0; i < n + f; i++) { const w = Math.random() * 2 - 1; p = 0.99765 * p + w * 0.099; q = 0.963 * q + w * 0.2965; r = 0.57 * r + w * 1.0527; raw[i] = p + q + r + w * 0.1848; }
  const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0); let e = 0; for (let i = 0; i < n; i++) { const k = i < f ? i / f : 1; d[i] = raw[i] * Math.sqrt(k) + (i < f ? raw[n + i] * Math.sqrt(1 - k) : 0); e += d[i] * d[i]; }
  const g = 0.2 / Math.sqrt(e / n); for (let i = 0; i < n; i++) d[i] *= g; return buf;
}
export function setMuted(m: boolean) { muted = m; if (ac) master.gain.value = m ? 0 : 1; bgm.muted = m; }
export function windSound(g: number, sheltered: number, rain: number) { if (!ac) return; const t = ac.currentTime, w = 0.21 + Math.min(1.1, g) * 0.34 + rain * 0.25; wg.gain.setTargetAtTime(w * (1 - sheltered * 0.45), t, 0.12); wf.frequency.setTargetAtTime((420 + g * 950) * (1 - sheltered * 0.55) + rain * 500, t, 0.12); }
function tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'triangle', to = f) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.02); }
export const sfx = {
  open: () => { tone(220, 0, 0.12, 0.2, 'sine', 460); tone(900, 0.03, 0.05, 0.05, 'square', 500); }, close: () => tone(380, 0, 0.12, 0.2, 'sine', 150), heart: (i: number) => [0, 4, 7].forEach((s, k) => tone(523 * 2 ** ((s + i * 2) / 12), k * 0.09, 0.5, 0.17)),
  ring: (i: number) => [0, 12].forEach((s) => tone(523 * 2 ** (([0, 2, 4, 7, 9, 12, 14, 16][i % 8] + s) / 12), 0, 0.55, s ? 0.06 : 0.17)), join: () => [0, 4, 7, 12, 16, 12, 19].forEach((s, k) => tone(523 * 2 ** (s / 12), k * 0.11, 0.6, 0.16)), scare: () => tone(880, 0, 0.16, 0.13, 'square', 1500), talk: () => tone(420 + Math.random() * 90, 0, 0.05, 0.05, 'triangle'), step: () => tone(120 + Math.random() * 30, 0, 0.05, 0.05, 'sine', 70), lift: () => tone(260, 0, 0.7, 0.13, 'sine', 780), splash: () => { for (let i = 0; i < 6; i++) tone(500 + Math.random() * 900, i * 0.03, 0.12, 0.07, 'sine', 200); }, drip: (k: number) => tone(620 + k * 520, 0, 0.10, 0.10, 'sine', 1100 + k * 700), pour: () => { for (let i = 0; i < 12; i++) tone(700 - i * 26 + Math.random() * 160, i * 0.075, 0.13, 0.06, 'sine', 260); }, gulp: () => [0, 1, 2].forEach((i) => tone(210 + i * 40, i * 0.15, 0.13, 0.20, 'sine', 420 + i * 70)), roll: () => { tone(1150, 0, 0.85, 0.11, 'sine', 330); for (let i = 0; i < 5; i++) tone(190 - i * 12, 0.25 + i * 0.27, 0.07, 0.10, 'sine', 90); }, tell: () => { tone(1180, 0, 0.07, 0.05, 'sine', 1560); tone(1480, 0.08, 0.07, 0.05, 'sine', 1960); }, paper: () => { tone(1400, 0, 0.05, 0.06, 'square', 900); tone(1700, 0.06, 0.05, 0.05, 'square', 1000); },
};
