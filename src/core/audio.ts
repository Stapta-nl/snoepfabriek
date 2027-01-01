import { store } from './store';

let ctx: AudioContext | undefined;
/** Silent for now, whatever the setting: the demo that nobody plays. */
let muted = false;

function tone(freq: number, length: number, type: OscillatorType, volume: number, delay = 0, slide = 1): void {
  if (!store.sound || muted) return;
  if (!ctx) {
    const made = ctx = new AudioContext();
    // Browsers allow sound when a finger is lifted, not yet when it comes down on a key.
    for (const type of ['pointerup', 'touchend', 'keydown']) window.addEventListener(type, () => { if (made.state !== 'running') void made.resume(); });
  }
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
const VOICES: Record<string, number> = { hero: 420, spekkie: 560, karamel: 330, drop: 190, kolos: 95, blijkolos: 95, vlek: 130, schim: 150, gorgel: 105, reiger: 480, kikker: 240, mol: 280, draak: 100, bui: 90, florus: 230, slurper: 80, kleurvlek: 200, huilvlek: 130 };

export const sound = {
  mute: (on: boolean) => { muted = on; },
  talk: (who: string) => tone((VOICES[who] ?? 300) * (0.9 + Math.random() * 0.25), 0.05, 'triangle', 0.07),
  quake: () => tone(70, 0.5, 'sawtooth', 0.09, 0, 0.5),
  /** Climbs a scale as the combo grows. */
  hit: (combo: number) => tone(330 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, combo >> 2)]! / 12), 0.09, 'triangle', 0.12),
  /** A note of a five-tone scale, so any order of letters sounds good. */
  note: (n: number, voices: number) => {
    const step = n % 13;
    const freq = 196 * 2 ** (([0, 2, 4, 7, 9][step % 5]! + 12 * Math.floor(step / 5)) / 12);
    tone(freq, 0.34, 'triangle', 0.15);
    if (voices > 1) tone(freq * 1.5, 0.3, 'sine', 0.06);
  },
  /** Two notes at once, like a steam train. */
  horn: () => [330, 415].forEach((f) => { tone(f, 0.16, 'square', 0.05); tone(f, 0.4, 'square', 0.05, 0.2); }),
  laugh: () => [520, 470, 520, 440, 490].forEach((f, i) => tone(f, 0.09, 'triangle', 0.11, i * 0.1, 0.8)),
  splash: () => tone(520, 0.2, 'sine', 0.14, 0, 0.3),
  miss: () => tone(150, 0.12, 'sine', 0.14, 0, 0.7),
  pop: () => tone(300, 0.14, 'sine', 0.2, 0, 2.6),
  hurt: () => tone(220, 0.3, 'sawtooth', 0.08, 0, 0.4),
  power: () => tune([392, 523, 659, 784], 0.06),
  win: () => tune([523, 659, 784, 659, 784, 1047], 0.11),
  lose: () => tune([392, 349, 311], 0.18),
};
