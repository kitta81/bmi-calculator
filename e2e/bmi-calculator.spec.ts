import { expect, test } from '@playwright/test';

test('タイトルと初期計算結果が表示される', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'BMI計算ツール' })).toBeVisible();
  await expect(page.getByLabel('BMI計算の結果')).toContainText('22.5');
  await expect(page.getByLabel('BMI計算の結果')).toContainText('普通体重');
});

test('入力を変えると即計算され、再読み込みしても入力が残る', async ({ page }) => {
  await page.goto('./');
  await page.getByLabel('体重', { exact: true }).fill('80');
  await expect(page.getByLabel('BMI計算の結果')).toContainText('27.7');
  await expect(page.getByLabel('BMI計算の結果')).toContainText('肥満（1度）');

  await page.reload();
  await expect(page.getByLabel('体重', { exact: true })).toHaveValue('80');
});
