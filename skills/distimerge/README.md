# Distimerge

AIで四柱推命を、どこまで精密にできるか。

出生日時から命式を計算し、伝統的な見立てを自己理解の問いとして読み解く無料のAIスキルです。利用者自身の環境で動かすことを重視しています。

## AIを選んで使う / Choose your AI

[English guide](README.en.md) · [配布ファイル・Release notes](https://github.com/optimerge/optimerge-orchestra/releases/tag/distimerge-v0.3.0)

**インストール前に中身をご確認ください。** どのAIでも同じ命式計算エンジンを使う方針です。追加APIキーは不要ですが、AIサービス自体の利用枠は適用されます。環境によってコードの実行可否が違うため、実機確認済みのものと未確認のものを分けています。

| 普段使っているAI | 選ぶファイル・手順 | 検証状況 |
| --- | --- | --- |
| Claude Code | [フル版 ZIP](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-v0.3.0.zip) またはフォルダ | 端末版で実機試用・テスト済み |
| Claude（チャット・デスクトップ） | フル版 ZIP | 公式のアップロード手順を確認。実機インポート未検証 |
| Gemini（Web・Mac） | [チャット版 ZIP](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-chat-v0.3.0.zip) | 公式の対応ファイル形式に合わせた。実機インポート未検証 |
| ChatGPT（対象ワークスペース） | フル版またはチャット版 ZIP／フォルダ | 公式のスキルアップロードを確認。実機インポート未検証 |
| Codex / Gemini CLI / Muse Code | フル版フォルダ | 公式の導入方法を確認。Distimergeの各実機試用は未検証 |
| Meta Muse / その他のチャット | GitHubリンク、または計算結果＋指示文 | Museの自動インポート・実行は未検証 |
| AIに計算機能がない場合 | [オフライン計算HTML](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-offline.html) | 同じ計算コードのNode・ブラウザ相当環境で照合済み |

**初回の呼びかけ：** 「Distimergeで私の命式を出して、自己理解のきっかけをください。」

### 1. Gemini（Web / Mac）

1. チャット版ZIPを入手。
2. [Gemini](https://gemini.google.com/)で Customize → Skills → Create → Upload を開きます。
3. ZIPを選択、内容を確認して作成します。新しいチャットで「Distimergeを使って」と伝えるか、/（環境によっては@）でスキルを選びます。
4. まず架空の2001-03-15・時刻不明・Asia/Tokyoで試し、期待値と比較。JavaScript実行ができない場合はオフラインHTMLで計算した結果だけを貼ります。

チャット版には対応形式の単一JSと参照ファイルだけを含めています。保存・自己像管理はフル版のみ。[Gemini公式：スキルの移行とアップロード](https://support.google.com/gemini/answer/18977944?hl=ja)

### 2. ChatGPT

対象のBusiness・Enterprise・Healthcare・Eduのワークスペースで機能が有効な場合は、Plugins → Skills → Add → Upload from your computerを開き、フル版（環境が対応しなければチャット版）を選び、スキャン結果と内容を確認して使用します。利用可能なプランや画面は変わることがあります。Plus等の個人チャットでSkillsが見つからなければ、下記オフライン版で計算した結果をChatGPTに貼って読み解く方法が確実です。[ChatGPT公式：Skills](https://help.openai.com/ja-jp/articles/20001066-skills-in-chatgpt)

### 3. Claude（チャット・デスクトップ）

Settings → Capabilitiesでコード実行・ファイル作成を確認し、Plugins → Add → Upload plugin（旧UIはCustomize → Skills → + → Create skill → Upload a skill）からフル版ZIPを選びます。スキルを有効にし、架空例で先に試します。Node.jsが環境にない場合はオフライン版を利用してください。[Claude公式：スキルの使い方](https://support.claude.com/en/articles/12512180-use-skills-in-claude)

### 4. OpenAI Codex / Claude Code / Gemini CLI / Muse Code

Node.js 20以上が使える環境で、このリポジトリを取得、コードを確認します。

```bash
git clone https://github.com/optimerge/optimerge-orchestra.git
cd optimerge-orchestra
```

次のうち、使うAIの方法だけを選びます。既に同名のスキルがある場合は上書きする前に内容を確認してください。

```bash
# Codex（ユーザー用）
mkdir -p ~/.agents/skills
test ! -e ~/.agents/skills/distimerge && cp -R skills/distimerge ~/.agents/skills/

# Claude Code（ユーザー用）
mkdir -p ~/.claude/skills
test ! -e ~/.claude/skills/distimerge && cp -R skills/distimerge ~/.claude/skills/
```

Gemini CLI：`gemini skills install ./skills/distimerge --scope user`。内容を確認してインストールし、`/skills list`で確認。Muse Code：`muse skills validate ./skills/distimerge`の後、`muse skills install ./skills/distimerge --scope user`。新しいセッションでDistimergeを指名します。

[Codexのスキル配置](https://developers.openai.com/api/reference/cli/) · [Gemini CLI公式](https://geminicli.com/docs/cli/skills/) · [Muse Code公式](https://dev.meta.ai/docs/muse-code/extending)

### 5. Meta Muse（パーソナルAI）・その他のAI

MuseのチャットにこのREADMEのURLを渡し、次のように頼みます。

> DistimergeのREADMEとSKILL.mdを読み、スキルを利用できるか確認してください。コードを検査し、追加のアクセス権やAPIキーを求めずに、架空の入力（2001-03-15、出生時刻不明、Asia/Tokyo）で試してください。未対応なら推測で計算せず、オフラインHTMLを案内してください。

Museのクラウド実行環境では入力情報がMuseに渡ります。個人データを渡すことに抵抗がある方は、次の方法を使ってください。Museの正式なZIPインポート画面と本スキルの動作確認は未確認です。[Muse公式：クラウド環境とスキル](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)

### 6. どのAIにも結果を渡せるオフライン計算

[distimerge-offline.html](https://github.com/optimerge/optimerge-orchestra/releases/download/distimerge-v0.3.0/distimerge-offline.html) を自分の端末へ保存し、ブラウザで開きます。生年月日、出生時刻（不明なら空欄）、出生地のタイムゾーンを入力して計算。ブラウザ内で動き、通信・保存を行いません。「AIへの指示をコピー」で自分が選んだAIへ渡せます。元の命式から出生情報が推測される場合があるので、共有内容を確認してください。

ターミナルでも `node skills/distimerge/scripts/chart.mjs` で計算できます。

架空の例の期待値（2001-03-15、出生時刻不明、Asia/Tokyo）：年柱 辛巳、月柱 辛卯、日柱 丁丑（23時の日付切替では戊寅も候補）、時柱 不明。これと異なる場合は、入力・流派・実行環境を確認し、推測で進めないでください。

## この版のできること

- 年柱・月柱・日柱・時柱、蔵干、通変星、十二運、空亡、五行の個数、大運を規則で算出
- 立春・節入り、23時台の日付切り替え、出生時刻が不明または曖昧な場合の候補提示
- 伝統的な見立てを参考にした振り返りの問い
- 本人が望み、同意した場合のみ、記録の保存と本人確認型の自己像

姓名判断、相性分析、真太陽時、画像アバター、ブラウザ版はまだ実装していません。

## 個人情報について

計算スクリプトはネットワーク通信を行いません。既定では保存しません。AIサービスのチャットに入力した内容や、そのAIが読み込んだ結果はサービス提供者へ渡るため、必要な部分だけ共有してください。本人以外の出生情報は受け付けません。記録を希望する場合は事前に保存先と同意の範囲を確認してください。保存ファイルはこの版では暗号化されません。

## 計算精度と解釈の限界

開発版の57件の自動テストが合格しました。節入りの計算を公式の暦・天文資料と照合しています。ただし、性格や将来を予測できることを検証したものではありません。健康・医療・重大な意思決定の判断には利用しないでください。[暦の仕様](references/calendar.md)・[プライバシー](references/privacy.md)

## 改善案

GitHubでの改善提案を歓迎します。出生情報、命式、第三者の個人情報、AIの非公開の会話内容は投稿しないでください。バグ報告には架空のデータを使ってください。

## クレジット

節入りのテーブルは lunar-javascript 1.7.7（MIT License、Copyright (c) 2018 6tail）から生成しました。著作権・許諾表示は [assets/lunar-javascript-LICENSE.txt](assets/lunar-javascript-LICENSE.txt) にあります。国立天文台、香港天文台、NASA JPLの資料は計算の照合用に参照し、元の検証用データはこの配布物に同梱していません。

## ライセンス

Distimerge v0.3.0は[MITライセンス](LICENSE)で公開します。無料で利用・改変・再配布（商用利用を含む）できます。著作権と許諾表示を残してください。第三者の暦テーブルには個別のMIT許諾表示があります。このライセンスはDistimergeフォルダに適用され、リポジトリ全体のライセンスを変更しません。
