import type { HistoryEntry } from './types';

/**
 * BMI の純粋な計算（spec.md「計算の仕様」参照）。
 * 判定は日本肥満学会の基準（18.5 / 25 / 30 / 35 / 40）による。
 * 入力が不正（未入力・0以下・非有限）なら null。
 */

function isPositive(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export type BmiCategory =
  '低体重（やせ）' | '普通体重' | '肥満（1度）' | '肥満（2度）' | '肥満（3度）' | '肥満（4度）';

export interface BmiResult {
  /** BMI（小数第1位に四捨五入した表示値） */
  bmi: number;
  /** 日本肥満学会基準による判定（丸め前の BMI で判定する） */
  category: BmiCategory;
  /** 標準体重（BMI 22 となる体重、kg、小数第1位） */
  standardWeightKg: number;
  /** 体重と標準体重の差（kg、小数第1位。プラスは標準より重い） */
  differenceKg: number;
  /** 標準体重との差の割合（%、小数第1位。差÷標準体重（表示値）×100） */
  differencePercent: number;
  /** 普通体重（BMI 18.5以上25未満）となる体重範囲の下限（kg、小数第1位） */
  healthyMinKg: number;
  /** 普通体重となる体重範囲の上限（BMI 25 となる体重、kg、小数第1位。この値未満が普通体重） */
  healthyMaxKg: number;
  /** 普通体重の範囲に対する位置。判定と同じく丸め前の BMI で決める */
  healthyRangeStatus: 'below' | 'within' | 'above';
  /**
   * 普通体重の範囲までの体重差（kg、小数第1位、0以上）。
   * 範囲内は 0。下限未満は下限体重との差、上限以上は上限体重との差。
   * 境界体重は丸め前の値（BMI 18.5 / 25 となる体重）を使う。
   */
  healthyRangeGapKg: number;
}

/** BMI 値を日本肥満学会の基準で判定する。境界値は上の区分に入る。 */
export function classifyBmi(bmi: number): BmiCategory {
  if (bmi < 18.5) return '低体重（やせ）';
  if (bmi < 25) return '普通体重';
  if (bmi < 30) return '肥満（1度）';
  if (bmi < 35) return '肥満（2度）';
  if (bmi < 40) return '肥満（3度）';
  return '肥満（4度）';
}

export interface TargetWeightResult {
  /** 目標BMIとなる体重（kg、小数第1位） */
  targetWeightKg: number;
  /** 体重と目標体重（表示値）の差（kg、小数第1位。プラスは目標より重い） */
  differenceKg: number;
}

/** 目標BMIになる目標体重と、現在体重との差を計算する。入力が不正なら null。 */
export function calcTargetWeight(
  heightCm: number | null,
  weightKg: number | null,
  targetBmi: number | null,
): TargetWeightResult | null {
  if (!isPositive(heightCm) || !isPositive(weightKg) || !isPositive(targetBmi)) return null;
  const heightM = heightCm / 100;
  const targetWeightKg = round1(targetBmi * heightM * heightM);
  return { targetWeightKg, differenceKg: round1(weightKg - targetWeightKg) };
}

/** 身長（cm）と体重（kg）から BMI・判定・標準体重などを計算する。 */
export function calcBmi(heightCm: number | null, weightKg: number | null): BmiResult | null {
  if (!isPositive(heightCm) || !isPositive(weightKg)) return null;
  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const standardWeightKg = round1(22 * heightM * heightM);
  const differenceKg = round1(weightKg - standardWeightKg);
  return {
    bmi: round1(rawBmi),
    category: classifyBmi(rawBmi),
    standardWeightKg,
    differenceKg,
    differencePercent: round1((differenceKg / standardWeightKg) * 100),
    healthyMinKg: round1(18.5 * heightM * heightM),
    healthyMaxKg: round1(25 * heightM * heightM),
    healthyRangeStatus: rawBmi < 18.5 ? 'below' : rawBmi < 25 ? 'within' : 'above',
    healthyRangeGapKg:
      rawBmi < 18.5
        ? round1(18.5 * heightM * heightM - weightKg)
        : rawBmi < 25
          ? 0
          : round1(weightKg - 25 * heightM * heightM),
  };
}

/** BMI を小数第1位まで表示する。null は「—」。 */
export function formatBmi(value: number | null): string {
  if (value === null) return '—';
  return value.toFixed(1);
}

/** 体重を「65.0kg」形式にする。null は「—」。 */
export function formatKg(value: number | null): string {
  if (value === null) return '—';
  return `${value.toFixed(1)}kg`;
}

/** 標準体重との差を符号付きで表示する。null は「—」。 */
export function formatDifferenceKg(value: number | null): string {
  if (value === null) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}kg`;
}

/** 標準体重との差の割合を符号付きで表示する。null は「—」。 */
export function formatDifferencePercent(value: number | null): string {
  if (value === null) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

/**
 * 普通体重の範囲までの体重差を表示する。null は「—」。
 * 上限ちょうどは普通体重ではないため、上限表示では未満まで減らす必要があることを添える。
 */
export function formatHealthyRangeGap(
  status: BmiResult['healthyRangeStatus'] | null,
  gapKg: number | null,
): string {
  if (status === null || gapKg === null) return '—';
  if (status === 'within') return '範囲内（0.0kg）';
  if (status === 'below') return `下限まであと${gapKg.toFixed(1)}kg`;
  return `上限まであと${gapKg.toFixed(1)}kg（上限未満まで）`;
}

/** 結果行をコピー用の「ラベル: 値」複数行テキストにする。 */
export function formatResultText(rows: { label: string; value: string }[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join('\n');
}

export const HISTORY_LIMIT = 20;

/** 履歴の先頭に1件追加し、最大件数を超えた分は古いものから落とす。 */
export function addToHistory(history: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...history].slice(0, HISTORY_LIMIT);
}

/** 履歴のBMIの平均（小数第1位に四捨五入）。履歴が空なら null。 */
export function averageHistoryBmi(history: HistoryEntry[]): number | null {
  if (history.length === 0) return null;
  const total = history.reduce((sum, entry) => sum + entry.bmi, 0);
  return round1(total / history.length);
}
