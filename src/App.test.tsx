import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App';
import { INPUTS_KEY } from './domain/storage';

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
    expect(result).toHaveTextContent('53.5kg以上 72.3kg未満');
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
});
