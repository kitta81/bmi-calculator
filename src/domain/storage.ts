import { DEFAULT_INPUTS, type CalcInputs, type HistoryEntry } from './types';

/**
 * 計算入力を localStorage に保存する（spec.md「保存仕様」参照）。
 * 計算結果は保存しない。
 */
export const INPUTS_KEY = 'bmi-calculator-inputs';
export const SCHEMA_VERSION = 2;

const KEYS = Object.keys(DEFAULT_INPUTS) as (keyof CalcInputs)[];

function normalizeInputs(value: unknown): CalcInputs {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_INPUTS };
  const record = value as Record<string, unknown>;
  const result = { ...DEFAULT_INPUTS };
  for (const key of KEYS) {
    const v = record[key];
    result[key] = typeof v === 'number' && Number.isFinite(v) ? v : null;
  }
  return result;
}

export function loadInputs(): CalcInputs {
  try {
    const raw = localStorage.getItem(INPUTS_KEY);
    if (!raw) return { ...DEFAULT_INPUTS };
    const parsed = JSON.parse(raw) as { version?: unknown; inputs?: unknown };
    // version 1（目標BMIなし）は目標BMI未入力として移行する
    if (parsed.version !== SCHEMA_VERSION && parsed.version !== 1) return { ...DEFAULT_INPUTS };
    return normalizeInputs(parsed.inputs);
  } catch {
    return { ...DEFAULT_INPUTS };
  }
}

export function saveInputs(inputs: CalcInputs): void {
  try {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, inputs: normalizeInputs(inputs) }),
    );
  } catch {
    // 保存できなくても計算自体は続けられるよう、例外は握りつぶす
  }
}

export const HISTORY_KEY = 'bmi-calculator-history';
const HISTORY_SCHEMA_VERSION = 1;

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.savedAt === 'string' &&
    !Number.isNaN(Date.parse(r.savedAt)) &&
    typeof r.heightCm === 'number' &&
    Number.isFinite(r.heightCm) &&
    typeof r.weightKg === 'number' &&
    Number.isFinite(r.weightKg) &&
    typeof r.bmi === 'number' &&
    Number.isFinite(r.bmi) &&
    typeof r.category === 'string'
  );
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== 'object' || parsed === null) return [];
    const record = parsed as { version?: unknown; history?: unknown };
    if (record.version !== HISTORY_SCHEMA_VERSION || !Array.isArray(record.history)) return [];
    return record.history.filter(isHistoryEntry);
  } catch {
    return [];
  }
}

export function saveHistory(history: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ version: HISTORY_SCHEMA_VERSION, history }));
  } catch {
    // 保存できなくても計算自体は続けられるよう、例外は握りつぶす
  }
}
