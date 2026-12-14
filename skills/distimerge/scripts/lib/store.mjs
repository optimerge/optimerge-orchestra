// 本人の記録の保存。通信はしない。書き込むのは、利用者が指定したフォルダの中だけ。
import {
  closeSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, writeSync,
} from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_FILE = 'distimerge-data.json';
const LOCK_FILE = `${DATA_FILE}.lock`;
const TEMP_PREFIX = `${DATA_FILE}.tmp-`;
export const KINDS = { self: '自己記述', experience: '出来事', action: '行動' };
export const consentText = JSON.parse(readFileSync(new URL('../../assets/consent.json', import.meta.url), 'utf8'));
const SKILL_ROOT = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));

export class StoreError extends Error {
  constructor(code, message, details) { super(message); this.name = 'StoreError'; this.code = code; this.details = details; }
}

/** まだ存在しない部分を含むパスを、リンクを解決した形にする。 */
function realTarget(path) {
  let head = resolve(path);
  const tail = [];
  while (!existsSync(head) && dirname(head) !== head) { tail.unshift(basename(head)); head = dirname(head); }
  return join(realpathSync(head), ...tail);
}
const SYNCED = /\/(Library\/Mobile Documents|Library\/CloudStorage|Dropbox[^/]*|OneDrive[^/]*|Google ?Drive[^/]*|iCloud Drive[^/]*)(\/|$)/i;

export function inspectLocation(dir) {
  if (typeof dir !== 'string' || !isAbsolute(dir)) throw new StoreError('DIR_REQUIRED', '保存先のフォルダを絶対パスで指定してください');
  const path = realTarget(dir);
  if (path === SKILL_ROOT || path.startsWith(SKILL_ROOT + sep)) {
    throw new StoreError('LOCATION_IN_SKILL', 'スキルのフォルダの中には保存できません。配布物に記録が混ざるおそれがあります');
  }
  const warnings = [];
  for (let at = path; ; at = dirname(at)) {
    if (existsSync(join(at, '.git'))) { warnings.push({ code: 'GIT', message: 'Git で管理されたフォルダの中。記録をコミットや公開に含めるおそれがある' }); break; }
    if (dirname(at) === at) break;
  }
  if (SYNCED.test(path)) warnings.push({ code: 'SYNC', message: '同期サービスのフォルダらしい。記録が外部のサーバーに複製されるおそれがある' });
  return { path, warnings };
}
function requireSafeLocation(dir, acknowledged) {
  const location = inspectLocation(dir);
  if (location.warnings.length && acknowledged !== true) {
    throw new StoreError('LOCATION_WARNING', '保存先に注意点があります。別の場所を選ぶか、承知したうえで acknowledgeLocation を true にしてください', location.warnings);
  }
  return location;
}

function exists(path) {
  try { return lstatSync(path); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
function read(path) {
  const file = join(path, DATA_FILE);
  const stat = exists(file);
  if (!stat) return null;
  if (!stat.isFile()) throw new StoreError('DATA_NOT_FILE', `${DATA_FILE} が通常のファイルではありません`);
  let data;
  try { data = JSON.parse(readFileSync(file, 'utf8')); } catch { data = null; }
  if (data && data.statements === undefined) data.statements = [];
  if (data?.schemaVersion !== 1 || ![data.consents, data.entries, data.statements].every(Array.isArray)) {
    throw new StoreError('DATA_CORRUPT', `${DATA_FILE} を読めません。上書きはしていません`);
  }
  return data;
}
function createFile(file, text) {
  const fd = openSync(file, 'wx', 0o600);
  try { writeSync(fd, text); fsyncSync(fd); } finally { closeSync(fd); }
}
function write(path, data) {
  const temp = join(path, TEMP_PREFIX + randomUUID());
  try {
    createFile(temp, JSON.stringify(data, null, 2) + '\n');
    renameSync(temp, join(path, DATA_FILE));
  } finally { if (exists(temp)) unlinkSync(temp); }
}
function withLock(path, action) {
  const lock = join(path, LOCK_FILE);
  try { createFile(lock, ''); } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    throw new StoreError('LOCKED', `別の処理が実行中です。実行中のものがなければ ${LOCK_FILE} を削除してください`);
  }
  try { return action(); } finally { unlinkSync(lock); }
}

export function consentState(data, purpose = 'records') {
  const last = data?.consents.filter((c) => c.purpose === purpose).at(-1);
  if (!last) return 'none';
  if (last.action === 'revoked') return 'revoked';
  return last.textVersion === consentText[purpose].version ? 'granted' : 'outdated';
}
export function requireConsent(data, purpose = 'records') {
  if (consentState(data, purpose) !== 'granted') {
    throw new StoreError('CONSENT_REQUIRED', purpose === 'records' ? '記録の保存への同意がありません' : '集計と自己像への同意がありません');
  }
}
export const now = () => new Date().toISOString();
const event = (purpose, action) => ({ purpose, action, textVersion: consentText[purpose].version, at: now() });
function checkPurpose(purpose) {
  if (!Object.hasOwn(consentText, purpose)) throw new StoreError('PURPOSE', `purpose は ${Object.keys(consentText).join(' / ')} のいずれかです`);
}

export function load(dir) { return read(inspectLocation(dir).path); }
/** 排他して読み、変更して書き戻す。 */
export function update(dir, mutate) {
  const { path } = inspectLocation(dir);
  if (!read(path)) throw new StoreError('NO_DATA', 'この保存先に記録はありません');
  return withLock(path, () => {
    const data = read(path);
    const result = mutate(data);
    write(path, data);
    return result;
  });
}

export function grant(dir, { purpose = 'records', agreedVersion, adult, acknowledgeLocation } = {}) {
  checkPurpose(purpose);
  if (agreedVersion !== consentText[purpose].version) throw new StoreError('CONSENT_REQUIRED', '同意文を確認し、その版の番号を agreedVersion に指定してください');
  if (purpose !== 'records') {
    requireConsent(load(dir));
    update(dir, (data) => { requireConsent(data); data.consents.push(event(purpose, 'granted')); });
    return { consent: 'granted', purpose };
  }
  if (adult !== true) throw new StoreError('ADULT_REQUIRED', 'この版は成人本人の記録だけを対象にします');
  const { path, warnings } = requireSafeLocation(dir, acknowledgeLocation);
  mkdirSync(path, { recursive: true, mode: 0o700 });
  withLock(path, () => {
    const data = read(path) ?? { schemaVersion: 1, consents: [], entries: [], statements: [] };
    data.consents.push(event(purpose, 'granted'));
    write(path, data);
  });
  return { consent: 'granted', purpose, location: path, warnings };
}

export function revoke(dir, { purpose = 'records', data: choice, confirm } = {}) {
  checkPurpose(purpose);
  if (!['keep', 'delete'].includes(choice)) throw new StoreError('CHOICE_REQUIRED', '撤回後のデータを keep（残す）か delete（消す）で指定してください');
  if (purpose === 'records' && choice === 'delete') return { consent: 'revoked', purpose, ...deleteAll(dir, { confirm }) };
  return update(dir, (data) => {
    data.consents.push(event(purpose, 'revoked'));
    if (choice === 'delete') data.statements = [];
    return { consent: 'revoked', purpose, note: choice === 'keep' ? '保存済みの内容は残っている。閲覧、書き出し、削除はできる' : '自己像の文をすべて消した' };
  });
}

// 単語による簡易な検出。見落としも誤検出もある。
const SENSITIVE = {
  health: /病院|病気|通院|入院|手術|診断|服薬|処方|投薬|持病|既往|症状|治療|うつ病|鬱|不安障害|適応障害|発達障害|障害者|ADHD|ASD|癌|がん(治療|検診)|糖尿|高血圧|妊娠|流産|不妊|精神科|心療内科|カウンセリング|体調/i,
  genetic: /遺伝子|遺伝情報|ゲノム|DNA|SNP/i,
  contact: /[\w.+-]+@[\w-]+\.[\w.-]+|(?<!\d)0\d{1,4}-\d{1,4}-\d{3,4}(?!\d)|(?<!\d)0[789]0\d{8}(?!\d)/,
};
const SENSITIVE_LABEL = { health: '健康に関する内容', genetic: '遺伝に関する内容', contact: '連絡先' };
export const detectSensitive = (text) => Object.keys(SENSITIVE).filter((k) => SENSITIVE[k].test(text));

function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const ms = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(date);
}
function validate({ kind, text, date = null, tags = [] }, acknowledge = []) {
  if (!Object.hasOwn(KINDS, kind)) throw new StoreError('KIND', `kind は ${Object.keys(KINDS).join(' / ')} のいずれかです`);
  if (typeof text !== 'string' || !text.trim() || text.length > 4000) throw new StoreError('TEXT', '本文は1〜4000文字で指定してください');
  if (date !== null && (typeof date !== 'string' || !validDate(date))) throw new StoreError('DATE', '日付は実在する YYYY-MM-DD で指定してください');
  if (!Array.isArray(tags) || tags.length > 10 || tags.some((t) => typeof t !== 'string' || !t.trim() || t.length > 30)) {
    throw new StoreError('TAGS', 'タグは30文字以内で10個までです');
  }
  const flags = detectSensitive([text, ...tags].join('\n'));
  const unacknowledged = flags.filter((f) => !Array.isArray(acknowledge) || !acknowledge.includes(f));
  if (unacknowledged.length) {
    throw new StoreError(
      'SENSITIVE_WARNING',
      `${unacknowledged.map((f) => SENSITIVE_LABEL[f]).join('、')}が含まれるようです。外すことを勧めます。そのまま保存する場合は acknowledge に指定してください`,
      unacknowledged,
    );
  }
  return { kind, text: text.trim(), date, tags: tags.map((t) => t.trim()), flags };
}

export function add(dir, input = {}) {
  const { path } = inspectLocation(dir);
  requireConsent(read(path));
  const fields = validate(input, input.acknowledge);
  return withLock(path, () => {
    const data = read(path);
    requireConsent(data);
    let id;
    do { id = randomUUID().slice(0, 8); } while (data.entries.some((e) => e.id === id));
    const at = new Date().toISOString();
    const entry = { id, createdAt: at, updatedAt: at, ...fields };
    data.entries.push(entry);
    write(path, data);
    return { added: id, flags: entry.flags };
  });
}

/** 訂正する。前の本文は残さない。 */
export function edit(dir, input = {}) {
  const { path } = inspectLocation(dir);
  requireConsent(read(path));
  return withLock(path, () => {
    const data = read(path);
    requireConsent(data);
    const index = data.entries.findIndex((e) => e.id === input.id);
    if (index < 0) throw new StoreError('NOT_FOUND', '指定した記録がありません');
    const old = data.entries[index];
    const pick = (key) => (input[key] === undefined ? old[key] : input[key]);
    const fields = validate({ kind: pick('kind'), text: pick('text'), date: pick('date'), tags: pick('tags') }, input.acknowledge);
    data.entries[index] = { id: old.id, createdAt: old.createdAt, updatedAt: now(), ...fields };
    const derived = data.statements.filter((s) => s.sources.includes(old.id));
    // 健康や遺伝の内容になった記録からは、文を残さない。
    const excluded = fields.flags.some((f) => f !== 'contact');
    if (excluded) data.statements = data.statements.filter((s) => !derived.includes(s));
    else {
      for (const s of derived) {
        if (!['confirmed', 'edited', 'unsure'].includes(s.status)) continue;
        s.history.push({ at: now(), from: s.status, to: 'proposed', reason: '根拠の記録を訂正' });
        s.status = 'proposed';
      }
    }
    write(path, data);
    return { edited: old.id, flags: fields.flags, [excluded ? 'statementsRemoved' : 'statementsToReview']: derived.map((s) => s.id) };
  });
}

export function remove(dir, ids) {
  const { path } = inspectLocation(dir);
  if (!Array.isArray(ids) || !ids.length) throw new StoreError('ID_REQUIRED', '削除する記録の id を指定してください');
  if (!read(path)) throw new StoreError('NO_DATA', 'この保存先に記録はありません');
  return withLock(path, () => {
    const data = read(path);
    if (ids.some((id) => !data.entries.some((e) => e.id === id))) throw new StoreError('NOT_FOUND', '指定した記録がありません。何も削除していません');
    data.entries = data.entries.filter((e) => !ids.includes(e.id));
    const before = data.statements.length;
    data.statements = data.statements.filter((s) => !s.sources.some((id) => ids.includes(id)));
    write(path, data);
    return { removed: ids.length, remaining: data.entries.length, statementsRemoved: before - data.statements.length };
  });
}

const DELETION_LIMIT = '書き出したファイル、バックアップ、AI事業者側の会話は消えていない';
/** 全部消す。壊れたデータも消せるよう、中身は読まない。このツールが作るファイルだけを対象にする。 */
export function deleteAll(dir, { confirm } = {}) {
  if (confirm !== 'DELETE-ALL') throw new StoreError('CONFIRM_REQUIRED', '全部消すには confirm に DELETE-ALL を指定してください');
  const { path } = inspectLocation(dir);
  if (!existsSync(path)) return { deleted: [], location: path, note: DELETION_LIMIT };
  const deleted = withLock(path, () => {
    const targets = readdirSync(path).filter((n) => n === DATA_FILE || n.startsWith(TEMP_PREFIX));
    for (const name of targets) unlinkSync(join(path, name));
    return targets;
  });
  return { deleted, location: path, note: DELETION_LIMIT };
}

export function status(dir) {
  const location = inspectLocation(dir);
  const data = read(location.path);
  const entries = data?.entries ?? [];
  return {
    location: location.path,
    warnings: location.warnings,
    consent: consentState(data),
    analysisConsent: consentState(data, 'analysis'),
    statements: (data?.statements ?? []).length,
    total: entries.length,
    byKind: Object.fromEntries(Object.keys(KINDS).map((k) => [k, entries.filter((e) => e.kind === k).length])),
    flagged: entries.filter((e) => e.flags.length).length,
  };
}

export function list(dir, { ids, kind, from, to, limit } = {}) {
  const data = read(inspectLocation(dir).path);
  let entries = data?.entries ?? [];
  if (ids) entries = entries.filter((e) => ids.includes(e.id));
  if (kind) entries = entries.filter((e) => e.kind === kind);
  if (from) entries = entries.filter((e) => e.date && e.date >= from);
  if (to) entries = entries.filter((e) => e.date && e.date <= to);
  if (Number.isInteger(limit) && limit > 0) entries = entries.slice(-limit);
  return { entries };
}

function markdown(data) {
  const lines = ['# Distimerge の書き出し', '', '## 同意の履歴', ...data.consents.map((c) => `- ${c.at} ${c.purpose} ${c.action}（同意文 版${c.textVersion}）`), '', `## 記録（${data.entries.length}件）`];
  for (const e of data.entries) {
    lines.push('', `### ${e.date ?? '日付なし'}　${KINDS[e.kind]}（${e.id}）`);
    if (e.tags.length) lines.push(`タグ：${e.tags.join('、')}`);
    lines.push('', ...e.text.split('\n').map((l) => `> ${l}`));
  }
  lines.push('', `## 自己像の文（${data.statements.length}件）`, '');
  for (const s of data.statements) lines.push(`- [${s.status}] ${s.text}（根拠 ${s.sources.join('、')}）`);
  return lines.join('\n') + '\n';
}
export function exportData(dir, { outDir, acknowledgeLocation } = {}) {
  const data = read(inspectLocation(dir).path);
  if (!data) throw new StoreError('NO_DATA', 'この保存先に記録はありません');
  const out = requireSafeLocation(outDir, acknowledgeLocation);
  mkdirSync(out.path, { recursive: true, mode: 0o700 });
  const stamp = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}-${randomUUID().slice(0, 4)}`;
  const files = [join(out.path, `distimerge-export-${stamp}.json`), join(out.path, `distimerge-export-${stamp}.md`)];
  createFile(files[0], JSON.stringify(data, null, 2) + '\n');
  createFile(files[1], markdown(data));
  return { files, warnings: out.warnings, note: '書き出したファイルは delete-all で消えない。不要になったら自分で削除する' };
}
