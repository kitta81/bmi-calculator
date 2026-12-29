# BMI計算ツール 設計書

この文書は、BMI計算ツールの設計・構成の「正」である。機能の振る舞いについては [spec.md](spec.md)、開発のルールと手順については [AGENTS.md](../AGENTS.md) を参照。

## 1. 全体構成

- シングルページアプリケーション（SPA）。ビルド成果物は静的ファイルのみで、GitHub Pages（`/bmi-calculator/`）から配信される。バックエンドはない
- React + TypeScript + Mantine。独自CSSは持たない
- PWA 対応（vite-plugin-pwa、自動更新）
- バージョン管理と CHANGELOG 生成は release-please（既定の `GITHUB_TOKEN` 方式、PEM・シークレットなし）、デプロイは GitHub Actions から gh-pages ブランチへ自動

## 2. ファイル配置

- `src/main.tsx` / `src/App.tsx`: エントリポイントと画面全体
- `src/domain/types.ts`: 型定義（計算入力 `CalcInputs`、履歴 `HistoryEntry` と初期値）
- `src/domain/logic.ts`: 純粋関数（BMI計算 `calcBmi`、目標体重計算 `calcTargetWeight`、判定 `classifyBmi`、普通体重の範囲までの差を含む表示整形、コピー用テキスト整形 `formatResultText`、履歴追加 `addToHistory`、履歴の平均BMI `averageHistoryBmi`）
- `src/domain/storage.ts`: localStorage への入力・履歴の保存・読み込み
- `src/components/ResultCard.tsx`: 計算結果の表示部品（ラベルと値の行。`copyable` のとき全行コピーボタン付き）
- テストは対象モジュールの隣に同居させる

## 3. 保存

- キーは `bmi-calculator-inputs`、形式は `{ version: 2, inputs }`（`SCHEMA_VERSION = 2`）。version 1 は目標BMI未入力として移行する
- 読み込み時は壊れたデータ・未知バージョンを初期値として扱う（spec.md「保存仕様」）
- 履歴キーは `bmi-calculator-history`、形式は `{ version: 1, history }`。入力保存とは別キーにし、入力保存とは独立させる
- 保存に失敗しても計算自体は続けられるよう、例外は握りつぶす

## 4. テンプレートとしての利用

- このリポジトリは todo-app テンプレート由来の系譜（discount-calculator を土台）で生成したアプリであり、テンプレート自体ではない。新しいアプリは todo-app から生成すること
- テンプレート利用ガイドは [template.md](template.md) を参照

## 5. TypeScript のサイドバイサイド構成

- パッケージ名 `typescript` の実体は互換パッケージ `@typescript/typescript6`（typescript-eslint が使う）、TS 7 本体は `@typescript/native` alias で `tsc` を提供する（dependabot.yml のコメント参照）
