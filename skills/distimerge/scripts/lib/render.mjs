// 計算結果・伝統的解釈・言えないことを、必ず別の見出しに分けて表示する。
import { readFileSync } from 'node:fs';

export const interpretation = JSON.parse(readFileSync(new URL('../../assets/interpretation.json', import.meta.url), 'utf8'));
const LABELS = { year: '年柱', month: '月柱', day: '日柱', hour: '時柱' };
const duration = (d) => `${d.years}年${d.months}か月${d.days}日`;
const time = (s) => s.replace('T', ' ');

function candidateLines(c, precision) {
  const lines = [];
  if (precision !== 'exact') lines.push(`- 対象の時刻：${time(c.clockFrom)} 〜 ${time(c.clockTo)}`);
  for (const [key, label] of Object.entries(LABELS)) {
    const p = c.pillars[key];
    lines.push(p ? `- ${label}：${p.name}（${p.tenGod}／蔵干 ${p.hiddenStems.map((h) => h.stem).join('・')}／${p.twelveStage}）` : `- ${label}：不明`);
  }
  const count = (o) => Object.entries(o).map(([k, v]) => `${k}${v}`).join(' ');
  lines.push(`- 空亡：${c.voidBranches.join('・')}`);
  lines.push(`- 五行の個数（${c.elementCounts.pillarsCounted}柱分）：天干 ${count(c.elementCounts.stems)}／蔵干 ${count(c.elementCounts.hiddenStems)}`);
  if (c.luck) {
    const { earliest, latest } = c.luck.start;
    const range = duration(earliest) === duration(latest) ? duration(earliest) : `${duration(earliest)} 〜 ${duration(latest)}`;
    lines.push(`- 大運：${c.luck.direction}、起運は出生から${range}、${c.luck.pillars.join(' → ')}`);
  }
  return lines;
}

export function renderText(chart) {
  const out = ['## 1. 計算結果（伝統の規則による）'];
  if (chart.notices.length) out.push('', '確認すること：', ...chart.notices.map((n) => `- ${n.message}`));
  const variants = chart.dayBoundary.differs ? chart.variants : chart.variants.slice(0, 1);
  for (const v of variants) {
    out.push('', chart.dayBoundary.differs ? `### 流派：${v.label}` : '### 四柱（日柱の替わり目の流派による違いなし）');
    v.candidates.forEach((c, i) => {
      if (v.candidates.length > 1) out.push('', `候補 ${i + 1}／${v.candidates.length}`);
      out.push(...candidateLines(c, chart.input.precision));
    });
  }
  if (chart.dayBoundary.differs && chart.variants.length === 1) out.push('', '選んでいない流派では日柱が変わる。両方を見るには both を選ぶ。');
  for (const t of chart.nearTerm) {
    out.push('', `節入り：${t.term} ${time(t.clock)}（出生地の時計）。前は 年${t.before.year}・月${t.before.month}、後は 年${t.after.year}・月${t.after.month}`);
  }

  out.push('', '用語の注記：十二運の名称（病・死・墓・絶など）と空亡は規則上の呼び名で、体調、寿命、不運を表さない。');

  out.push('', '## 2. 伝統的解釈（見立てであり、事実の判定ではない）');
  const stems = [...new Set(variants.flatMap((v) => v.candidates.map((c) => c.dayMaster.stem)))];
  for (const stem of stems) {
    const t = interpretation.dayMaster[stem];
    out.push(`- 日主 ${stem}：「${t.image}」。${t.tradition}。`, `  - 自分に聞いてみる：${t.question}？`);
  }
  if (stems.length > 1) out.push('- 日主が決まらないため、一つに絞らない。');
  out.push(`- 出典の状態：${interpretation.sourceStatus}。`);

  out.push('', '## 3. この結果から言えないこと');
  out.push(`- ${chart.scope.notEstablished}。`, `- 使わない用途：${chart.scope.notFor.join('、')}。`);
  out.push('- 体調や病気の心配は、この結果ではなく医療の専門家に相談する。');
  return out.join('\n') + '\n';
}
