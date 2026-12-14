#!/usr/bin/env node
// 命式を計算する。ファイルへの保存と通信はしない。
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import { computeChart, InputError } from './lib/engine.mjs';
import { renderText } from './lib/render.mjs';

const HELP = `使い方：
  node chart.mjs                         質問に答えて入力（履歴に残りにくい）
  node chart.mjs --stdin                 JSON を標準入力から読む
  node chart.mjs --date YYYY-MM-DD --time HH:MM|unknown --time-zone Asia/Tokyo

選択項目：
  --tolerance 分          時刻の幅（例：30 なら前後30分）
  --day-boundary 値       both（既定）/ midnight / zi23
  --luck-direction 値     forward / backward / male / female。省略時は大運を計算しない
  --format 値             text（既定）/ json
  --omit-input            出力から生年月日・時刻を除く（四柱からの推定は防げない）
`;
const options = {
  date: { type: 'string' }, time: { type: 'string' }, 'time-zone': { type: 'string' },
  tolerance: { type: 'string' }, 'day-boundary': { type: 'string' }, 'luck-direction': { type: 'string' },
  format: { type: 'string', default: 'text' }, stdin: { type: 'boolean' }, 'omit-input': { type: 'boolean' }, help: { type: 'boolean' },
};

async function readStdin() {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  try { return JSON.parse(text); } catch { throw new InputError('JSON', '標準入力が JSON ではありません'); }
}
async function ask() {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try {
    const date = await rl.question('生年月日（YYYY-MM-DD）：');
    const time = await rl.question('出生時刻（HH:MM、分からなければ空欄）：');
    const timeZone = await rl.question('出生地の時差の地域名（例 Asia/Tokyo）：');
    return { date: date.trim(), time: time.trim() || null, timeZone: timeZone.trim() };
  } finally { rl.close(); }
}

try {
  let v;
  try { v = parseArgs({ options }).values; } catch (e) { throw new InputError('ARGUMENT', e.message); }
  if (v.help) { process.stdout.write(HELP); process.exit(0); }
  if (!['text', 'json'].includes(v.format)) throw new InputError('FORMAT', 'format は text / json のいずれかです');
  let input;
  if (v.stdin) input = await readStdin();
  else if (v.date) {
    // 時刻の書き忘れと「不明」を区別する。
    if (v.time === undefined) throw new InputError('TIME_REQUIRED', '時刻が分からない場合は --time unknown を指定してください');
    input = { date: v.date, time: v.time, timeZone: v['time-zone'] };
  } else if (process.stdin.isTTY) input = await ask();
  else throw new InputError('INPUT_REQUIRED', '入力がありません。--help を確認してください');
  if (input === null || typeof input !== 'object') throw new InputError('INPUT', '入力は項目名と値の組で指定してください');
  if (v.tolerance !== undefined) input.toleranceMinutes = Number(v.tolerance);
  if (v['day-boundary']) input.dayBoundary = v['day-boundary'];
  if (v['luck-direction']) input.luckDirection = v['luck-direction'];
  const chart = computeChart(input);
  if (v['omit-input']) {
    chart.input = { precision: chart.input.precision, omitted: true };
    chart.nearTerm = [];
    for (const variant of chart.variants) for (const c of variant.candidates) { c.clockFrom = '（省略）'; c.clockTo = '（省略）'; }
  }
  process.stdout.write(v.format === 'json' ? JSON.stringify(chart, null, 2) + '\n' : renderText(chart));
} catch (error) {
  if (!(error instanceof InputError)) throw error;
  process.stderr.write(JSON.stringify({ error: error.code, message: error.message }) + '\n');
  process.exitCode = 2;
}
