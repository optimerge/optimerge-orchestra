// 四柱の計算。通信・保存・現在時刻の参照をしない。同じ入力には同じ出力を返す。
import { readFileSync } from 'node:fs';
import { assertTimeZone, clockToInstants, daylightSavingAt, offsetAt } from './timezone.mjs';
import {
  ELEMENTS, JIE, elementOfStem, ganzhi, hiddenStems, isYangStem, mod, tenGod, twelveStage, voidBranches,
} from './tables.mjs';

export const ENGINE_VERSION = '0.3.0';
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NEAR_TERM_MINUTES = 15;
const MAX_TOLERANCE_MINUTES = 720;

export const DAY_BOUNDARIES = {
  midnight: '0時で日柱を替える（23時台は当日の日柱、時柱は翌日の子刻）',
  zi23: '23時で日柱を替える（23時台は翌日の日柱）',
};
export const SCOPE = {
  layer: 'A1',
  kind: '伝統の規則による計算結果',
  notEstablished: '性格・能力・健康・将来との関係は、この計算では示されない',
  notFor: ['医療上の判断', '将来の確定予測', '他人の評価や選別'],
};

const jie = JSON.parse(readFileSync(new URL('../../assets/jie.json', import.meta.url), 'utf8'));
const jieMs = jie.utcSeconds.map((s) => s * 1000);
// 2000年の小寒から始まる月を丁丑（13）とする。
const ANCHOR = (2000 - jie.firstYear) * 12;

export class InputError extends Error {
  constructor(code, message) { super(message); this.name = 'InputError'; this.code = code; }
}

function parseDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date ?? '');
  if (!m) throw new InputError('DATE_FORMAT', '日付は YYYY-MM-DD で指定してください');
  const [y, mo, d] = m.slice(1).map(Number);
  const ms = Date.UTC(y, mo - 1, d);
  const back = new Date(ms);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    throw new InputError('DATE_INVALID', '存在しない日付です');
  }
  if (y < 1900 || y > 2100) throw new InputError('DATE_RANGE', '対応範囲は1900年から2100年です');
  return ms;
}
function parseTime(time) {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) {
    throw new InputError('TIME_INVALID', '時刻は 00:00 から 23:59 の HH:MM で指定してください');
  }
  return Number(m[1]) * HOUR + Number(m[2]) * MINUTE;
}

/** 入力を「時計の時刻の範囲」にする。時刻不明に仮の時刻を入れない。 */
function normalize(input) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) throw new InputError('INPUT', '入力は項目名と値の組で指定してください');
  const dateMs = parseDate(input.date);
  const { timeZone } = input;
  if (!assertTimeZone(timeZone)) throw new InputError('TIME_ZONE', '出生地の時差を Asia/Tokyo のような地域名で指定してください');
  const dayBoundary = input.dayBoundary ?? 'both';
  if (dayBoundary !== 'both' && !(dayBoundary in DAY_BOUNDARIES)) {
    throw new InputError('DAY_BOUNDARY', 'dayBoundary は both / midnight / zi23 のいずれかです');
  }
  const luckDirection = input.luckDirection ?? null;
  if (![null, 'forward', 'backward', 'male', 'female'].includes(luckDirection)) {
    throw new InputError('LUCK_DIRECTION', 'luckDirection は forward / backward / male / female のいずれかです');
  }
  const unknown = input.time === undefined || input.time === null || input.time === '' || input.time === 'unknown';
  const tolerance = input.toleranceMinutes ?? 0;
  if (!Number.isInteger(tolerance) || tolerance < 0 || tolerance > MAX_TOLERANCE_MINUTES) {
    throw new InputError('TOLERANCE', `時刻の幅は0から${MAX_TOLERANCE_MINUTES}分の整数です`);
  }
  if (unknown && tolerance > 0) throw new InputError('TOLERANCE', '時刻不明のときは幅を指定できません');
  const base = { dateMs, timeZone, dayBoundary, luckDirection, tolerance };
  if (unknown) return { ...base, precision: 'unknown', from: dateMs, to: dateMs + DAY - MINUTE };
  const at = dateMs + parseTime(input.time);
  return { ...base, precision: tolerance ? 'approximate' : 'exact', from: at - tolerance * MINUTE, to: at + tolerance * MINUTE };
}

/** その瞬間以前の最後の「節」の番号。 */
function termIndex(utcMs) {
  let lo = 0;
  let hi = jieMs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (jieMs[mid] <= utcMs) lo = mid; else hi = mid - 1;
  }
  return lo;
}
function yearMonthPillars(index) {
  const year = jie.firstYear + Math.floor(index / 12);
  return { year: ganzhi((index % 12 >= 1 ? year : year - 1) - 4), month: ganzhi(13 + index - ANCHOR) };
}
/** 標準時の時計から日柱と時柱を求める。1970-01-01 は辛巳（17）。 */
export function dayHourPillars(standardClockMs, boundary) {
  const dayNumber = Math.floor(standardClockMs / DAY);
  const hour = Math.floor(mod(standardClockMs, DAY) / HOUR);
  const late = hour === 23 ? 1 : 0;
  const hourBranch = Math.floor((hour + 1) / 2) % 12;
  const hourDay = mod(dayNumber + late + 17, 60);
  return {
    day: ganzhi(dayNumber + 17 + (boundary === 'zi23' ? late : 0)),
    hour: ganzhi(hourDay * 12 + hourBranch),
  };
}

const pad = (n) => String(n).padStart(2, '0');
const clockText = (ms) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
};
const offsetText = (ms) => {
  const s = Math.abs(ms) / 1000;
  const rest = s % 60 ? `:${pad(s % 60)}` : '';
  return `${ms < 0 ? '-' : '+'}${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}${rest}`;
};

function pillarDetail(pillar, dayStem, isDay) {
  return {
    name: pillar.name,
    stem: pillar.stem,
    branch: pillar.branch,
    stemElement: elementOfStem(pillar.stem),
    tenGod: isDay ? '日主' : tenGod(dayStem, pillar.stem),
    hiddenStems: hiddenStems(pillar.branch).map((stem) => ({ stem, element: elementOfStem(stem), tenGod: tenGod(dayStem, stem) })),
    twelveStage: twelveStage(dayStem, pillar.branch),
  };
}
function countElements(pillars) {
  const zero = () => Object.fromEntries(ELEMENTS.map((e) => [e, 0]));
  const stems = zero();
  const hidden = zero();
  for (const p of pillars) {
    stems[elementOfStem(p.stem)]++;
    for (const s of hiddenStems(p.branch)) hidden[elementOfStem(s)]++;
  }
  return { stems, hiddenStems: hidden, pillarsCounted: pillars.length, note: '個数であり、強さや良し悪しの点数ではない' };
}

/** 起運。3日を1年、1日を4か月、1時間を5日とする分単位の換算。 */
function luckStart(utcMs, index, forward) {
  const minutes = Math.round((forward ? jieMs[index + 1] - utcMs : utcMs - jieMs[index]) / MINUTE);
  return minutes;
}
const luckText = (minutes) => {
  const years = Math.floor(minutes / 4320);
  const months = Math.floor((minutes % 4320) / 360);
  const days = Math.floor((minutes % 360) / 12);
  return { years, months, days };
};
function buildLuck(group, direction) {
  if (!direction) return null;
  const forward = direction === 'forward' || (direction !== 'backward' && isYangStem(group.year.stem) === (direction === 'male'));
  const starts = group.samples.map((s) => luckStart(s.utc, s.index, forward));
  return {
    direction: forward ? '順行' : '逆行',
    directionBasis: direction === 'male' || direction === 'female' ? '伝統の規則（年干の陰陽と性別）' : '利用者の指定',
    start: { earliest: luckText(Math.min(...starts)), latest: luckText(Math.max(...starts)) },
    pillars: Array.from({ length: 8 }, (_, i) => ganzhi(group.month.index + (forward ? i + 1 : -i - 1)).name),
    rule: '節までの3日を1年と数える分単位の換算。端数の扱いは流派により異なる',
  };
}

function buildCandidates(samples, boundary, options) {
  const groups = new Map();
  for (const s of samples) {
    const { day, hour } = dayHourPillars(s.standard, boundary);
    const known = options.precision !== 'unknown';
    const key = [s.year.name, s.month.name, day.name, known ? hour.name : '-'].join(' ');
    if (!groups.has(key)) groups.set(key, { year: s.year, month: s.month, day, hour: known ? hour : null, samples: [] });
    groups.get(key).samples.push(s);
  }
  return [...groups.values()].map((g) => {
    const present = [g.year, g.month, g.day, ...(g.hour ? [g.hour] : [])];
    return {
      clockFrom: clockText(g.samples[0].clock),
      clockTo: clockText(g.samples.at(-1).clock),
      pillars: {
        year: pillarDetail(g.year, g.day.stem),
        month: pillarDetail(g.month, g.day.stem),
        day: pillarDetail(g.day, g.day.stem, true),
        hour: g.hour ? pillarDetail(g.hour, g.day.stem) : null,
      },
      dayMaster: { stem: g.day.stem, element: elementOfStem(g.day.stem), polarity: isYangStem(g.day.stem) ? '陽' : '陰' },
      voidBranches: voidBranches(g.day.index),
      elementCounts: countElements(present),
      luck: buildLuck(g, options.luckDirection),
    };
  });
}

/**
 * @param {{date:string,time?:string|null,timeZone:string,toleranceMinutes?:number,
 *   dayBoundary?:'both'|'midnight'|'zi23',luckDirection?:'forward'|'backward'|'male'|'female'|null}} input
 */
export function computeChart(input) {
  const n = normalize(input);
  const notices = [];
  const samples = [];
  let skipped = 0;
  let repeated = false;
  let dst = 0;
  const dstByOffset = new Map();
  for (let clock = n.from; clock <= n.to; clock += MINUTE) {
    const instants = clockToInstants(clock, n.timeZone);
    if (instants.length === 0) skipped++;
    if (instants.length > 1) repeated = true;
    for (const utc of instants) {
      const offset = offsetAt(utc, n.timeZone);
      if (!dstByOffset.has(offset)) dstByOffset.set(offset, daylightSavingAt(utc, n.timeZone));
      const saving = dstByOffset.get(offset);
      dst = Math.max(dst, saving);
      const index = termIndex(utc);
      samples.push({ clock, utc, offset, index, standard: utc + offset - saving, ...yearMonthPillars(index) });
    }
  }
  if (samples.length === 0) throw new InputError('TIME_SKIPPED', '夏時刻への切り替えで存在しなかった時刻です。記録を確認してください');

  if (n.precision === 'unknown') {
    notices.push({ code: 'TIME_UNKNOWN', message: '出生時刻は不明。時柱は計算せず、仮の時刻も入れていない' });
  }
  if (repeated) notices.push({ code: 'TIME_REPEATED', message: '夏時刻の終了で二度あった時刻を含む。両方の場合を計算した' });
  if (skipped) notices.push({ code: 'TIME_SKIPPED_PART', message: `範囲のうち${skipped}分は、夏時刻への切り替えで存在しなかった` });
  if (dst) notices.push({ code: 'DAYLIGHT_SAVING', message: `夏時刻の${dst / MINUTE}分を戻した標準時で日柱と時柱を計算した` });

  // 節入りの近く。時計の誤差で年柱・月柱が変わりうるため、反対側も示す。
  const nearTerm = [];
  const first = Math.min(...samples.map((s) => s.utc));
  const last = Math.max(...samples.map((s) => s.utc));
  const margin = NEAR_TERM_MINUTES * MINUTE;
  for (let i = termIndex(first - margin) + 1; i < jieMs.length && jieMs[i] <= last + margin; i++) {
    const inside = jieMs[i] > first && jieMs[i] <= last;
    const before = yearMonthPillars(i - 1);
    const after = yearMonthPillars(i);
    nearTerm.push({
      term: JIE[i % 12],
      clock: clockText(Math.round((jieMs[i] + offsetAt(jieMs[i], n.timeZone)) / MINUTE) * MINUTE),
      withinInput: inside,
      before: { year: before.year.name, month: before.month.name },
      after: { year: after.year.name, month: after.month.name },
    });
    notices.push({ code: 'NEAR_TERM', message: `${JIE[i % 12]}の前後。年柱か月柱が分単位の違いで変わる` });
  }

  const build = (b) => buildCandidates(samples, b, n);
  const all = { midnight: build('midnight'), zi23: build('zi23') };
  const signature = (list) => list.map((c) => Object.values(c.pillars).map((p) => p?.name ?? '-').join(' ')).sort().join('|');
  const differs = signature(all.midnight) !== signature(all.zi23);
  if (differs) {
    notices.push({ code: 'DAY_BOUNDARY', message: '23時台を含むため、日柱が流派によって変わる。どちらが正しいかは計算では決まらない' });
  }
  const shown = n.dayBoundary === 'both' ? Object.keys(DAY_BOUNDARIES) : [n.dayBoundary];
  return {
    engineVersion: ENGINE_VERSION,
    scope: SCOPE,
    input: {
      date: input.date,
      time: n.precision === 'unknown' ? null : input.time,
      precision: n.precision,
      toleranceMinutes: n.tolerance,
      timeZone: n.timeZone,
    },
    clock: {
      utcOffsets: [...new Set(samples.map((s) => offsetText(s.offset)))],
      daylightSavingMinutes: dst / MINUTE,
      trueSolarTime: '未使用（未実装）',
    },
    dayBoundary: { selected: n.dayBoundary, differs },
    variants: shown.map((b) => ({ dayBoundary: b, label: DAY_BOUNDARIES[b], candidates: all[b] })),
    nearTerm,
    notices,
  };
}
