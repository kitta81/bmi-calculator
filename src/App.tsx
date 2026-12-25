import {
  Button,
  Card,
  Container,
  Group,
  MantineProvider,
  NumberInput,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { ResultCard } from './components/ResultCard';
import { calcBmi, formatBmi, formatDifferenceKg, formatKg } from './domain/logic';
import { loadInputs, saveInputs } from './domain/storage';
import { DEFAULT_INPUTS, type CalcInputs } from './domain/types';

function toNumber(value: number | string): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

const CATEGORY_ROWS = [
  { label: '低体重（やせ）', value: '18.5未満' },
  { label: '普通体重', value: '18.5以上 25未満' },
  { label: '肥満（1度）', value: '25以上 30未満' },
  { label: '肥満（2度）', value: '30以上 35未満' },
  { label: '肥満（3度）', value: '35以上 40未満' },
  { label: '肥満（4度）', value: '40以上' },
];

export default function App() {
  const [inputs, setInputs] = useState<CalcInputs>(() => loadInputs());

  useEffect(() => {
    saveInputs(inputs);
  }, [inputs]);

  function update(key: keyof CalcInputs) {
    return (value: number | string) => setInputs((prev) => ({ ...prev, [key]: toNumber(value) }));
  }

  const result = calcBmi(inputs.heightCm, inputs.weightKg);

  return (
    <MantineProvider defaultColorScheme="auto">
      <Container size="sm" py="xl">
        <Stack gap="lg">
          <div>
            <Title order={1}>BMI計算ツール</Title>
            <Text c="dimmed">
              身長と体重を入力すると、BMIと日本肥満学会の基準による判定、標準体重（BMI
              22）を即計算します。入力はブラウザの localStorage に保存され、再訪時に復元されます。
            </Text>
          </div>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                身長と体重
              </Title>
              <Group grow>
                <NumberInput
                  label="身長（cm）"
                  aria-label="身長"
                  min={0}
                  decimalScale={1}
                  value={inputs.heightCm ?? ''}
                  onChange={update('heightCm')}
                />
                <NumberInput
                  label="体重（kg）"
                  aria-label="体重"
                  min={0}
                  decimalScale={1}
                  value={inputs.weightKg ?? ''}
                  onChange={update('weightKg')}
                />
              </Group>
              <ResultCard
                copyable
                label="BMI計算の結果"
                rows={[
                  { label: 'BMI', value: formatBmi(result?.bmi ?? null), emphasized: true },
                  { label: '判定', value: result?.category ?? '—', emphasized: true },
                  {
                    label: '標準体重（BMI 22）',
                    value: formatKg(result?.standardWeightKg ?? null),
                  },
                  {
                    label: '標準体重との差',
                    value: formatDifferenceKg(result?.differenceKg ?? null),
                  },
                  {
                    label: '普通体重の範囲',
                    value: result
                      ? `${formatKg(result.healthyMinKg)}以上 ${formatKg(result.healthyMaxKg)}未満`
                      : '—',
                  },
                ]}
              />
            </Stack>
          </Card>

          <Card withBorder padding="lg">
            <Stack gap="md">
              <Title order={2} size="h4">
                判定基準（日本肥満学会）
              </Title>
              <ResultCard label="判定基準" rows={CATEGORY_ROWS} />
              <Text c="dimmed" size="sm">
                BMIは体重（kg）を身長（m）の2乗で割った値です。判定は表示用に丸める前の値で行います。
              </Text>
            </Stack>
          </Card>

          <Group grow>
            <Button
              variant="default"
              color="red"
              onClick={() => setInputs({ heightCm: null, weightKg: null })}
            >
              入力をクリア
            </Button>
            <Button variant="default" onClick={() => setInputs({ ...DEFAULT_INPUTS })}>
              初期値に戻す
            </Button>
          </Group>
        </Stack>
      </Container>
    </MantineProvider>
  );
}
