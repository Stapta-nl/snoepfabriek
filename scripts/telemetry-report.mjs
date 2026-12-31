// Summarises a play data download: npm run telemetry -- telemetry/speeldata-2026-01-01.json
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const percent = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : '-');
const groupBy = (list, key) => Object.entries(Object.groupBy(list, key));

function letters(records) {
  const total = {};
  for (const r of records) {
    for (const [ch, k] of Object.entries(r.keys)) {
      const x = (total[ch] ??= { hits: 0, misses: 0, ms: [] });
      x.hits += k.hits;
      x.misses += k.misses;
      if (r.reaction[ch] !== undefined) x.ms.push(r.reaction[ch]);
    }
  }
  return total;
}

export function report(data) {
  if (data?.kind !== 'snoepfabriek-speeldata' || data.version !== 1) throw new Error('Not a Snoepfabriek play data file');
  const out = [];
  const versions = [...new Set(data.records.map((r) => r.version))];
  out.push(`${data.records.length} records, versions: ${versions.join(', ') || '-'}`);
  for (const [player, records] of groupBy(data.records, (r) => r.player)) {
    const games = records.filter((r) => r.kind === 'game');
    // Tapping on a screen says nothing about fingers, so those rounds have their own rows and stay out of the letters.
    const typed = records.filter((r) => !r.touch);
    const days = new Set(records.map((r) => r.at.slice(0, 10))).size;
    const minutes = Math.round(records.reduce((n, r) => n + r.seconds, 0) / 60);
    out.push('', `## ${player}: ${games.length} games, ${minutes} min on ${days} day(s)`, '', '| Room | Tempo | Played | Won | Quit | Correct | Letters/min | Median s | Fun (1-3) |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const [, g] of groupBy(games, (r) => `${r.stage}|${r.tempo}|${!!r.touch}`)) {
      const all = Object.values(letters(g));
      const hits = all.reduce((n, k) => n + k.hits, 0), misses = all.reduce((n, k) => n + k.misses, 0);
      const seconds = g.reduce((n, r) => n + r.seconds, 0);
      const fun = g.filter((r) => r.fun).map((r) => r.fun);
      out.push(`| ${[g[0].stage, g[0].tempo + (g[0].touch ? ' (tapped)' : ''), g.length, percent(g.filter((r) => r.outcome === 'won').length, g.length), percent(g.filter((r) => r.outcome === 'quit').length, g.length),
        percent(hits, hits + misses), hits && seconds ? Math.round((hits / seconds) * 60) : '-', median(g.map((r) => r.seconds)),
        fun.length ? (fun.reduce((a, b) => a + b) / fun.length).toFixed(1) : '-'].join(' | ')} |`);
    }
    out.push('', 'Letters, hardest first:');
    for (const [ch, k] of Object.entries(letters(typed)).sort(([, a], [, b]) => b.misses / (b.hits + b.misses) - a.misses / (a.hits + a.misses))) {
      out.push(`- ${ch}: ${percent(k.hits, k.hits + k.misses)} of ${k.hits + k.misses}${k.ms.length ? `, ${median(k.ms)} ms` : ''}`);
    }
    const mixups = {};
    for (const r of typed) for (const [pair, n] of Object.entries(r.mixups)) mixups[pair] = (mixups[pair] ?? 0) + n;
    const top = Object.entries(mixups).sort(([, a], [, b]) => b - a).slice(0, 8);
    if (top.length) out.push('', `Common mix-ups (expected>typed): ${top.map(([p, n]) => `${p} ${n}x`).join(', ')}`);
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: npm run telemetry -- <file.json>');
    process.exit(1);
  }
  console.log(report(JSON.parse(readFileSync(file, 'utf8'))));
}
