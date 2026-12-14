// 時計の時刻と世界時の変換。時差は実行環境の IANA 時差データ（Intl）を使う。
const MINUTE = 60_000;
const DAY = 86_400_000;
const formatters = new Map();
const offsetCache = new Map();

export function assertTimeZone(timeZone) {
  // 「+09:00」のような固定時差では夏時刻の履歴が分からないため、地域名だけを受け付ける。
  if (typeof timeZone !== 'string' || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$|^UTC$/.test(timeZone)) return false;
  try { formatter(timeZone); return true; } catch { return false; }
}
function formatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', calendar: 'gregory', numberingSystem: 'latn',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }));
  }
  return formatters.get(timeZone);
}
/** その瞬間の時差（ミリ秒、東が正）。時差の変わり目は15分単位と見なして保存する。 */
export function offsetAt(utcMs, timeZone) {
  const slot = Math.floor(utcMs / (15 * MINUTE));
  const key = `${timeZone}|${slot}`;
  if (!offsetCache.has(key)) {
    const at = slot * 15 * MINUTE;
    const p = Object.fromEntries(formatter(timeZone).formatToParts(at).map((x) => [x.type, Number(x.value)]));
    offsetCache.set(key, Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - at);
  }
  return offsetCache.get(key);
}
/** 時計の時刻に対応する瞬間。存在しない時刻は0件、二度ある時刻は2件を返す。 */
export function clockToInstants(clockMs, timeZone) {
  const offsets = new Set([offsetAt(clockMs - DAY, timeZone), offsetAt(clockMs + DAY, timeZone), offsetAt(clockMs, timeZone)]);
  return [...offsets].map((o) => clockMs - o).filter((utc) => offsetAt(utc, timeZone) === clockMs - utc).sort((a, b) => a - b);
}
/**
 * 夏時刻の上乗せ分（ミリ秒）。前後300日以内の変わり目の両側より時差が大きいときだけ夏時刻と判定する。
 * 戦時中の通年夏時刻など、長く続いた例外は判定できない。
 */
export function daylightSavingAt(utcMs, timeZone) {
  const now = offsetAt(utcMs, timeZone);
  const neighbour = (direction) => {
    for (let d = 1; d <= 300; d++) {
      const o = offsetAt(utcMs + direction * d * DAY, timeZone);
      if (o !== now) return o;
    }
    return now;
  };
  const before = neighbour(-1);
  if (before >= now) return 0;
  const after = neighbour(1);
  return after >= now ? 0 : now - Math.max(before, after);
}
