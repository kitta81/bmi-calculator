import { beforeEach, describe, expect, it } from 'vitest';
import {
  HISTORY_KEY,
  INPUTS_KEY,
  SCHEMA_VERSION,
  loadHistory,
  loadInputs,
  saveHistory,
  saveInputs,
} from './storage';
import { DEFAULT_INPUTS } from './types';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存キーは bmi-calculator-inputs', () => {
    expect(INPUTS_KEY).toBe('bmi-calculator-inputs');
  });

  it('未保存なら初期値を返す', () => {
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });

  it('保存した入力を読み戻せる', () => {
    const inputs = { heightCm: 180, weightKg: null, targetBmi: 20 };
    saveInputs(inputs);
    expect(loadInputs()).toEqual(inputs);
    expect(JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      inputs,
    });
  });

  it('version 1の保存データを目標BMI未入力として移行する', () => {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: 1, inputs: { heightCm: 160, weightKg: 45 } }),
    );
    expect(loadInputs()).toEqual({ heightCm: 160, weightKg: 45, targetBmi: null });
  });

  it('壊れたJSON・未知のバージョンは初期値として扱う', () => {
    localStorage.setItem(INPUTS_KEY, '{broken');
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
    localStorage.setItem(INPUTS_KEY, JSON.stringify({ version: SCHEMA_VERSION + 1, inputs: {} }));
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });

  it('数値でない項目は null として読む', () => {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, inputs: { heightCm: '170', weightKg: 60 } }),
    );
    const loaded = loadInputs();
    expect(loaded.heightCm).toBeNull();
    expect(loaded.weightKg).toBe(60);
  });

  it('inputs がオブジェクトでない保存データは初期値として扱う', () => {
    localStorage.setItem(INPUTS_KEY, JSON.stringify({ version: SCHEMA_VERSION, inputs: 'x' }));
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });
});

describe('history storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });
  it('履歴を保存して読み戻せる', () => {
    const history = [
      {
        savedAt: '2026-12-28T00:00:00.000Z',
        heightCm: 170,
        weightKg: 65,
        bmi: 22.5,
        category: '普通体重' as const,
      },
    ];
    saveHistory(history);
    expect(loadHistory()).toEqual(history);
    expect(HISTORY_KEY).toBe('bmi-calculator-history');
  });
  it('壊れた履歴・形式違いは空として読む', () => {
    localStorage.setItem(HISTORY_KEY, '{broken');
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        history: [
          { savedAt: 1 },
          null,
          {
            savedAt: '2026-12-28T00:00:00.000Z',
            heightCm: 170,
            weightKg: 65,
            bmi: 22.5,
            category: '普通体重',
          },
        ],
      }),
    );
    expect(loadHistory()).toHaveLength(1);
    localStorage.setItem(HISTORY_KEY, 'null');
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        history: [
          {
            savedAt: 'invalid-date',
            heightCm: 170,
            weightKg: 65,
            bmi: 22.5,
            category: '普通体重',
          },
        ],
      }),
    );
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ version: 99, history: [] }));
    expect(loadHistory()).toEqual([]);
  });
});
