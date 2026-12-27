/** 計算入力。身長は cm、体重は kg。null は未入力。 */
export interface CalcInputs {
  heightCm: number | null;
  weightKg: number | null;
}

export const DEFAULT_INPUTS: CalcInputs = {
  heightCm: 170,
  weightKg: 65,
};

/** 計算履歴の1件。category は判定ラベル。 */
export interface HistoryEntry {
  savedAt: string;
  heightCm: number;
  weightKg: number;
  bmi: number;
  category: string;
}
