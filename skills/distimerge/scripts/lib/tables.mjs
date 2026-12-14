// 伝統の規則表。値は流派の取り決めであり、観測された事実ではない。
export const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
export const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
export const ELEMENTS = ['木', '火', '土', '金', '水'];
export const JIE = ['小寒', '立春', '啓蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];

// 蔵干は本気・中気・余気の順。流派により異なる表がある。
const HIDDEN = {
  子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊',
  午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲',
};
const TEN_GODS = [['比肩', '劫財'], ['食神', '傷官'], ['偏財', '正財'], ['偏官', '正官'], ['偏印', '正印']];
const STAGES = ['長生', '沐浴', '冠帯', '建禄', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養'];
// 陽干は順行、陰干は逆行。火と土を同じ起点にする取り方。
const STAGE_START = { 甲: '亥', 丙: '寅', 戊: '寅', 庚: '巳', 壬: '申', 乙: '午', 丁: '酉', 己: '酉', 辛: '子', 癸: '卯' };

export const mod = (n, m) => ((n % m) + m) % m;
export const ganzhi = (index) => {
  const i = mod(index, 60);
  return { index: i, stem: STEMS[i % 10], branch: BRANCHES[i % 12], name: STEMS[i % 10] + BRANCHES[i % 12] };
};
export const elementOfStem = (stem) => ELEMENTS[Math.floor(STEMS.indexOf(stem) / 2)];
export const isYangStem = (stem) => STEMS.indexOf(stem) % 2 === 0;
export const hiddenStems = (branch) => [...HIDDEN[branch]];

export function tenGod(dayStem, stem) {
  const a = STEMS.indexOf(dayStem);
  const b = STEMS.indexOf(stem);
  return TEN_GODS[mod(Math.floor(b / 2) - Math.floor(a / 2), 5)][a % 2 === b % 2 ? 0 : 1];
}
export function twelveStage(dayStem, branch) {
  const steps = BRANCHES.indexOf(branch) - BRANCHES.indexOf(STAGE_START[dayStem]);
  return STAGES[mod(isYangStem(dayStem) ? steps : -steps, 12)];
}
export function voidBranches(index) {
  const i = mod(index, 60);
  const start = mod((i % 12) - (i % 10), 12);
  return [BRANCHES[mod(start + 10, 12)], BRANCHES[mod(start + 11, 12)]];
}
