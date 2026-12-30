import { t } from '../content/nl';
import { sound } from '../core/audio';
import { TypedWord } from '../core/typing';
import { heroMarkup, KOLOS } from '../ui/character';
import { markup, s, set, wordLabel } from '../ui/dom';
import { floatText, hearts } from './fx';
import { H, W, type Game, type GameApi } from './types';

const HP = 26, LIVES = 5, WORDS_PER_ROUND = 5, DAMAGE = 1.5, DIZZY_DAMAGE = 0.35;

/** Type each word before the boss strikes. After five words he is dizzy: every letter hurts him. */
export function boss(api: GameApi): Game {
  const kolos = markup(KOLOS);
  const kolosBox = s('g', { transform: 'translate(700 200)' }, kolos);
  const hero = markup(heroMarkup(api.profile.character));
  const heroBox = s('g', { transform: 'translate(210 280) scale(1.3)' }, hero);
  const life = hearts(LIVES, 40, 40);
  const hpBar = s('rect', { x: 520, y: 24, width: 440, height: 22, rx: 11, fill: '#ff4f79' });
  const timer = s('rect', { x: 330, y: 376, width: 340, height: 12, rx: 6, fill: '#ffd23f' });
  const wordBox = s('g');
  const el = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'field' },
    s('path', { d: 'M-750 330Q-625 312-500 330T-250 330T0 330T250 330T500 330T750 330T1000 330T1250 330T1500 330T1750 330V500H-750Z', class: 'choco' }),
    kolosBox, heroBox, life.el, s('rect', { x: 520, y: 24, width: 440, height: 22, rx: 11, class: 'track' }), hpBar,
    s('rect', { x: 330, y: 376, width: 340, height: 12, rx: 6, class: 'track' }), timer, wordBox);

  let word: TypedWord, label: ReturnType<typeof wordLabel>;
  let hp = HP, lives = LIVES, inRound = 0, dizzy = false, left = 0, total = 1, over = false;

  const jolt = (node: Element, cls: string) => {
    node.classList.remove(cls);
    void node.getBoundingClientRect();
    node.classList.add(cls);
  };

  function nextWord(): void {
    // Fast bursts use strong fingers only.
    const burst = dizzy ? api.stage.burst : undefined;
    word = new TypedWord(burst ? burst[Math.floor(Math.random() * burst.length)]! : api.nextWord());
    if (!dizzy) {
      // Angrier below half health.
      total = left = ((5 + 1.5 * word.text.length) * (hp < HP / 2 ? 0.8 : 1)) / api.tempo;
    }
    label = wordLabel(word.text, 500, 456, 66);
    wordBox.replaceChildren(s('rect', { x: 330, y: 396, width: 340, height: 88, rx: 30, class: dizzy ? 'plate gold' : 'plate' }), label.el);
    api.expect(word.next);
  }

  function hurtBoss(amount: number): void {
    hp = Math.max(0, hp - amount);
    set(hpBar, { width: (hp / HP) * 440 });
    jolt(kolos, 'hurt');
    if (hp <= 0 && !over) {
      over = true;
      kolosBox.classList.add('defeated');
      api.finish(true, lives === LIVES ? ['boss-no-hit'] : [], { livesLeft: lives, bossHealth: 0 });
    }
  }

  function setDizzy(on: boolean): void {
    dizzy = on;
    inRound = 0;
    kolos.classList.toggle('dizzy', on);
    if (on) { total = left = 7 / api.tempo; sound.power(); floatText(el, t.dizzy, 700, 110); }
  }
  life.update(lives);
  nextWord();

  return {
    el,
    key(ch) {
      if (over || ch === ' ') return;
      if (!word.type(ch)) return api.miss(word.next, ch);
      api.hit(ch);
      label.update(word.pos);
      api.expect(word.next);
      if (dizzy) hurtBoss(DIZZY_DAMAGE);
      if (over || !word.done) return;
      if (!dizzy) {
        const candy = s('circle', { r: 20, class: 'throw', fill: '#ffd23f' });
        el.append(candy);
        setTimeout(() => candy.remove(), 350);
        sound.pop();
        hurtBoss(DAMAGE);
        if (over) return;
        if (++inRound >= WORDS_PER_ROUND) setDizzy(true);
      }
      nextWord();
    },
    tick(dt) {
      if (over) return;
      left -= dt;
      set(timer, { width: Math.max(0, left / total) * 340 });
      if (left > 0) return;
      if (dizzy) setDizzy(false);
      else {
        lives--;
        life.update(lives);
        sound.hurt();
        api.struggle();
        jolt(kolos, 'strike');
        jolt(hero, 'hurt');
        if (lives <= 0) { over = true; return api.finish(false, [], { livesLeft: 0, bossHealth: Math.round((hp / HP) * 100) }); }
      }
      nextWord();
    },
  };
}
