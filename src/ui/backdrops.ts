import type { Backdrop } from '../content/story';
import { markup } from './dom';

/** Illustrated sets for the story scenes, 1000 x 560. The floor starts at y = 430. */
const gear = (x: number, y: number, r: number, fill: string, back = false) =>
  `<g transform="translate(${x} ${y})"><g class="gear${back ? ' back' : ''}"><circle r="${r}" fill="none" stroke="${fill}" stroke-width="${r * 0.55}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${-r * 0.17}" y="${-r * 1.5}" width="${r * 0.34}" height="${r * 0.5}" rx="3" fill="${fill}" transform="rotate(${i * 45})"/>`).join('')}</g></g>`;
const lamp = (x: number, drop: number) =>
  `<path d="M${x} 0V${drop}" stroke="#0b1e28" stroke-width="6"/><path class="beam" d="M${x - 26} ${drop + 30}L${x - 110} 430H${x + 110}L${x + 26} ${drop + 30}Z" fill="#ffd23f" opacity=".13"/><path d="M${x - 36} ${drop + 34}Q${x} ${drop - 26} ${x + 36} ${drop + 34}Z" fill="#ff4f79"/><circle class="bulb" cx="${x}" cy="${drop + 36}" r="10" fill="#ffe9a8"/>`;
const pipe = (d: string, color: string) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="30"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7"/>`;
const candy = (x: number, y: number, c: string) => `<circle cx="${x}" cy="${y}" r="17" fill="${c}"/><circle cx="${x - 5}" cy="${y - 6}" r="4" fill="#fff" opacity=".7"/>`;
const room = (wall: string, floor: string, edge: string) => `<path d="M0 0H1000V560H0Z" fill="${wall}"/><path d="M0 430H1000V560H0Z" fill="${floor}"/><path d="M0 430H1000" stroke="${edge}" stroke-width="10"/>`;
const COLORS = ['#ff4f79', '#ffd23f', '#35d6b5', '#4aa8ff', '#a77bff', '#ff8a3d'];

const reeds = (xs: number[], y: number) => xs.map((x, i) => `<path d="M${x} ${y}Q${x + 6} ${y - 60} ${x + 12 - i * 4} ${y - 130 - (i % 3) * 22}" stroke="#2f7a4d" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="${x + 12 - i * 4}" cy="${y - 130 - (i % 3) * 22}" rx="10" ry="26" fill="#8a5230"/>`).join('');
const swamp = (sky: string, water: string, trees: string) => `<path d="M0 0H1000V560H0Z" fill="${sky}"/><path d="M0 420V250Q60 170 130 240Q190 130 290 230Q370 160 450 250Q540 150 640 235Q740 140 820 240Q900 170 1000 250V420Z" fill="${trees}"/><path class="river" d="M-200 428Q-150 412-100 428T0 428T100 428T200 428T300 428T400 428T500 428T600 428T700 428T800 428T900 428T1000 428T1100 428T1200 428V580H-200Z" fill="${water}"/>`;

const crystal = (x: number, y: number, r: number, c: string) => `<path d="M${x - r} ${y}L${x - r * 0.6} ${y - r * 2}L${x} ${y - r * 2.7}L${x + r * 0.6} ${y - r * 2}L${x + r} ${y}Z" fill="${c}"/><path d="M${x} ${y - r * 2.7}V${y}" stroke="#fff" stroke-opacity=".4" stroke-width="4"/>`;
const steam = (x: number, y: number) => [[0, 0, 34], [38, -30, 44], [-30, -42, 40], [14, -78, 48]].map(([dx, dy, r]) => `<circle class="bulb" cx="${x + dx!}" cy="${y + dy!}" r="${r}" fill="#a9a3b0" opacity=".6"/>`).join('');

const puffs = (y: number, fill: string, shift = 0) => `<path d="M-40 900V${y}${Array.from({ length: 10 }, (_, i) => `q${30 + (i + shift) % 3 * 8}-${50 + (i * 7 + shift) % 3 * 16} ${108} 0`).join('')}V900Z" fill="${fill}"/>`;
const fluff = (x: number, y: number, k: number, fill: string, o = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-60 14Q-70-16-36-20Q-22-52 10-36Q44-46 50-14Q76-6 62 16Q0 30-60 14Z" fill="${fill}" opacity="${o}"/>`;
const starry = (list: number[][], fill = '#ffe9a8') => list.map(([x, y, r]) => `<circle class="bulb" cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('');

const SETS: Record<Backdrop, string> = {
  hal: room('#2b6a7c', '#1b4452', '#ff8fb3') +
    Array.from({ length: 10 }, (_, i) => `<path d="M${i * 110 - 30} 435L${i * 130 - 130} 560H${i * 130 - 65}L${i * 110 + 25} 435Z" fill="#225766"/>`).join('') +
    [150, 500, 850].map((x) => `<path d="M${x - 62} 300V150Q${x} 60 ${x + 62} 150V300Z" fill="#122c38" stroke="#ffe0ea" stroke-width="9"/><path d="M${x} 105V300M${x - 62} 200H${x + 62}" stroke="#ffe0ea" stroke-width="6"/>`).join('') +
    '<circle cx="526" cy="150" r="22" fill="#ffe9a8"/>' + lamp(325, 40) + lamp(675, 40) +
    `<path d="M880 430L892 370H958L970 430Z" fill="#ff4f79"/><circle cx="925" cy="325" r="54" fill="#cfeef0" opacity=".35"/>${COLORS.map((c, i) => candy(897 + (i % 3) * 28, 340 + (i > 2 ? -26 : 4), c)).join('')}<path d="M890 278H960L950 262H900Z" fill="#ff4f79"/>`,
  machine: room('#39406f', '#262b50', '#ffd23f') + pipe('M-20 90H260V190H420', '#35d6b5') + pipe('M1020 70H820V170H700', '#ff8a3d') +
    gear(120, 270, 44, '#565f9c') + gear(208, 320, 28, '#6d77b8', true) +
    `<path d="M400 110H720L650 210H470Z" fill="#ff8fb3"/><rect x="440" y="206" width="240" height="190" rx="26" fill="#ff4f79"/><circle cx="560" cy="290" r="52" fill="#262b50" stroke="#ffd23f" stroke-width="9"/><path class="needle" d="M560 290L592 262" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M530 390H590V432H530Z" fill="#262b50"/>` +
    [455, 480, 640, 665].map((x, i) => `<circle class="bulb" cx="${x}" cy="372" r="8" fill="${COLORS[i + 1]}"/>`).join('') +
    Array.from({ length: 13 }, (_, i) => candy(790 + (i % 7) * 29 + (i > 6 ? 14 : 0), 420 - Math.floor(i / 7) * 25, COLORS[i % 6]!)).join(''),
  siroop: room('#5a2d55', '#3d1d3b', '#ff8fb3') + pipe('M-20 60H1020', '#7d4377') +
    [140, 390, 640, 890].map((x, i) => `<path d="M${x} 60V150" stroke="#7d4377" stroke-width="22"/><rect x="${x - 82}" y="170" width="164" height="230" rx="34" fill="#8c4d84"/><path d="M${x - 82} 220Q${x - 40} ${200 + (i % 2) * 30} ${x} 220T${x + 82} 220V366Q${x + 82} 400 ${x + 48} 400H${x - 48}Q${x - 82} 400 ${x - 82} 366Z" fill="${COLORS[i]}"/><path d="M${x - 60} 200V330" stroke="#fff" stroke-opacity=".3" stroke-width="10" stroke-linecap="round"/><circle class="drip" cx="${x + 34}" cy="400" r="11" fill="${COLORS[i]}"/>`).join('') +
    '<ellipse cx="280" cy="500" rx="150" ry="22" fill="#ff4f79" opacity=".55"/><ellipse cx="730" cy="520" rx="190" ry="24" fill="#35d6b5" opacity=".4"/>',
  band: room('#8a4b2f', '#5c2f1e', '#ffd23f') + gear(90, 120, 52, '#a96340') + gear(205, 80, 32, '#c27a52', true) + gear(900, 140, 60, '#a96340', true) +
    [220, 330].map((y, r) => `<rect x="-20" y="${y}" width="1040" height="26" rx="13" fill="#3a1c12"/><g class="belt-row${r ? ' back' : ''}">${Array.from({ length: 12 }, (_, i) => `<rect x="${i * 120 - 120}" y="${y - 42}" width="54" height="42" rx="9" fill="${COLORS[(i + r) % 6]}"/><path d="M${i * 120 - 93} ${y - 42}V${y}" stroke="#fff" stroke-width="7" opacity=".7"/>`).join('')}</g>`).join('') + lamp(500, 20),
  deur: room('#37505a', '#22343c', '#8fa7ab') +
    Array.from({ length: 28 }, (_, i) => `<rect x="${(i % 7) * 156 - (Math.floor(i / 7) % 2) * 78}" y="${Math.floor(i / 7) * 106 + 6}" width="146" height="96" rx="12" fill="#416069"/>`).join('') +
    `<path d="M600 432V190Q720 50 840 190V432Z" fill="#8a5230" stroke="#ffd23f" stroke-width="14"/><path d="M680 150V432M760 150V432" stroke="#6b3c20" stroke-width="7"/><path d="M604 230H836M604 370H836" stroke="#ffd23f" stroke-width="11"/><rect x="668" y="266" width="104" height="70" rx="13" fill="#122c38" stroke="#ffd23f" stroke-width="6"/><text x="720" y="315" text-anchor="middle" font-size="36" fill="#35d6b5" font-family="Lilita One">???</text>` + lamp(280, 30),
  rivier: `<path d="M0 0H1000V560H0Z" fill="#2c2350"/><path d="M0 0H1000V90L930 170L880 80L800 210L730 90L620 140L540 60L440 190L370 80L270 130L200 60L110 200L50 90L0 150Z" fill="#1b1538"/>` +
    [[90, 330], [330, 260], [640, 290], [930, 250]].map(([x, y], i) => `<path d="M${x! - 26} ${y! + 170}L${x} ${y}L${x! + 26} ${y! + 170}Z" fill="${COLORS[i + 1]}" opacity=".5"/>`).join('') +
    `<path d="M0 420Q250 396 500 420T1000 420V560H0Z" fill="#3d3168"/><path class="river" d="M-200 488Q-150 470-100 488T0 488T100 488T200 488T300 488T400 488T500 488T600 488T700 488T800 488T900 488T1000 488T1100 488T1200 488V580H-200Z" fill="#7a3b2e"/><path d="M400 500Q520 545 640 500Q600 540 520 540T400 500Z" fill="#ff8a3d"/><path d="M455 478L590 536" stroke="#ffe0b0" stroke-width="7" stroke-linecap="round"/>`,
  steiger: swamp('#123c4a', '#1b5c5e', '#0f3038') +
    '<circle cx="820" cy="90" r="44" fill="#ffe9a8"/>' + reeds([40, 90, 930, 975], 440) +
    `<path d="M150 440H1000V468H150Z" fill="#a96340"/>${Array.from({ length: 11 }, (_, i) => `<path d="M${175 + i * 78} 440V468" stroke="#6b3c20" stroke-width="5"/>`).join('')}<path d="M220 468V560M480 468V560M740 468V560" stroke="#6b3c20" stroke-width="20"/><path d="M620 440V250H720" fill="none" stroke="#6b3c20" stroke-width="13"/><path d="M720 250V276" stroke="#0b1e28" stroke-width="5"/><rect x="700" y="276" width="40" height="52" rx="10" fill="#ffd23f" class="bulb"/><path d="M250 440V400H330V440M250 420H330" stroke="#6b3c20" stroke-width="9" fill="none"/>`,
  moeras: swamp('#1f6a63', '#2f9c86', '#17524e') + '<circle cx="180" cy="100" r="52" fill="#ffe9a8" opacity=".85"/>' + reeds([30, 80, 140, 860, 920, 970], 450) +
    [[300, 500, 70], [690, 520, 90], [500, 478, 46]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r! * 0.24}" fill="#7ed957"/><circle cx="${x! + r! * 0.4}" cy="${y! - 10}" r="12" fill="#ff8fb3"/>`).join('') +
    [[250, 330, 14], [420, 280, 20], [610, 320, 11], [760, 250, 17]].map(([x, y, r]) => `<circle class="bulb" cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e9fff4" stroke-width="4"/>`).join(''),
  brouwerij: room('#4c3a63', '#33264a', '#5fd6a0') + pipe('M-20 70H400V130', '#5fd6a0') + pipe('M1020 70H620V130', '#ffd23f') +
    `<path d="M380 130H640L610 190H410Z" fill="#8fa7ab"/><path d="M370 200H650V330Q650 410 510 410T370 330Z" fill="#c9793f"/><path d="M370 236H650" stroke="#ffd9a8" stroke-width="9"/><circle cx="510" cy="310" r="38" fill="#33264a" stroke="#ffd9a8" stroke-width="8"/><path class="needle" d="M510 310L534 290" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M420 405V432M600 405V432" stroke="#8fa7ab" stroke-width="16"/>` +
    [[60, 240], [60, 360], [740, 240], [740, 360]].map(([x, y], r) => `<path d="M${x} ${y}H${x! + 210}" stroke="#a96340" stroke-width="13"/>${[0, 1, 2, 3].map((i) => `<path d="M${x! + 14 + i * 50} ${y! - 6}V${y! - 46}L${x! + 24 + i * 50} ${y! - 58}V${y! - 74}H${x! + 34 + i * 50}V${y! - 58}L${x! + 44 + i * 50} ${y! - 46}V${y! - 6}Z" fill="${COLORS[(i + r) % 6]}"/>`).join('')}`).join(''),
  // The crater is at (500, 165): in the bonbon rain, sweets fly out of it.
  vulkaan: `<path d="M0 0H1000V560H0Z" fill="#5b2a6e"/><path d="M0 300Q500 60 1000 300V430H0Z" fill="#a83a70" opacity=".5"/>` + steam(500, 128) +
    [[110, 60], [230, 130], [790, 70], [900, 150], [330, 50]].map(([x, y]) => `<circle class="bulb" cx="${x}" cy="${y}" r="5" fill="#ffe9a8"/>`).join('') +
    `<path d="M-60 434L120 290L230 360L330 280V434ZM1060 434L900 270L790 350L690 290V434Z" fill="#43235c"/><path d="M130 434Q350 330 420 170H580Q650 330 870 434Z" fill="#7d3558"/>
    <ellipse cx="500" cy="170" rx="82" ry="20" fill="#ff8a3d"/><ellipse cx="500" cy="168" rx="58" ry="11" fill="#ffd23f"/>
    <path d="M440 178Q436 250 404 300T350 434H410Q420 350 444 300T474 186ZM530 186Q540 260 566 310T600 434H668Q640 350 604 290T562 178ZM488 188Q484 240 496 270Q506 290 510 262T512 188Z" fill="#c4602f"/><path d="M446 196Q444 250 420 300M546 200Q556 260 584 310" stroke="#ffb03d" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M0 430H1000V560H0Z" fill="#8a3f5c"/><path d="M0 430H1000" stroke="#35d6b5" stroke-width="10"/>` + crystal(70, 432, 22, '#35d6b5') + crystal(112, 432, 14, '#ff8fb3') + crystal(915, 432, 24, '#ffd23f') + crystal(870, 432, 14, '#35d6b5'),
  mijn: `<path d="M0 0H1000V560H0Z" fill="#6b3560"/><path d="M0 0H1000V130Q930 210 860 120T700 130T540 90T380 130T210 110T60 170L0 130Z" fill="#43235c"/><path d="M0 150Q90 260 60 430H0ZM1000 150Q900 260 940 430H1000Z" fill="#43235c"/>` +
    `<path d="M380 430V270Q500 160 620 270V430Z" fill="#2f1845"/><path d="M362 430V270H396V430M604 430V270H638V430M346 246H654V276H346Z" fill="#e0985a"/>` + lamp(250, 70) + lamp(750, 70) +
    `<path d="M0 430H1000V560H0Z" fill="#8f4f5c"/><path d="M0 430H1000" stroke="#ffb03d" stroke-width="8"/><path d="M440 432L300 560M560 432L700 560" stroke="#d9c7ea" stroke-width="9"/>${[450, 480, 516, 552].map((y, i) => `<path d="M${430 - i * 34} ${y}H${570 + i * 34}" stroke="#5a2d3a" stroke-width="${9 + i * 3}"/>`).join('')}` +
    crystal(110, 432, 26, '#ff8fb3') + crystal(158, 432, 16, '#35d6b5') + crystal(846, 432, 18, '#ffd23f') + crystal(900, 432, 30, '#4aa8ff') + candy(300, 210, '#ffd23f') + candy(690, 190, '#35d6b5') + candy(180, 270, '#ff4f79') + candy(820, 280, '#a77bff'),
  nacht: `<path d="M0 0H1000V560H0Z" fill="#1d1a4f"/><path d="M0 250Q500 130 1000 250V560H0Z" fill="#3a2a78" opacity=".7"/><circle cx="840" cy="100" r="54" fill="#ffe9a8"/><circle cx="818" cy="86" r="48" fill="#1d1a4f"/>` +
    starry([[70, 70, 4], [160, 150, 3], [250, 50, 5], [340, 130, 3], [430, 60, 4], [520, 170, 3], [610, 40, 5], [690, 140, 3], [930, 190, 4], [90, 260, 3], [380, 240, 4], [760, 250, 3]]) +
    puffs(440, '#5b3f97') + puffs(480, '#8a5cb8', 1),
  wolken: `<path d="M0 0H1000V560H0Z" fill="#6f8fe0"/><path d="M0 180Q500 60 1000 180V560H0Z" fill="#c69be8" opacity=".55"/><circle cx="150" cy="96" r="46" fill="#ffe9a8"/>` +
    fluff(330, 120, 1.1, '#fff', 0.8) + fluff(640, 80, 0.8, '#fff', 0.7) + fluff(880, 170, 1.2, '#ffd9e8', 0.9) + fluff(90, 260, 1, '#ffd9e8', 0.8) +
    puffs(350, '#e58fbb') + puffs(400, '#f2a9cb', 1) + puffs(448, '#ffc8dd', 2),
  kasteel: `<path d="M0 0H1000V560H0Z" fill="#7a6fd6"/><path d="M0 220Q500 90 1000 220V560H0Z" fill="#e3a0d8" opacity=".5"/>` + fluff(130, 120, 1.1, '#fff', 0.7) + fluff(330, 210, 0.8, '#ffd9e8', 0.8) +
    `<path d="M560 440V180H600V150H640V180H800V150H840V180H880V440Z" fill="#fff6dc"/><path d="M530 440V120H610V440ZM830 440V120H910V440Z" fill="#ffe3ef"/><path d="M516 124L570 30L624 124ZM816 124L870 30L924 124Z" fill="#ff4f79"/><path d="M570 30V4L600 14L570 24M870 30V4L900 14L870 24" fill="#ffd23f" stroke="#ffd23f" stroke-width="4"/><path d="M556 200H584V240H556ZM856 200H884V240H856Z" fill="#4b3f9c"/>` +
    `<path d="M650 440V300Q720 220 790 300V440Z" fill="#8a5230" stroke="#ffd23f" stroke-width="12"/><rect x="676" y="322" width="88" height="50" rx="11" fill="#122c38" stroke="#ffd23f" stroke-width="5"/><text x="720" y="358" text-anchor="middle" font-size="28" fill="#35d6b5" font-family="Lilita One">F...</text>` + puffs(446, '#ffc8dd'),
  storm: `<path d="M0 0H1000V560H0Z" fill="#3b3566"/><path d="M0 200Q500 80 1000 200V560H0Z" fill="#6a4f94" opacity=".7"/>` + fluff(160, 70, 1.7, '#55498a') + fluff(460, 50, 1.9, '#5f5296') + fluff(800, 76, 1.8, '#55498a') +
    Array.from({ length: 22 }, (_, i) => `<path d="M${(i * 97) % 1000} ${140 + (i * 61) % 230}l-9 30" stroke="#a9c8ff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>`).join('') + puffs(430, '#8f6bb0') + puffs(470, '#b58ac8', 1),
  labyrint: room('#4a3468', '#33234c', '#ff8fb3') +
    [[90, 110], [330, 70], [640, 90], [905, 120]].map(([x, y], i) => `<path transform="translate(${x} ${y}) rotate(${i * 70})" d="M0 0a12 12 0 1 1 17 12a31 31 0 1 1 17-41a50 50 0 0 1 10 43" fill="none" stroke="#5f4585" stroke-width="15" stroke-linecap="round"/>`).join('') +
    [[210, 0], [500, 1], [790, 0]].map(([x, big]) => { const w = big ? 104 : 74, top = big ? 210 : 260; return `<path d="M${x! - w} 432V${top + w}Q${x} ${top - w * 0.6} ${x! + w} ${top + w}V432Z" fill="#1f1433" stroke="#2b1f40" stroke-width="26"/><path d="M${x! - w - 13} 432V${top + w}Q${x} ${top - w * 0.6 - 22} ${x! + w + 13} ${top + w}V432" fill="none" stroke="#ff8fb3" stroke-width="5" stroke-dasharray="26 15"/>`; }).join('') +
    [[355, 230, '#35d6b5'], [645, 230, '#ffd23f']].map(([x, y, c]) => `<path d="M${x} ${y}V${Number(y) + 70}" stroke="#2b1f40" stroke-width="13"/><circle class="bulb" cx="${x}" cy="${y}" r="21" fill="${c}"/>`).join('') +
    [[120, 480], [380, 510], [700, 486], [910, 520]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="26" ry="9" fill="#ff8fb3" opacity=".7"/>`).join(''),
  dropkelder: room('#4b3a5f', '#2f2342', '#ffd23f') + lamp(500, 20) +
    [130, 250, 370].map((y, r) => `<path d="M40 ${y}H390M610 ${y}H960" stroke="#8a5f86" stroke-width="15" stroke-linecap="round"/>${[70, 140, 210, 280, 350, 645, 715, 785, 855, 925].map((x, i) => `<path d="M${x - 20} ${y - 8}V${y - 54}H${x + 20}V${y - 8}Z" fill="${(i * 3 + r) % 7 === 0 ? COLORS[(i + r) % 6] : '#a39cad'}" stroke="#2f2342" stroke-width="4"/><path d="M${x - 23} ${y - 54}H${x + 23}V${y - 65}H${x - 23}Z" fill="#6b5a78"/><path d="M${x - 13} ${y - 40}H${x + 13}V${y - 22}H${x - 13}Z" fill="#fff6dc"/>`).join('')}`).join('') +
    '<path d="M430 300H570V340Q570 418 500 418T430 340Z" fill="#2b1f40" stroke="#ff8fb3" stroke-width="6"/><ellipse cx="500" cy="302" rx="70" ry="13" fill="#a77bff"/>',
  // Inside the tower: a stair that winds up past windows with the evening behind them.
  toren: room('#5a4a9c', '#3d3272', '#ffd23f') +
    Array.from({ length: 6 }, (_, r) => `<path d="M0 ${40 + r * 66}H1000" stroke="#6a59b0" stroke-width="5"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${(r % 2 ? 70 : 0) + i * 150} ${40 + r * 66}v66" stroke="#6a59b0" stroke-width="5"/>`).join('')}`).join('') +
    [[190, 90], [810, 90], [500, 50]].map(([x, y]) => `<path d="M${x! - 52} ${y! + 130}V${y! + 36}Q${x} ${y! - 40} ${x! + 52} ${y! + 36}V${y! + 130}Z" fill="#ff9d7a" stroke="#ffe0ea" stroke-width="9"/><circle cx="${x! + 12}" cy="${y! + 62}" r="19" fill="#ffe9a8"/><path d="M${x} ${y! - 2}V${y! + 130}" stroke="#ffe0ea" stroke-width="5"/>`).join('') +
    Array.from({ length: 9 }, (_, i) => `<path d="M${i * 120 - 30} ${412 - i * 21}h124v34h-124z" fill="${i % 2 ? '#8674cf' : '#7766c2'}"/><path d="M${i * 120 - 30} ${412 - i * 21}h124" stroke="#ffd23f" stroke-width="6"/>`).join('') +
    [[90, 250, '#ff4f79'], [350, 190, '#35d6b5'], [650, 170, '#ffd23f'], [930, 190, '#4aa8ff']].map(([x, y, c]) => candy(Number(x), Number(y), String(c))).join(''),
  // Where Florus lives: 999 little jars, a desk lamp and the moon.
  torenkamer: room('#4f4489', '#372c63', '#35d6b5') +
    `<path d="M420 260V130Q500 20 580 130V260Z" fill="#1d1a4f" stroke="#ffe0ea" stroke-width="10"/><circle cx="520" cy="130" r="26" fill="#ffe9a8"/>` + starry([[456, 120, 4], [470, 190, 3], [556, 200, 4], [545, 90, 3]]) +
    [110, 210, 310].map((y, r) => `<path d="M30 ${y}H380M620 ${y}H970" stroke="#a96340" stroke-width="13" stroke-linecap="round"/>${Array.from({ length: 16 }, (_, i) => { const x = (i < 8 ? 50 : 300) + i * 42; return `<path d="M${x - 13} ${y - 7}V${y - 40}H${x + 13}V${y - 7}Z" fill="${(i * 5 + r) % 6 === 0 ? COLORS[(i + r) % 6] : '#9a93ad'}"/><path d="M${x - 15} ${y - 40}H${x + 15}V${y - 49}H${x - 15}Z" fill="#6b5a78"/>`; }).join('')}`).join('') +
    `<path d="M130 430V376H330V430M150 376V352H230V376Z" fill="#8a5230" stroke="#2a1430" stroke-width="5"/><path d="M250 372Q266 336 300 340" stroke="#ffd23f" stroke-width="7" fill="none"/><circle class="bulb" cx="304" cy="344" r="14" fill="#ffe9a8"/>`,
  krater: `<path d="M0 0H1000V560H0Z" fill="#6e2464"/><path d="M0 330Q500 130 1000 330V430H0Z" fill="#ff8a3d" opacity=".55"/><path d="M0 0H160Q120 130 190 210T150 430H0ZM1000 0H840Q880 130 810 210T850 430H1000Z" fill="#43235c"/><path d="M160 0Q120 130 190 210T150 430M840 0Q880 130 810 210T850 430" fill="none" stroke="#ff5f8a" stroke-width="10"/>` +
    [[280, 210], [390, 120], [620, 150], [730, 240], [500, 60]].map(([x, y]) => `<circle class="bulb" cx="${x}" cy="${y}" r="7" fill="#ffd23f"/>`).join('') +
    `<path d="M0 414Q250 396 500 414T1000 414V560H0Z" fill="#a3456a"/><path class="river" d="M-200 500Q-150 484-100 500T0 500T100 500T200 500T300 500T400 500T500 500T600 500T700 500T800 500T900 500T1000 500T1100 500T1200 500V580H-200Z" fill="#b5542c"/>` + crystal(60, 416, 24, '#35d6b5') + crystal(945, 416, 24, '#ffd23f'),
};

export const backdropMarkup = (name: Backdrop) => SETS[name];

/** A set behind a mini game, wider than the field, with its floor at height `floor`. */
export const behind = (name: Backdrop, floor: number, cls = 'behind') =>
  markup(SETS[name], { transform: `translate(-150 ${floor - 556}) scale(1.3)`, class: cls });
