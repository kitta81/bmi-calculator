import { beforeEach, describe, expect, it } from 'vitest';
import { INPUTS_KEY, SCHEMA_VERSION, loadInputs, saveInputs } from './storage';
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
    const inputs = { heightCm: 180, weightKg: null };
    saveInputs(inputs);
    expect(loadInputs()).toEqual(inputs);
    expect(JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      inputs,
    });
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
