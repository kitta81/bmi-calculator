import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { HISTORY_KEY, INPUTS_KEY } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('初期値（170cm・65kg）でBMIと判定を表示する', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'BMI計算ツール' })).toBeInTheDocument();
    const result = screen.getByLabelText('BMI計算の結果');
    expect(result).toHaveTextContent('22.5');
    expect(result).toHaveTextContent('普通体重');
    expect(result).toHaveTextContent('63.6kg');
    expect(result).toHaveTextContent('+1.4kg');
    expect(result).toHaveTextContent('標準体重との差の割合');
    expect(result).toHaveTextContent('+2.2%');
    expect(result).toHaveTextContent('53.5kg以上 72.3kg未満');
    expect(result).toHaveTextContent('普通体重の範囲までの体重差');
    expect(result).toHaveTextContent('範囲内（0.0kg）');
    expect(screen.getByLabelText('判定基準')).toHaveTextContent('肥満（4度）');
  });

  it('入力を変えると結果が更新され、入力が保存される', async () => {
    const user = userEvent.setup();
    render(<App />);
    const weight = screen.getByLabelText('体重');
    await user.clear(weight);
    await user.type(weight, '80');
    const result = screen.getByLabelText('BMI計算の結果');
    expect(result).toHaveTextContent('27.7');
    expect(result).toHaveTextContent('肥満（1度）');
    expect(result).toHaveTextContent('上限まであと7.8kg（上限未満まで）');
    const saved = JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}') as {
      inputs: { weightKg: number };
    };
    expect(saved.inputs.weightKg).toBe(80);
  });

  it('入力を空にすると結果は — になる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.clear(screen.getByLabelText('身長'));
    expect(screen.getByLabelText('BMI計算の結果')).toHaveTextContent('—');
  });

  it('保存済みの入力を復元する', () => {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: 1, inputs: { heightCm: 160, weightKg: 45 } }),
    );
    render(<App />);
    expect(screen.getByLabelText('身長')).toHaveValue('160');
    const result = screen.getByLabelText('BMI計算の結果');
    expect(result).toHaveTextContent('17.6');
    expect(result).toHaveTextContent('低体重（やせ）');
  });

  it('初期値に戻すボタンで入力が初期値に戻る', async () => {
    const user = userEvent.setup();
    render(<App />);
    const height = screen.getByLabelText('身長');
    await user.clear(height);
    await user.type(height, '180');
    await user.click(screen.getByRole('button', { name: '初期値に戻す' }));
    expect(screen.getByLabelText('身長')).toHaveValue('170');
    expect(screen.getByLabelText('体重')).toHaveValue('65');
  });

  it('結果をコピーすると全行がクリップボードへ入り成功表示になる', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: BMI計算' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('BMI: 22.5'));
    expect(writeText.mock.calls[0][0]).toContain('判定: 普通体重');
    expect(writeText.mock.calls[0][0]).toContain('標準体重（BMI 22）: 63.6kg');
    expect(await screen.findByText('コピーしました')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'コピーしました' })).toBeInTheDocument();
    const weight = screen.getByLabelText('体重');
    await user.clear(weight);
    await user.type(weight, '80');
    expect(screen.getByRole('button', { name: 'コピーボタン: BMI計算' })).toHaveTextContent(
      '結果をコピー',
    );
  });

  it('クリップボードが使えない場合は失敗表示になる', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: BMI計算' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('clipboard自体がない環境では失敗表示になる', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: BMI計算' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('判定基準カードにはコピーボタンがない', () => {
    render(<App />);
    expect(screen.getAllByRole('button', { name: /コピーボタン/ })).toHaveLength(1);
  });

  it('入力をクリアボタンで身長・体重が空になり結果が — になって保存される', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '入力をクリア' }));
    expect(screen.getByLabelText('身長')).toHaveValue('');
    expect(screen.getByLabelText('体重')).toHaveValue('');
    expect(screen.getByLabelText('BMI計算の結果')).toHaveTextContent('—');
    const saved = JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}') as {
      inputs: { heightCm: number | null; weightKg: number | null };
    };
    expect(saved.inputs).toEqual({ heightCm: null, weightKg: null, targetBmi: null });
  });

  it('クリア後に初期値に戻すボタンで初期値に戻る', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '入力をクリア' }));
    await user.click(screen.getByRole('button', { name: '初期値に戻す' }));
    expect(screen.getByLabelText('身長')).toHaveValue('170');
    expect(screen.getByLabelText('体重')).toHaveValue('65');
  });

  it('履歴に保存ボタンで履歴が表示され保存され、全削除できる', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByLabelText('計算履歴')).toHaveTextContent('履歴はまだありません');
    await user.click(screen.getByRole('button', { name: '履歴に保存' }));
    const historyCard = screen.getByLabelText('計算履歴');
    expect(historyCard).toHaveTextContent('BMI 22.5');
    expect(historyCard).toHaveTextContent('普通体重');
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '{}').history).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: '履歴を全削除' }));
    expect(screen.getByLabelText('計算履歴')).toHaveTextContent('履歴はまだありません');
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '{}').history).toEqual([]);
  });

  it('保存済み履歴を復元して表示する', () => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ version: 1, history: [{ savedAt: '2026-12-27T01:02:00.000Z', heightCm: 160, weightKg: 45, bmi: 17.6, category: '低体重（やせ）' }] }));
    render(<App />);
    expect(screen.getByLabelText('計算履歴')).toHaveTextContent('BMI 17.6');
  });

  it('履歴があるとき平均BMIと件数を表示する', () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        history: [
          {
            savedAt: '2026-12-30T01:02:00.000Z',
            heightCm: 170,
            weightKg: 65,
            bmi: 22.5,
            category: '普通体重',
          },
          {
            savedAt: '2026-12-29T01:02:00.000Z',
            heightCm: 170,
            weightKg: 58,
            bmi: 20,
            category: '普通体重',
          },
        ],
      }),
    );
    render(<App />);
    expect(screen.getByLabelText('計算履歴')).toHaveTextContent('平均BMI: 21.3（2件）');
  });

  it('履歴が空のときは平均BMIを表示しない', () => {
    render(<App />);
    expect(screen.getByLabelText('計算履歴')).not.toHaveTextContent('平均BMI');
  });

  it('結果が — のときは履歴に保存できない', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '入力をクリア' }));
    expect(screen.getByRole('button', { name: '履歴に保存' })).toBeDisabled();
  });

  it('目標BMIを入力すると目標体重と差が表示され保存される', async () => {
    const user = userEvent.setup();
    render(<App />);
    const result = screen.getByLabelText('BMI計算の結果');
    expect(result).toHaveTextContent('目標BMIまでの体重差');
    await user.type(screen.getByLabelText('目標BMI'), '20');
    expect(result).toHaveTextContent('57.8kg');
    expect(result).toHaveTextContent('+7.2kg');
    const saved = JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}') as {
      inputs: { heightCm: number | null; weightKg: number | null; targetBmi: number | null };
    };
    expect(saved.inputs.targetBmi).toBe(20);
    await user.click(screen.getByRole('button', { name: '入力をクリア' }));
    expect(screen.getByLabelText('目標BMI')).toHaveValue('');
  });
});
