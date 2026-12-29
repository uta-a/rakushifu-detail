# Design — らくしふツール

このアプリの確定したデザインシステム。画面を追加・変更するときは、まずこのファイルを読む。
ページごとにテーマを選び直さない（アプリ内では一貫性が正義で、多様性は不要）。

## Genre

modern-minimal（shadcn/ui の系譜）。情報密度の高い業務画面で、数値が主役。
装飾は足さず、境界線と余白で構造を作る。

## Macrostructure

3タブとも **Workbench**。共通の骨格は次のとおり。

```
sticky header（タイトル / 3タブ / テーマ切替。狭幅でタブは2行目）
└ main（max-w-7xl・px-4 sm:px-6 lg:px-8）
   └ 操作行（月送り・月間集計・設定など）
   └ 本文（PCでは一覧と詳細を横に、狭幅では縦に）
```

カレンダーは `docs/design/layout.png` の配置を基準に、月間集計の下に月グリッドと選択日の詳細を並べる。モックの配色や装飾は使わない。ヘッダー・余白・Card の見た目は共通。

## Theme

shadcn/ui neutral（OKLCH）。値の定義は `src/index.css` の `:root` / `.dark` /
`@media (prefers-color-scheme: dark)` の3ブロックが唯一の出所。

| トークン | light | dark |
| --- | --- | --- |
| `--background` | `oklch(1 0 0)` | `oklch(0.145 0 0)` |
| `--foreground` | `oklch(0.145 0 0)` | `oklch(0.985 0 0)` |
| `--card` | `oklch(1 0 0)` | `oklch(0.205 0 0)` |
| `--popover` | `oklch(1 0 0)` | `oklch(0.269 0 0)` |
| `--primary` | `oklch(0.205 0 0)` | `oklch(0.922 0 0)` |
| `--muted` | `oklch(0.97 0 0)` | `oklch(0.269 0 0)` |
| `--muted-foreground` | `oklch(0.556 0 0)` | `oklch(0.708 0 0)` |
| Webの `text-muted-foreground` | 上記に前景色を10%混ぜる | 同左 |
| `--destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 12%)` |
| `--input` | `oklch(0.922 0 0)` | `oklch(1 0 0 / 18%)` |
| `--input-background` | `oklch(1 0 0)` | `oklch(1 0 0 / 6%)` |
| `--ring` | `oklch(0.708 0 0)` | `oklch(0.556 0 0)` |
| `--overlay` | `oklch(0 0 0 / 50%)` | `oklch(0 0 0 / 70%)` |
| `--work` | `oklch(0.47 0.09 162)` | `oklch(0.76 0.11 162)` |
| `--late-night` | `oklch(0.47 0.1 274)` | `oklch(0.76 0.11 274)` |
| `--transport` | `oklch(0.49 0.08 75)` | `oklch(0.78 0.1 75)` |
| `--floor` | `oklch(0.48 0.09 236)` | `oklch(0.76 0.1 236)` |
| `--kitchen` | `oklch(0.5 0.1 45)` | `oklch(0.77 0.11 45)` |
| `--sunday` | `oklch(0.5 0.12 25)` | `oklch(0.75 0.13 25)` |
| `--saturday` | `oklch(0.48 0.09 250)` | `oklch(0.76 0.1 250)` |

### 色のルール

- **primary はニュートラル黒**。選択状態・主ボタンはすべてこれ。
- **有彩色は3つだけ**: `destructive`（エラー）、`sunday`、`saturday`。
- 意味の区別を色で持たせない。深夜割増・フロア・キッチンなどは
  **アイコン・Badge・`text-muted-foreground` の濃淡**で表す。
- コンポーネントに生の色値（`bg-blue-600` など Tailwind 既定パレット含む）を書かない。
  必ず意味トークン（`bg-primary` `text-muted-foreground`）を参照する。

### ダークモード

`.dark` / `.light` クラス（明示選択）と `prefers-color-scheme`（OS設定）の両方に対応。
状態は `localStorage['rakushifu-theme']` に `light | dark | system` で保存する。

- OS 設定のみのユーザーは `@media (prefers-color-scheme: dark)` が受け持つ（`.light` があると打ち消される）。
- 明示選択のユーザーは `public/theme-init.js` が最初の描画前にクラスを付ける。
  CSP はインラインスクリプトを禁じているが `default-src 'self'` は同一オリジンの
  外部 JS を許可するため、この形なら初回のちらつきが出ない。
  **`src/lib/theme.ts` の `applyTheme` / `readStoredTheme` と挙動を必ず揃えること。**
- ダークのトークンは `.dark` と `@media` に2重定義されている（CSS が @media 内外で
  セレクタを共有できないため）。**片方だけ書き換えないこと。**
- `dark:` ユーティリティを使う場合は `index.css` の `@custom-variant dark` が
  OS 設定でも発火する形になっていることを前提にする。原則はトークンだけで表現し、
  `dark:` は使わない。

## Typography

- 欧文・数字: **Inter** 400 / 500 / 600 / 700
- 和文: **Noto Sans JP** 400 / 500 / 700
- スタック: `"Inter", "Noto Sans JP", ui-sans-serif, system-ui, sans-serif`
- 見出しは常に roman（italic 禁止）。

### 階層（1画面に「一番大きい文字」は1つだけ）

| 役割 | クラス |
| --- | --- |
| 画面の主役の数値（給料合計など） | `text-4xl font-semibold tracking-tight tabular` |
| セクションの主数値（月・時刻） | `text-lg` 〜 `text-3xl font-semibold tracking-tight` |
| アプリタイトル | `text-base font-semibold tracking-tight` |
| Card 見出し | `text-sm` 〜 `text-base font-semibold tracking-tight` |
| 本文・表 | `text-sm` |
| 補足 | `text-xs text-muted-foreground` |

### 数値

金額・時間・日付を出す要素には必ず `.tabular` を付ける
（`font-variant-numeric: tabular-nums`）。桁の揺れを防ぐ。

## Spacing / Radius

- `--radius: 0.625rem`。Web版は Card = `rounded-xl`、Dialog = `rounded-lg`、ボタン・入力 = `rounded-md`、Badge・丸印 = `rounded-full`。
- Card 間は `space-y-5`。Card 内パディングは `CardContent` の `padding` プロップで選ぶ
  （`default` / `below-header` / `none`）。`cn()` は `clsx` と `tailwind-merge` で結合。レスポンシブ指定の上書きには同じブレークポイントを使う。
- タップ領域は最小 44px（`h-11`）。密度優先の箇所のみ `h-9`。
  `ThemeToggle` は 44px、タブはタッチ環境で 44px にする。

## Surface

面の言語は1つだけ。

```
border + bg-card + rounded-xl + shadow-sm
```

影は shadcn/ui 標準の範囲（入力・選択タブ = `shadow-xs`、Card = `shadow-sm`、Popover / Dialog = `shadow-md`）で使う。

重なりの順序は3段だけ。`z-10` = sticky なヘッダーとフッター、`z-20` = Popover、
モーダルは `<dialog>` の showModal()（top layer なので z-index を持たない）。

モーダルの背面は `--overlay`（`Dialog` の `backdrop:bg-overlay`）で沈める。
**`--foreground` を使わないこと** — ダークでは白に近いので、背面が白く曇る。
ベールは両テーマとも黒で、ダークは背面自体が暗いぶん濃く敷く。

## Motion

- `transition-colors duration-150 ease-out`。`--ease-out` は `@theme inline` で
  `cubic-bezier(0.16, 1, 0.3, 1)` に上書きしてある。
  **`ease-[--ease-out]` とは書かない** — Tailwind v4 では無効な CSS を吐き、
  `transition-timing-function` が既定の `ease` に落ちる。
- reveal / スクロールアニメーションは使わない。アプリ画面はモーションを足さない。
- `prefers-reduced-motion: reduce` で全アニメーションを実質無効化（`index.css` に定義済み）。

## States

すべてのインタラクティブ要素に必須。

- `:focus-visible` は前景色の 2px アウトラインを即時に表示。入力・カレンダーは内側に置き、選択日は反転色にする。入力枠は `border-field-edge`（前景色とカードの混色）で、通常の罫線よりも明瞭にする。
- `disabled` はネイティブの属性、半透明、禁止カーソルを併用する。
- 読み込み中 → **Skeleton**（スピナーは使わない）。高さを保ち、画面を跳ねさせない。
  Skeleton は空の `div` で読み上げ対象が無いため、必ず `SkeletonGroup` で包んで
  `label` を渡す（`aria-busy` と sr-only テキストが付く）。
  送信中はボタンを無効にし、ラベルを「ログイン中…」「提出中…」などに切り替える。
- エラー → `Alert variant="destructive"`。文言をベタ書きしない。
- 空状態 → Card 内に lucide アイコン + 1行の説明（`min-h-32` で高さを揃える）。

## Components

`src/components/ui/` が唯一のプリミティブ置き場。新しい見た目が必要になったら、
画面側で className を組むのではなく、ここに variant を足す。

| ファイル | 役割 |
| --- | --- |
| `button.tsx` | variant: default / secondary / outline / ghost / destructive、size: default / sm / lg / icon |
| `card.tsx` | Card / CardHeader / CardTitle（`as` で h2・h3）/ CardContent（`padding` プロップ） |
| `input.tsx` `label.tsx` | フォーム |
| `table.tsx` / `separator.tsx` | 明細表 / 区切り線 |
| `native-select.tsx`（`select.tsx` からも利用可） | ネイティブ `<select>` を Input と同じ見た目に揃えたもの。時刻など選択肢が確定している入力に使う。面だけは `--input-background` ではなく `--popover` を使う（ブラウザが開いた一覧の背景に select 自身の background-color を使うため、ダークの半透明な白だと一覧が白く潰れる） |
| `tabs.tsx` | segmented control。manual activation（矢印はフォーカス移動のみ、Enter/Space/クリックで確定）。タブ切り替えのたびに API を叩くため automatic activation は使わない |
| `alert.tsx` | Alert / AlertTitle / AlertDescription |
| `skeleton.tsx` | Skeleton（プレースホルダ）と SkeletonGroup（読み上げラベル付きの包み） |
| `badge.tsx` | default / secondary / outline |
| `popover.tsx` | Esc・外側クリックで閉じ、フォーカスをトリガーに戻す。`label` 必須。トリガーは props を DOM の `<button>` に展開するコンポーネントを渡すこと |
| `dialog.tsx` | ネイティブ `<dialog>` + `showModal()` のモーダル。`title` 必須。フォーカストラップと背面の不活性化はブラウザに任せる。閉じているあいだは描画しない。Popover は absolute 配置でトラップも無いので、モーダル用途には使わない |

共通コンポーネント（`ui/` の外）:

- `MonthNav.tsx` — カレンダーと給与計算で共有する月送り。**画面ごとに作り直さない。**
  年月の見出しと前月・今日・翌月の操作をまとめる。
- `ThemeToggle.tsx` — ライト / ダーク / OS設定の radiogroup。

## Icons

**lucide-react** のみ。`size-4`（本文内）/ `size-6`（空状態）を基本とし、
装飾目的のアイコンには `aria-hidden="true"` を付ける。
Material Symbols は使わない（撤去済み）。

## 依存の方針

Web版は公式 shadcn/ui の New York / Neutral（Tailwind v4）。`apps/web/components.json` と `@/` エイリアスを使う。公式レジストリ `https://ui.shadcn.com/r/styles/new-york-v4/` の部品を `apps/web/src/components/ui/` に置き、`radix-ui`、`class-variance-authority`、`clsx`、`tailwind-merge`、`lucide-react` を使う。追加時は `apps/web` で `npx shadcn@latest add <部品名>`。更新時は無条件に上書きせず、Button の既定 `type="button"`、CardContent の padding、和文入力、SkeletonGroup、タップ領域を保つ。Tabs・Popover・Dialog はキーボード操作と既存のフォーカス制御を保つためアプリ専用の実装。

単一レイヤーの Dialog はネイティブ `<dialog>` で自前実装した（2026-09）。
フォーカストラップを手書きせずに済むため。Dialog の上に Dialog を重ねる要件が出たら、
そのときに Radix Dialog への移行を検討する。

## Android版（apps/android）

同じデザインシステムを React Native の StyleSheet で表現する。NativeWind は使わない
（SDK 58 対応の安定版が無かったため。2026-11）。

- 色は `apps/android/src/theme/colors.ts`。上の Theme の表（`src/index.css`）を
  `npm run gen:theme -w @rakushifu/android` で sRGB に変換した生成ファイルで、手で書き換えない。
  Web のトークンを変えたら作り直す。
- 余白・角丸・タップ領域・文字サイズは `src/theme/tokens.ts`。角丸は `lg` / `md` / `full` の3段階。
- タイポの階層は `Text` の `variant`（hero / heading / title / cardTitle / body / caption）で選ぶ。
  `.tabular` は `tabular` プロップ（`fontVariant: ['tabular-nums']`）。
- プリミティブは `src/components/ui/`。Web と同じく、新しい見た目は画面側で組まずここに足す。
  Web の `<select>` と Popover は無いので、`Select`（選択肢をダイアログで出す）と `Dialog` で代える。
- 意味色（work / late-night / transport / floor / kitchen / sunday / saturday）は `Text` の `tone` で当てる。
  使ってよい箇所は Web版で同じトークンを当てている箇所だけ。
- 横幅の都合で Web と構成を変えてよい。給与計算のシフト表は日付と時間を1列目に縦に積んで4列、
  シフト管理の1日の行は「日付・希望・メモ」と「時刻」の2段にしている。
- フォント（Inter / Noto Sans JP）はまだ入れておらず、端末の既定フォントで表示している。

## 画面が共有しなければならないもの

- ヘッダーの構造（タイトル + ThemeToggle + segmented control タブ）
- Card の見た目（Web版は border + bg-card + rounded-xl + shadow-sm）
- primary の色と使いどころ（選択状態・主ボタンのみ）
- タイポの階層と `.tabular`
- Skeleton / Alert / 空状態の型

## 画面ごとに変えてよいもの

- Card の中身の構成（表・リスト・グリッド）
- lucide アイコンの選択
- Card の並び順と数
