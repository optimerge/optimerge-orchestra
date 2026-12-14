#!/usr/bin/env node
// 本人の記録を扱う。本文などは標準入力の JSON で受け取り、コマンドの引数には書かない。
import { parseArgs } from 'node:util';
import { createInterface } from 'node:readline/promises';
import * as avatar from './lib/avatar.mjs';
import * as store from './lib/store.mjs';

const HELP = `使い方：node store.mjs <コマンド> --dir /保存先の絶対パス [--stdin]

  terms        同意文を表示（--dir 不要）
  grant        同意する              {purpose?: "records" | "analysis", agreedVersion, adult?}
  add          記録を追加する
  status       同意の状態と件数（本文は表示しない）
  list         記録を表示する    {ids?, kind?, from?, to?, limit?}
  edit         記録を訂正する    {id, text?, date?, tags?, kind?}
  remove       記録を削除する    {ids}
  delete-all   全部削除する      {confirm: "DELETE-ALL"}
  revoke       同意を撤回する    {data: "keep" | "delete", confirm?}
  export       書き出す          {outDir, acknowledgeLocation?}

集計と自己像（analysis の同意が必要）
  summary      記録の件数と期間を数える
  propose      自己像の文を提案する  {text, sources, replaces?}
  review       本人の判断を記録する  {id, decision: confirm|edit|unsure|reject|retire, text?}
  statements   文と状態を表示する    {status?, ids?}
  forget       文を削除する          {ids}
  portrait     自己像を表示する      {dayMaster?}

grant の目的を端末で指定するときは --purpose analysis。
grant、add、review は、端末で --stdin を付けずに実行すると質問形式になる。
`;

async function readStdin() {
  let text = '';
  for await (const chunk of process.stdin) text += chunk;
  let value;
  try { value = JSON.parse(text); } catch { throw new store.StoreError('JSON', '標準入力が JSON ではありません'); }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw new store.StoreError('JSON', '入力は項目名と値の組で指定してください');
  return value;
}
async function withPrompt(run) {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  try { return await run(async (q) => (await rl.question(q)).trim()); } finally { rl.close(); }
}
const yes = (a) => a === 'はい';

async function askGrant(dir, purpose = 'records') {
  const text = Object.hasOwn(store.consentText, purpose) ? store.consentText[purpose] : null;
  if (!text) throw new store.StoreError('PURPOSE', 'purpose は records / analysis のいずれかです');
  const { warnings } = store.inspectLocation(dir);
  process.stderr.write([text.title, ...text.items.map((i) => `・${i}`), ''].join('\n'));
  return withPrompt(async (ask) => {
    const adult = purpose === 'records' ? yes(await ask('あなたは成人で、自分の記録を残しますか（はい／いいえ）：')) : undefined;
    const agreed = yes(await ask('上の内容に同意しますか（はい／いいえ）：'));
    let acknowledgeLocation = false;
    if (agreed && purpose === 'records' && warnings.length) {
      for (const w of warnings) process.stderr.write(`注意：${w.message}\n`);
      acknowledgeLocation = yes(await ask('承知してこの場所に保存しますか（はい／いいえ）：'));
    }
    return { purpose, agreedVersion: agreed ? text.version : null, adult, acknowledgeLocation };
  });
}
/** 確認待ちの文を、根拠の記録を見せながら本人に一つずつ尋ねる。 */
async function askReview(dir) {
  // 答えてもらう前に、同意があるかを確かめる。
  const state = store.status(dir);
  if (state.consent !== 'granted' || state.analysisConsent !== 'granted') throw new store.StoreError('CONSENT_REQUIRED', '先に grant で集計と自己像に同意してください');
  const pending = avatar.statements(dir, { status: 'proposed' }).statements;
  const done = [];
  await withPrompt(async (ask) => {
    for (const s of pending) {
      const sources = store.list(dir, { ids: s.sources }).entries;
      process.stderr.write(`\n提案：${s.text}\n${sources.map((e) => `  根拠 ${e.date ?? '日付なし'}：${e.text}`).join('\n')}\n`);
      const answer = await ask('1=当てはまる 2=書き直す 3=まだ分からない 4=違う 空欄=後で：');
      const decision = { 1: 'confirm', 2: 'edit', 3: 'unsure', 4: 'reject' }[answer];
      if (!decision) continue;
      const text = decision === 'edit' ? await ask('あなたの言葉で：') : undefined;
      try { done.push(avatar.review(dir, { id: s.id, decision, text })); } catch (e) {
        if (!(e instanceof store.StoreError)) throw e;
        process.stderr.write(`保存しませんでした：${e.message}\n`);
      }
    }
  });
  return { reviewed: done, pending: pending.length - done.length };
}
async function askAdd() {
  return withPrompt(async (ask) => {
    const kind = await ask(`分類（${Object.entries(store.KINDS).map(([k, v]) => `${k}=${v}`).join(' ')}）：`);
    const date = (await ask('日付（YYYY-MM-DD、なければ空欄）：')) || null;
    const text = await ask('本文：');
    const flags = store.detectSensitive(text);
    let acknowledge = [];
    if (flags.length && yes(await ask('健康・遺伝・連絡先らしい内容があります。このまま保存しますか（はい／いいえ）：'))) acknowledge = flags;
    return { kind, date, text, acknowledge };
  });
}

const commands = {
  grant: (dir, input) => store.grant(dir, input),
  add: (dir, input) => store.add(dir, input),
  status: (dir) => store.status(dir),
  list: (dir, input) => store.list(dir, input),
  edit: (dir, input) => store.edit(dir, input),
  remove: (dir, input) => store.remove(dir, input.ids),
  'delete-all': (dir, input) => store.deleteAll(dir, input),
  revoke: (dir, input) => store.revoke(dir, input),
  export: (dir, input) => store.exportData(dir, input),
  summary: (dir) => avatar.summary(dir),
  propose: (dir, input) => avatar.propose(dir, input),
  review: (dir, input) => avatar.review(dir, input),
  statements: (dir, input) => avatar.statements(dir, input),
  forget: (dir, input) => avatar.forget(dir, input),
  portrait: (dir, input) => avatar.portrait(dir, input),
};

try {
  let parsed;
  try {
    parsed = parseArgs({ options: { dir: { type: 'string' }, purpose: { type: 'string' }, stdin: { type: 'boolean' }, help: { type: 'boolean' } }, allowPositionals: true });
  } catch (e) { throw new store.StoreError('ARGUMENT', e.message); }
  const { values, positionals } = parsed;
  const [command] = positionals;
  if (values.help || !command) process.stdout.write(HELP);
  else if (command === 'terms') process.stdout.write(JSON.stringify(store.consentText, null, 2) + '\n');
  else {
    if (!Object.hasOwn(commands, command) || positionals.length > 1) throw new store.StoreError('COMMAND', '使えないコマンドです。--help を確認してください');
    let input = {};
    if (values.stdin) input = await readStdin();
    else if (process.stdin.isTTY && command === 'grant') input = await askGrant(values.dir, values.purpose);
    else if (process.stdin.isTTY && command === 'add') {
      // 本文を入力してもらう前に、同意があるかを確かめる。
      if (store.status(values.dir).consent !== 'granted') throw new store.StoreError('CONSENT_REQUIRED', '先に grant で記録の保存に同意してください');
      input = await askAdd();
    }
    const interactive = !values.stdin && process.stdin.isTTY && command === 'review';
    const result = interactive ? await askReview(values.dir) : commands[command](values.dir, input);
    process.stdout.write(typeof result === 'string' ? result : JSON.stringify(result, null, 2) + '\n');
  }
} catch (error) {
  if (!(error instanceof store.StoreError)) throw error;
  process.stderr.write(JSON.stringify({ error: error.code, message: error.message, details: error.details }) + '\n');
  process.exitCode = 2;
}
