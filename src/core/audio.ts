import { store } from './store';

let ctx: AudioContext | undefined;

function tone(freq: number, length: number, type: OscillatorType, volume: number, delay = 0, slide = 1): void {
  if (!store.sound) return;
  ctx ??= new AudioContext();
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}

const tune = (notes: number[], step: number) => notes.forEach((n, i) => tone(n, step * 1.8, 'triangle', 0.14, i * step));

/** Everyone babbles at their own pitch. */
const VOICES: Record<string, number> = { hero: 420, spekkie: 560, karamel: 330, drop: 190, kolos: 95, vlek: 130, schim: 150 };

export const sound = {
  talk: (who: string) => tone((VOICES[who] ?? 300) * (0.9 + Math.random() * 0.25), 0.05, 'triangle', 0.07),
  quake: () => tone(70, 0.5, 'sawtooth', 0.09, 0, 0.5),
  /** Climbs a scale as the combo grows. */
  hit: (combo: number) => tone(330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, combo >> 2)]! / 12), 0.09, 'triangle', 0.12),
  miss: () => tone(150, 0.12, 'sine', 0.14, 0, 0.7),
  pop: () => tone(300, 0.14, 'sine', 0.2, 0, 2.6),
  hurt: () => tone(220, 0.3, 'sawtooth', 0.08, 0, 0.4),
  power: () => tune([392, 523, 659, 784], 0.06),
  win: () => tune([523, 659, 784, 659, 784, 1047], 0.11),
  lose: () => tune([392, 349, 311], 0.18),
};
