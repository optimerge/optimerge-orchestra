// 自己像（アバター）と記録の集計。自己像は、記録を根拠にした文のうち本人が確かめたもの。
import { randomUUID } from 'node:crypto';
import { interpretation } from './render.mjs';
import { KINDS, StoreError, detectSensitive, load, now, requireConsent, update } from './store.mjs';

export const STATUS = {
  proposed: '確認待ち', confirmed: '当てはまる', edited: '本人が書き直した', unsure: 'まだ分からない', rejected: '違う', retired: '今は当てはまらない',
};
const DECISIONS = { confirm: 'confirmed', edit: 'edited', unsure: 'unsure', reject: 'rejected', retire: 'retired' };
const IN_PORTRAIT = ['confirmed', 'edited'];
const TRADITION_WORDS = /日主|命式|四柱|大運|通変星|十二運|空亡|五行|蔵干|干支/;
const normalize = (t) => t.normalize('NFKC').replace(/[\s、。,.!?！？「」『』・]/g, '').toLowerCase();

function loadForAnalysis(dir) {
  const data = load(dir);
  requireConsent(data, 'records');
  requireConsent(data, 'analysis');
  return data;
}
function checkText(data, text, selfId) {
  if (typeof text !== 'string' || !text.trim() || text.length > 300) throw new StoreError('TEXT', '文は1〜300文字で指定してください');
  if (detectSensitive(text).length) throw new StoreError('EXCLUDED', '健康、遺伝、連絡先の内容は自己像に入れません');
  if (TRADITION_WORDS.test(text)) throw new StoreError('LAYER_MIXED', '伝統の見立ては自己像の文に混ぜません。本人の記録から言えることを書いてください');
  if (data.statements.some((s) => s.id !== selfId && s.status === 'rejected' && normalize(s.text) === normalize(text))) {
    throw new StoreError('PREVIOUSLY_REJECTED', '本人が「違う」とした文と同じです');
  }
  return text.trim();
}

/** 提案する。どの提案も、本人が確かめるまで自己像に入らない。 */
export function propose(dir, { text, sources, replaces = null } = {}) {
  loadForAnalysis(dir);
  return update(dir, (data) => {
    requireConsent(data, 'analysis');
    if (!Array.isArray(sources) || !sources.length) throw new StoreError('SOURCE_REQUIRED', '根拠にした記録の id を1つ以上指定してください');
    const entries = sources.map((id) => data.entries.find((e) => e.id === id));
    if (entries.some((e) => !e)) throw new StoreError('NOT_FOUND', '根拠の記録がありません');
    if (entries.some((e) => e.flags.some((f) => f !== 'contact'))) throw new StoreError('EXCLUDED', '健康や遺伝の印がある記録は、根拠に使いません');
    if (replaces !== null && !data.statements.some((s) => s.id === replaces)) throw new StoreError('NOT_FOUND', '置き換える文がありません');
    const clean = checkText(data, text);
    if (data.statements.some((s) => normalize(s.text) === normalize(clean))) throw new StoreError('DUPLICATE', '同じ文がすでにあります');
    let id;
    do { id = `s-${randomUUID().slice(0, 8)}`; } while (data.statements.some((s) => s.id === id));
    data.statements.push({ id, text: clean, layer: 'B', sources: [...new Set(sources)], status: 'proposed', replaces, history: [{ at: now(), to: 'proposed' }] });
    return { proposed: id };
  });
}

/** 本人の判断を記録する。 */
export function review(dir, { id, decision, text } = {}) {
  loadForAnalysis(dir);
  return update(dir, (data) => {
    requireConsent(data, 'analysis');
    const s = data.statements.find((x) => x.id === id);
    if (!s) throw new StoreError('NOT_FOUND', '指定した文がありません');
    if (!Object.hasOwn(DECISIONS, decision)) throw new StoreError('DECISION', `decision は ${Object.keys(DECISIONS).join(' / ')} のいずれかです`);
    if (decision === 'retire' && !IN_PORTRAIT.includes(s.status)) throw new StoreError('DECISION', 'retire は自己像に入っている文にだけ使えます');
    if (decision === 'edit') s.text = checkText(data, text, s.id);
    else if (text !== undefined) throw new StoreError('DECISION', '文を変えるときは decision を edit にしてください');
    s.history.push({ at: now(), from: s.status, to: DECISIONS[decision] });
    s.status = DECISIONS[decision];
    return { id: s.id, status: s.status };
  });
}

export function statements(dir, { status, ids } = {}) {
  let list = load(dir)?.statements ?? [];
  if (status) list = list.filter((s) => s.status === status);
  if (ids) list = list.filter((s) => ids.includes(s.id));
  return { statements: list };
}

/** 文を消す。「違う」とした文を消すと、同じ文がまた提案されうる。 */
export function forget(dir, { ids } = {}) {
  if (!Array.isArray(ids) || !ids.length) throw new StoreError('ID_REQUIRED', '削除する文の id を指定してください');
  return update(dir, (data) => {
    if (ids.some((id) => !data.statements.some((s) => s.id === id))) throw new StoreError('NOT_FOUND', '指定した文がありません。何も削除していません');
    data.statements = data.statements.filter((s) => !ids.includes(s.id));
    return { removed: ids.length, remaining: data.statements.length };
  });
}

const tally = (items) => Object.fromEntries([...items.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map())].sort(([a], [b]) => a.localeCompare(b, 'ja')));

/** 記録を数える。原因、傾向、性格は推定しない。結果は保存しない。 */
export function summary(dir) {
  const { entries, statements: list } = loadForAnalysis(dir);
  const dates = entries.map((e) => e.date).filter(Boolean).sort();
  return {
    layer: 'C',
    total: entries.length,
    byKind: tally(entries.map((e) => KINDS[e.kind])),
    period: dates.length ? { from: dates[0], to: dates.at(-1) } : null,
    byMonth: tally(dates.map((d) => d.slice(0, 7))),
    withoutDate: entries.length - dates.length,
    tags: tally(entries.flatMap((e) => e.tags)),
    withoutTags: entries.filter((e) => !e.tags.length).length,
    statements: tally(list.map((s) => STATUS[s.status])),
    note: '登録した記録の件数。書かなかったことは数えられず、原因や性格は分からない',
  };
}

/** 自己像を文章にする。伝統の見立ては日主を渡したときだけ別の節に出し、保存しない。 */
export function portrait(dir, { dayMaster } = {}) {
  if (dayMaster !== undefined && !Object.hasOwn(interpretation.dayMaster, dayMaster)) throw new StoreError('DAY_MASTER', 'dayMaster は十干の1字で指定してください');
  const data = loadForAnalysis(dir);
  const counts = summary(dir);
  const source = (s) => s.sources.map((id) => `${data.entries.find((e) => e.id === id)?.date ?? '日付なし'} ${id}`).join('、');
  const section = (title, wanted, empty) => {
    const found = data.statements.filter((s) => wanted.includes(s.status));
    return ['', `## ${title}`, ...(found.length ? found.map((s) => `- ${s.text}${s.status === 'edited' ? '（本人が書き直した）' : ''}［根拠：${source(s)}］`) : [`- ${empty}`])];
  };
  const out = [
    '# 自己像',
    ...section('本人が確かめたこと', IN_PORTRAIT, 'まだありません'),
    ...section('まだ分からないこと', ['unsure'], 'ありません'),
    ...section('今は当てはまらないこと', ['retired'], 'ありません'),
    '',
    `確認待ちの提案：${data.statements.filter((s) => s.status === 'proposed').length}件（確かめるまで上に入らない）`,
    '',
    '## 記録の件数（数えただけの値）',
    `- 記録 ${counts.total}件` + (counts.period ? `、期間 ${counts.period.from} 〜 ${counts.period.to}` : '') + `、日付なし ${counts.withoutDate}件`,
  ];
  if (dayMaster) {
    const t = interpretation.dayMaster[dayMaster];
    out.push('', '## 伝統の見立て（自己像には含めない）', `- 日主 ${dayMaster}：「${t.image}」。${t.tradition}。`, '- 上の自己像と違っていても、合わせる必要はありません。');
  }
  out.push('', '## 振り返りの問い', '- 前と変わったと感じることはありますか。', '- もう当てはまらない文はありますか。', '- まだ言葉になっていないことは何ですか。');
  return out.join('\n') + '\n';
}
