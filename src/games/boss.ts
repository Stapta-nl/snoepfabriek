import { t } from '../content/nl';
import type { Attack } from '../content/stage';
import { sound } from '../core/audio';
import { effort, shiftFor, TypedWord } from '../core/typing';
import { behind } from '../ui/backdrops';
import { blobMarkup, BUI, DRAAK, GORGEL, heroMarkup, KOLOS, actorMarkup, SLURPER, STAINS } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { Choices, differentWords, nudged, type Option } from './choices';
import { cover, floatText, hearts, jolt, moveTo, pick, shuffled, zoom } from './fx';
import { H, W, type Game, type GameApi } from './types';

const LIVES = 5, DAMAGE = 1.5, DIZZY_DAMAGE = 0.35;
/** One attack to escape, then this many throws. After ROUNDS of those the boss is dizzy. */
const THROWS = 2, ROUNDS = 3;
/** Dizziness ends after a number of letters instead of a time, because racing brings mistakes and tense hands. */
const DIZZY_LETTERS = 12;
/** Without a clock: this many mistakes in one escape and the attack lands, but costs no heart. */
const SLIPS = 4, SHIELD_SLIPS = 6;
/** Seconds to breathe out while the fire hits the finished shield. */
const REST = 1.5;
const WIDE_PADS = [100, 262, 424], PAD_Y = 340;
const WIDE_PLACES = [[650, 235], [785, 205], [865, 245], [715, 215]] as const;
/** On a small screen the boss floats above the pads instead of next to them. */
const SMALL_PADS = [325, 500, 675], SMALL_PLACES = [[420, 150], [560, 130], [610, 155], [480, 140]] as const;

/** To tickle with. */
const FEATHER = '<path d="M-34 26Q-26-22 30-34Q36 6-8 20Z" fill="#bfeaff" stroke="#2a1430" stroke-width="4" stroke-linejoin="round"/><path d="M-44 36L18-20" stroke="#2a1430" stroke-width="4" stroke-linecap="round"/>';

/** What stands between the hero and `breath`. */
const LIGHT = '<path d="M0-26Q24-8 0 20Q-24-8 0-26Z" fill="#ffd23f" stroke="#fff6dc" stroke-width="5"/>';
const THROWN: Partial<Record<string, string[]>> = { draak: ['🧊', '🍦', '🍨', '🍧'], vlek: ['🍓', '🍯', '🍋', '🍒', '🍏', '🥥', '🌶️'] };

interface Spot extends Option { pad: number }

/** The boss moves about and shows what he is going to do; every word is a dodge, a jump or a throw. */
export function boss(api: GameApi): Game {
  const fight = api.stage.boss!;
  let PADS = WIDE_PADS, PLACES: readonly (readonly [number, number])[] = WIDE_PLACES;
  /** Room for the word at the bottom. */
  let room = W;
  const look = markup({ gorgel: GORGEL, kolos: KOLOS, draak: DRAAK, bui: BUI, vlek: blobMarkup(0, false), slurper: SLURPER }[fight.who]);
  /** A machine that sucks: whole sentences call friends, who stay to help. */
  const machine = fight.who === 'slurper';
  const team = s('g');
  const called: string[] = [];
  /** The Blob is sad, not bad: nothing hurts him, and every throw gives some colour back. */
  const sad = fight.who === 'vlek';
  // The animated groups carry no transform of their own, because an animation would replace it.
  const body = s('g', {}, s('g', { transform: 'scale(.82)' }, look));
  const bossBox = s('g', { class: 'hopper slow' }, body);
  const hero = markup(heroMarkup(api.profile.character));
  const balloon = s('g', { class: 'off' }, s('path', { d: 'M0-44V-84', stroke: '#fff6dc', 'stroke-width': 4 }), s('text', { y: -84, 'font-size': 62 }, '🎈'));
  const heroBody = s('g', {}, balloon, hero);
  const heroBox = s('g', { class: 'hopper' }, heroBody);
  // Placed by a wrapper, because pads are animated.
  const pads = PADS.map(() => s('ellipse', { rx: 72, ry: 19, class: fight.who === 'gorgel' ? 'leaf' : fight.who === 'bui' ? 'leaf fluffy' : 'leaf biscuit' }));
  const warning = s('g', { class: 'warning-mark' }, s('ellipse', { rx: 78, ry: 23 }), s('text', { y: -14, 'font-size': 44 }, '!'));
  const shield = s('g');
  const effects = s('g');
  const life = hearts(LIVES, 40, 40);
  const padBoxes = pads.map((x) => s('g', {}, x));
  const backdrop = behind(api.stage.scene, 332);
  const hpBar = s('rect', { x: 520, y: 24, width: 440, height: 22, rx: 11, fill: '#ff4f79' });
  const health = s('g', {}, s('rect', { x: 520, y: 24, width: 440, height: 22, rx: 11, class: 'track' }), hpBar);
  const timerTrack = s('rect', { x: 330, y: 384, width: 340, height: 10, rx: 5, class: 'track' });
  const timer = s('rect', { x: 330, y: 384, width: 340, height: 10, rx: 5, fill: '#ffd23f' });
  const words = s('g');
  const water = fight.who === 'gorgel' ? 'swamp-water' : fight.who === 'bui' ? 'cloud-floor' : sad ? 'maze-floor' : machine ? 'tower-floor' : 'choco';
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: `field ${fight.who === 'gorgel' ? 'swamp' : fight.who === 'draak' ? 'volcano' : fight.who === 'bui' ? 'storm' : sad ? 'maze' : machine ? 'tower' : ''}` },
    backdrop, s('path', { d: 'M-900 330Q-625 312-500 330T-250 330T0 330T250 330T500 330T750 330T1000 330T1250 330T1500 330T1900 330V1100H-900Z', class: water }),
    team, ...padBoxes, warning, bossBox, heroBox, shield, effects, life.el, health, timerTrack, timer, words);

  const choices = new Choices<Spot>(api);
  let hp = fight.health, lives = LIVES, pad = 1, place = 0;
  let mode: 'attack' | 'throw' | 'dizzy' | 'rest' | 'land' = 'attack', attack: Attack = 'spit';
  let throws = 0, round = 0, burst = 0, slips = 0, left = 0, total = 1, last = '', over = false, rest = 0;
  /** The first sentence of a fight gets reading time: its clock starts at the first good letter. */
  let waiting = false, sentences = 0;

  const phase = () => Math.min(fight.phases.length - 1, Math.floor((1 - hp / fight.health) * fight.phases.length));
  const at = () => PLACES[place]!;
  /** While floating, the hero hangs above the pads and the lightning. */
  const heroAt = () => moveTo(heroBox, PADS[pad]!, PAD_Y - (mode === 'land' ? (PADS === SMALL_PADS ? 130 : 160) : 56));

  function moveBoss(): void {
    place = pick(PLACES.map((_, i) => i).filter((i) => i !== place));
    moveTo(bossBox, at()[0], at()[1]);
  }

  /** Something flies from one place to another. */
  function fly(node: SVGElement, from: readonly [number, number], to: readonly [number, number], lift: number, done?: () => void): void {
    effects.append(node);
    const mid = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - lift];
    const move = node.animate([from, mid, to].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), { duration: 420, fill: 'forwards' });
    move.onfinish = () => { node.remove(); done?.(); };
  }

  /** The attack that was announced really happens; `lands` when the hero did not get away. */
  function strike(lands: boolean, from: number): void {
    jolt(body, 'strike');
    if (attack === 'spit') {
      fly(s('circle', { r: 30, class: fight.who }), at(), [PADS[from]!, PAD_Y - 20], 90, () => jolt(pads[from]!, 'pulse-once'));
    } else if (attack === 'roll') {
      // He rolls across the whole field and comes back on the other side.
      const [x, y] = at();
      body.animate([
        { transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${-x}px,${290 - y}px) rotate(-360deg)`, offset: 0.55 },
        { transform: `translate(${-x - 250}px,${290 - y}px) rotate(-460deg)`, offset: 0.7 }, { transform: `translate(${1250 - x}px,0) rotate(0)`, offset: 0.71 }, { transform: 'translate(0,0) rotate(0)' },
      ], { duration: 1000 });
    } else if (attack === 'swoop') {
      const [x, y] = at();
      body.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${-x + 200}px,${225 - y}px) rotate(-14deg)`, offset: 0.45 }, { transform: `translate(${-x - 260}px,${120 - y}px)`, offset: 0.7 }, { transform: `translate(${1250 - x}px,0)`, offset: 0.71 }, { transform: 'translate(0,0)' }], { duration: 1100 });
    } else if (attack === 'breath') {
      [0, 1, 2, 3, 4].forEach((i) => setTimeout(() => { if (el.isConnected) machine ? fly(s('text', { 'font-size': 46 }, ['🍬', '🍭', '🍩', '🧁', '🍓'][i]!), [PADS[pad]! - 60 + i * 30, PAD_Y - 30], at(), 30) : fly(sad ? s('ellipse', { rx: 44, ry: 28, class: 'fog' }) : s('text', { 'font-size': 62 }, '🔥'), at(), [PADS[pad]! + (lands ? 0 : 92), PAD_Y - 40 - (i % 3) * 26], 20); }, i * 170));
    } else if (attack === 'bolt') {
      PADS.forEach((x, i) => setTimeout(() => { if (el.isConnected) { fly(s('text', { 'font-size': 84 }, '⚡'), [x, 60], [x, PAD_Y - 6], 0); jolt(pads[i]!, 'pulse-once'); } }, i * 90));
      sound.quake();
    } else {
      fly(s('path', { d: 'M-90 40Q-80-60 10-62Q70-50 40-22Q20-34 6-14Q0 20 90 40Z', class: 'wave' }), [at()[0], PAD_Y - 10], [-140, PAD_Y - 10], 0);
    }
    if (lands) { jolt(heroBody, 'hurt'); sound.hurt(); } else sound.pop();
  }

  function clock(seconds: number): void {
    total = left = seconds / api.tempo;
  }

  /** One block of ice, or a light in the mist, in front of the hero for every finished word. */
  function block(): void {
    const n = shield.childElementCount;
    shield.append(s('g', { transform: `translate(${PADS[pad]! + 78} ${PAD_Y - 14 - n * 40})` }, sad || machine ? markup(LIGHT, { class: 'pop-in' }) : s('rect', { x: -26, y: -20, width: 52, height: 38, rx: 9, class: 'ice pop-in' })));
  }

  /** Friends who were not here yet come first, and the first two sentences use a Shift each. */
  function sentence(): string {
    if (!machine) return pick(fight.shields!);
    let free = fight.shields!.filter((x) => !called.includes(x));
    if (!free.length) { called.length = 0; free = fight.shields!; }
    const other = called.length === 1 ? free.filter((x) => shiftFor(x[0]!) !== shiftFor(called[0]![0]!)) : free;
    const text = pick(other);
    called.push(text);
    return text;
  }

  /** The friend who was called comes running and stays, between the pads. */
  function join(text: string): void {
    const who = fight.helpers?.[text];
    if (!who) return;
    const big = ['blijkolos', 'gorgel', 'draak', 'bui', 'kleurvlek'].includes(who);
    if (team.childElementCount >= 4) team.firstElementChild!.remove();
    team.append(s('g', { class: 'hopper slow' }, s('g', { class: 'pop-in' }, markup(actorMarkup(who, api.profile.character), { transform: `scale(${big ? 0.5 : 0.9})` }))));
    stand();
    sound.talk(who);
  }
  const stand = () => [...team.children].forEach((x, i) => moveTo(x as SVGElement, PADS[0]! - 82 + i * (PADS[1]! - PADS[0]!), PAD_Y - 66));

  /** One word on a plate at the bottom. */
  function plate(text: string, cls: string): Spot {
    const word = new TypedWord(text);
    const label = wordLabel(text, 500, 456, Math.min(text.length > 7 ? 50 : 62, (room - 40) / (text.length * 0.56)));
    const half = Math.min(room / 2 - 8, Math.max(170, text.length * 21 + 30));
    const g = s('g', {}, s('rect', { x: 500 - half, y: 400, width: half * 2, height: 84, rx: 30, class: cls }), label.el);
    words.append(g);
    return { word, el: g, update: label.update, pad };
  }

  function next(): void {
    words.replaceChildren();
    shield.replaceChildren();
    waiting = false;
    slips = 0;
    warning.classList.remove('show');
    pads.forEach((x) => x.classList.remove('hot'));
    body.classList.toggle('dizzy', mode === 'dizzy');
    const calm = !api.timed || mode === 'dizzy' || mode === 'land';
    timer.classList.toggle('off', calm);
    timerTrack.classList.toggle('off', calm);
    balloon.classList.toggle('off', mode !== 'land');
    if (mode === 'dizzy') return choices.set([plate(pick(fight.burst), 'plate gold')]);
    if (mode === 'throw') {
      const spot = plate(api.nextWord(), 'plate');
      clock(5 + 1.5 * spot.word.text.length);
      return choices.set([spot]);
    }
    // A moment without a clock: choose a cloud and come down.
    if (mode === 'land') return choices.set(offerPads(shuffled([0, 1, 2]).slice(0, 2)));
    const options = fight.phases[phase()]!;
    attack = pick(options.length > 1 ? options.filter((a) => a !== last) : options);
    last = attack;
    jolt(look, 'pulse-once');
    if (attack === 'breath') {
      const spot = plate(sentence(), 'plate jump');
      pads.forEach((x) => x.classList.add('hot'));
      // This message goes before any other: it says what to do.
      el.querySelectorAll('.float-text').forEach((x) => x.remove());
      floatText(el, sad ? t.bossMist : machine ? t.bossSuck : t.bossBreath, 380, 160);
      clock(6 + 1.6 * effort(spot.word.text));
      waiting = !sentences++;
      return choices.set([spot]);
    }
    if (attack === 'bolt') {
      const spot = plate(api.nextWord(), 'plate jump');
      pads.forEach((x) => x.classList.add('hot'));
      // Far away from the hero, so that there is room to float.
      place = PLACES.reduce((best, p, i) => (Math.abs(p[0] - PADS[pad]!) > Math.abs(PLACES[best]![0] - PADS[pad]!) ? i : best), 0);
      moveTo(bossBox, at()[0], at()[1]);
      floatText(el, machine ? t.bossShort : t.bossBolt, 500, 200);
      clock(3 + 1.5 * spot.word.text.length);
      return choices.set([spot]);
    }
    if (attack !== 'spit') {
      const spot = plate(api.nextWord(), 'plate jump');
      floatText(el, attack === 'roll' ? t.bossRoll : attack === 'swoop' ? t.bossSwoop : t.bossWave, PADS[pad]!, 210);
      clock(3 + 1.3 * spot.word.text.length);
      return choices.set([spot]);
    }
    moveTo(warning, PADS[pad]!, PAD_Y);
    warning.classList.add('show');
    const free = PADS.map((_, i) => i).filter((i) => i !== pad);
    const spots = offerPads(free);
    clock(3 + 1.3 * Math.max(...spots.map((o) => o.word.text.length)));
    choices.set(spots);
  }

  /** A word at each of two pads. */
  function offerPads(free: number[]): Spot[] {
    return differentWords(api, 2).map((word, i): Spot => {
      const label = wordLabel(word.text, 0, 299, word.text.length > 6 ? 27 : 34);
      const half = Math.max(52, word.text.length * 10 + 16);
      const g = s('g', { class: 'spot' }, s('rect', { x: -half, y: 262, width: half * 2, height: 52, rx: 24, class: 'plate' }), label.el);
      words.append(s('g', { transform: `translate(${PADS[free[i]!]!} 0)` }, g));
      return { word, el: g, update: label.update, pad: free[i]! };
    });
  }

  function hurtBoss(amount: number): void {
    const before = phase();
    hp = Math.max(0, hp - amount);
    set(hpBar, { width: (hp / fight.health) * 440 });
    if (sad) {
      look.innerHTML = blobMarkup(Math.round((1 - hp / fight.health) * STAINS), hp <= 0);
      jolt(look, 'pulse-once');
      if (mode === 'throw' && hp > 0 && phase() === before && Math.random() < 0.4) floatText(el, t.bossKnows, at()[0], at()[1] - 60);
    } else jolt(look, 'hurt');
    if (hp <= 0 && !over) {
      over = true;
      if (!sad) bossBox.classList.add('defeated');
      if (machine) {
        el.querySelectorAll('.float-text').forEach((x) => x.remove());
        floatText(el, t.bossBurp, 500, 170);
        for (let i = 0; i < 12; i++) setTimeout(() => { if (el.isConnected) fly(s('text', { 'font-size': 46 }, ['🍬', '🍭', '🍓', '🍋', '🧁', '🍩'][i % 6]!), at(), [PADS[0]! - 60 + i * 70, PAD_Y - 10], 190); }, i * 70);
        [...team.children].forEach((x) => jolt(x.firstElementChild!, 'burp'));
      }
      api.finish(true, lives === LIVES && api.timed ? ['boss-no-hit'] : [], { livesLeft: lives, bossHealth: 0 });
    } else if (phase() > before) { floatText(el, sad ? t.bossAlmost : t.bossAngry, 500, 150); sound[sad ? 'power' : 'quake'](); }
  }

  /** From escaping to throwing, and round again until he is dizzy. */
  function advance(): void {
    if (mode === 'attack' || mode === 'rest' || mode === 'land') { mode = 'throw'; throws = 0; }
    else if (mode === 'throw' && ++throws >= THROWS) {
      if (++round >= ROUNDS) {
        round = burst = 0;
        mode = 'dizzy';
        sound.power();
        // The same throw can also make him angry; this message says what to do.
        el.querySelectorAll('.float-text').forEach((x) => x.remove());
        floatText(el, sad ? t.bossTickled : t.dizzy, 500, 150);
      } else mode = 'attack';
    } else if (mode === 'dizzy') mode = 'attack';
    if (mode !== 'dizzy') moveBoss();
    next();
  }

  /** Too late, or too many mistakes without a clock. */
  function caught(costs: boolean): void {
    const spot = choices.items[0]!;
    // Half a shield is good enough to keep the heart.
    const half = attack === 'breath' && costs && shield.childElementCount * 2 >= spot.word.text.split(' ').length;
    strike(!half, pad);
    if (half) {
      api.struggle();
      floatText(el, t.bossClose, 500, 200);
    } else if (costs) {
      lives--;
      life.update(lives);
      api.struggle();
      if (lives <= 0) { over = true; return api.finish(false, [], { livesLeft: 0, bossHealth: Math.round((hp / fight.health) * 100) }); }
    } else floatText(el, t.bossSplat, PADS[pad]!, 200);
    advance();
  }

  /** Everything that does not move by itself. */
  function arrange(): void {
    padBoxes.forEach((x, i) => set(x, { transform: `translate(${PADS[i]} ${PAD_Y})` }));
    heroAt();
    moveTo(bossBox, at()[0], at()[1]);
    stand();
    moveTo(warning, PADS[pad]!, PAD_Y);
    if (mode === 'land' || (mode === 'attack' && attack === 'spit')) choices.items.forEach((o) => set(o.el.parentElement!, { transform: `translate(${PADS[o.pad]} 0)` }));
  }

  life.update(lives);
  arrange();
  next();

  return {
    el,
    fit(aspect) {
      const see = zoom(el, aspect, 225, 0, 550, 495, 0.8), small = !!aspect;
      [PADS, PLACES] = small ? [SMALL_PADS, SMALL_PLACES] : [WIDE_PADS, WIDE_PLACES];
      room = see.right - see.left;
      set(life.el, { transform: small ? `translate(${see.left - 8} ${see.top - 6})` : '' });
      const scale = (room - 250) / 440;
      set(health, { transform: small ? `translate(${see.right - 14 - 960 * scale} ${see.top - 6}) scale(${scale} 1)` : '' });
      cover(backdrop, 332, small ? see : undefined);
      arrange();
      // A long sentence that was already there, after turning the phone.
      const plate = choices.items[0]?.el.firstElementChild;
      if (small && mode !== 'rest' && attack === 'breath' && plate) { choices.items[0]!.el.querySelector('.word')!.setAttribute('font-size', String(Math.min(50, (room - 40) / (choices.items[0]!.word.text.length * 0.56)))); set(plate, { x: 500 - room / 2 + 8, width: room - 16 }); }
    },
    key(ch) {
      if (over || mode === 'rest') return;
      // Only the sentences have spaces. A wrong or forgotten one is no mistake: the word gives a nudge.
      const now = choices.items.find((o) => o.word.pos > 0);
      if (nudged(api, now?.word, ch)) { if (now) jolt(now.el, 'pulse-once'); return; }
      const { done, missed, hit } = choices.key(ch);
      if (hit) waiting = false;
      if (attack === 'breath' && mode === 'attack' && (ch === ' ' || done)) { block(); sound.pop(); }
      if (missed) {
        if (!api.timed && mode === 'attack' && ++slips >= (attack === 'breath' ? SHIELD_SLIPS : SLIPS)) caught(false);
        return;
      }
      if (mode === 'dizzy') {
        hurtBoss(DIZZY_DAMAGE);
        if (over) return;
        if (++burst >= DIZZY_LETTERS) return advance();
        if (done) next();
        return;
      }
      if (!done) return;
      if (mode === 'throw') {
        jolt(heroBody, 'toss');
        sound.pop();
        const [x, y] = at();
        fly(fight.who === 'bui' ? markup(FEATHER) : s('text', { 'font-size': 44 }, pick(THROWN[fight.who] ?? ['🍬', '🍭', '🍩', '🧁'])), [PADS[pad]!, PAD_Y - 60], [x, y], 130);
        hurtBoss(DAMAGE);
        if (over) return;
        return advance();
      }
      if (mode === 'land') {
        pad = done.pad;
        jolt(heroBody, 'dip');
        sound.pop();
        advance();
        return heroAt();
      }
      const from = pad;
      if (attack === 'bolt') {
        strike(false, from);
        mode = 'land';
        heroAt();
        next();
        return floatText(el, t.bossLand, 500, 130);
      }
      if (attack === 'breath') {
        // The fire melts on the ice, or the mist clears; nothing to type for a moment, so the hands can relax.
        strike(false, from);
        join(done.word.text);
        floatText(el, sad ? t.bossMistGone : machine ? t.bossTogether : t.bossShield, PADS[pad]! + 80, 200);
        words.replaceChildren();
        choices.items = [];
        api.expect('');
        mode = 'rest';
        rest = REST;
        return;
      }
      jolt(heroBody, attack === 'swoop' ? 'dip' : 'leap');
      if (attack === 'spit') { pad = done.pad; moveTo(heroBox, PADS[pad]!, PAD_Y - 56); }
      strike(false, from);
      advance();
    },
    tick(dt) {
      if (over) return;
      if (mode === 'rest') { if ((rest -= dt) <= 0) advance(); return; }
      if (!api.timed || mode === 'dizzy' || mode === 'land' || waiting) return;
      left -= dt;
      set(timer, { width: Math.max(0, left / total) * 340 });
      if (left > 0) return;
      // Missing a chance to throw costs nothing.
      if (mode === 'attack') caught(true); else advance();
    },
  };
}
