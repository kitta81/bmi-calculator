import { describe, expect, it } from 'vitest';
import {
  addToHistory,
  averageHistoryBmi,
  calcBmi,
  calcTargetWeight,
  classifyBmi,
  formatBmi,
  formatDifferenceKg,
  formatDifferencePercent,
  formatHealthyRangeGap,
  formatKg,
  formatResultText,
} from './logic';

describe('calcBmi', () => {
  it('身長170cm・体重65kgのBMI・判定・標準体重を計算する', () => {
    expect(calcBmi(170, 65)).toEqual({
      bmi: 22.5,
      category: '普通体重',
      standardWeightKg: 63.6,
      differenceKg: 1.4,
      differencePercent: 2.2,
      healthyMinKg: 53.5,
      healthyMaxKg: 72.3,
      healthyRangeStatus: 'within',
      healthyRangeGapKg: 0,
    });
  });

  it('身長160cm・体重50kgを計算する', () => {
    const result = calcBmi(160, 50);
    expect(result?.bmi).toBe(19.5);
    expect(result?.category).toBe('普通体重');
    expect(result?.standardWeightKg).toBe(56.3);
    expect(result?.differenceKg).toBe(-6.3);
    expect(result?.differencePercent).toBe(-11.2);
  });

  it('未入力・0・負数・非有限は null', () => {
    expect(calcBmi(null, 65)).toBeNull();
    expect(calcBmi(170, null)).toBeNull();
    expect(calcBmi(0, 65)).toBeNull();
    expect(calcBmi(170, 0)).toBeNull();
    expect(calcBmi(-170, 65)).toBeNull();
    expect(calcBmi(170, -65)).toBeNull();
    expect(calcBmi(Number.NaN, 65)).toBeNull();
    expect(calcBmi(170, Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe('calcTargetWeight', () => {
  it('目標BMIになる目標体重と現在体重との差を計算する', () => {
    expect(calcTargetWeight(170, 65, 20)).toEqual({ targetWeightKg: 57.8, differenceKg: 7.2 });
    expect(calcTargetWeight(160, 50, 22)).toEqual({ targetWeightKg: 56.3, differenceKg: -6.3 });
  });
  it('目標BMIが未入力・0・負数・非有限、または身長・体重が不正なら null', () => {
    expect(calcTargetWeight(170, 65, null)).toBeNull();
    expect(calcTargetWeight(170, 65, 0)).toBeNull();
    expect(calcTargetWeight(170, 65, -20)).toBeNull();
    expect(calcTargetWeight(170, 65, Number.NaN)).toBeNull();
    expect(calcTargetWeight(null, 65, 20)).toBeNull();
    expect(calcTargetWeight(170, null, 20)).toBeNull();
  });
});

describe('classifyBmi（日本肥満学会基準）', () => {
  it('18.5未満は低体重、18.5ちょうどは普通体重', () => {
    expect(classifyBmi(18.49)).toBe('低体重（やせ）');
    expect(classifyBmi(18.5)).toBe('普通体重');
  });

  it('25未満は普通体重、25ちょうどは肥満（1度）', () => {
    expect(classifyBmi(24.99)).toBe('普通体重');
    expect(classifyBmi(25)).toBe('肥満（1度）');
  });

  it('30・35・40の境界で肥満の度合いが上がる', () => {
    expect(classifyBmi(29.99)).toBe('肥満（1度）');
    expect(classifyBmi(30)).toBe('肥満（2度）');
    expect(classifyBmi(34.99)).toBe('肥満（2度）');
    expect(classifyBmi(35)).toBe('肥満（3度）');
    expect(classifyBmi(39.99)).toBe('肥満（3度）');
    expect(classifyBmi(40)).toBe('肥満（4度）');
    expect(classifyBmi(55)).toBe('肥満（4度）');
  });
});

describe('formatBmi / formatKg / formatDifferenceKg', () => {
  it('表示形式に整える', () => {
    expect(formatBmi(22.5)).toBe('22.5');
    expect(formatBmi(22)).toBe('22.0');
    expect(formatBmi(null)).toBe('—');
    expect(formatKg(63.6)).toBe('63.6kg');
    expect(formatKg(null)).toBe('—');
    expect(formatDifferenceKg(1.4)).toBe('+1.4kg');
    expect(formatDifferenceKg(-6.3)).toBe('-6.3kg');
    expect(formatDifferenceKg(0)).toBe('0.0kg');
    expect(formatDifferenceKg(null)).toBe('—');
    expect(formatDifferencePercent(2.2)).toBe('+2.2%');
    expect(formatDifferencePercent(-11.2)).toBe('-11.2%');
    expect(formatDifferencePercent(0)).toBe('0.0%');
    expect(formatDifferencePercent(null)).toBe('—');
  });
});

describe('formatResultText', () => {
  it('結果行を「ラベル: 値」の複数行テキストにする', () => {
    expect(
      formatResultText([
        { label: 'BMI', value: '22.5' },
        { label: '判定', value: '普通体重' },
      ]),
    ).toBe('BMI: 22.5\n判定: 普通体重');
    expect(formatResultText([])).toBe('');
  });
});

describe('addToHistory', () => {
  const entry = (n: number) => ({
    savedAt: `2026-12-${String(n).padStart(2, '0')}T00:00:00.000Z`,
    heightCm: 170,
    weightKg: 60 + n,
    bmi: 22.5,
    category: '普通体重' as const,
  });
  it('新しい履歴を先頭に追加する', () => {
    expect(addToHistory([entry(1)], entry(2))).toEqual([entry(2), entry(1)]);
  });
  it('最大20件を超えたら古いものから落とす', () => {
    const history = Array.from({ length: 20 }, (_, i) => entry(20 - i));
    const next = addToHistory(history, entry(21));
    expect(next).toHaveLength(20);
    expect(next[0]).toEqual(entry(21));
    expect(next[19]).toEqual(entry(2));
  });
});

describe('averageHistoryBmi', () => {
  const entry = (bmi: number) => ({
    savedAt: '2026-12-30T00:00:00.000Z',
    heightCm: 170,
    weightKg: 65,
    bmi,
    category: '普通体重',
  });
  it('履歴のBMIの平均を小数第1位に四捨五入して返す', () => {
    expect(averageHistoryBmi([entry(22.5)])).toBe(22.5);
    expect(averageHistoryBmi([entry(20), entry(22)])).toBe(21);
    expect(averageHistoryBmi([entry(22.5), entry(20)])).toBe(21.3);
  });
  it('履歴が空なら null', () => {
    expect(averageHistoryBmi([])).toBeNull();
  });
});

describe('普通体重の範囲までの体重差', () => {
  it('下限未満は下限体重までの差を返す', () => {
    // 170cm の下限は 18.5*1.7^2=53.465kg、体重50kgとの差は3.465→3.5kg
    const result = calcBmi(170, 50);
    expect(result?.healthyRangeStatus).toBe('below');
    expect(result?.healthyRangeGapKg).toBe(3.5);
    expect(
      formatHealthyRangeGap(result?.healthyRangeStatus ?? null, result?.healthyRangeGapKg ?? null),
    ).toBe('下限まであと3.5kg');
  });

  it('上限以上は上限体重までの差を返す', () => {
    // 170cm の上限は 25*1.7^2=72.25kg、体重80kgとの差は7.75→7.8kg
    const result = calcBmi(170, 80);
    expect(result?.healthyRangeStatus).toBe('above');
    expect(result?.healthyRangeGapKg).toBe(7.8);
    expect(formatHealthyRangeGap('above', 7.8)).toBe('上限まであと7.8kg（上限未満まで）');
  });

  it('境界は下限ちょうどが範囲内、上限ちょうどは範囲外', () => {
    // 200cm なら下限74kg・上限100kgと割り切れる
    expect(calcBmi(200, 74)?.healthyRangeStatus).toBe('within');
    expect(calcBmi(200, 74)?.healthyRangeGapKg).toBe(0);
    expect(calcBmi(200, 100)?.healthyRangeStatus).toBe('above');
    expect(calcBmi(200, 100)?.healthyRangeGapKg).toBe(0);
    expect(formatHealthyRangeGap('within', 0)).toBe('範囲内（0.0kg）');
    expect(formatHealthyRangeGap(null, null)).toBe('—');
  });
});
