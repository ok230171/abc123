# プロンプト：基盤・共通システムの実装

## 目的
Phaser.jsプロジェクトの初期設定と、ゲーム全体で共通利用する状態管理（グローバルステート）およびマスターデータ構造を構築する。

## 前提条件
- Vite + TypeScript環境は構築済み。
- Phaserの初期化（`main.ts`）は完了している。

## 実装仕様
1. **シーン構成の土台**
   - 以下の空のシーンクラスを作成し、`main.ts`に登録してください。
     - `PreloadScene`（アセット読み込み）
     - `TitleScene`（タイトル画面）
     - `MainScene`（ダッシュボード）
     - `MinigameScene`（分別）
     - `IncineratorScene`（焼却）
     - `CraftScene`（掲示板・納品）
     - `DismantleScene`（家電分解）
     - `ResultScene`（リザルト）
2. **グローバルステート管理（GameState）**
   - シーン間で共有するデータクラス（またはRegistry）を実装してください。
   - 保持するデータ：
     - `mode`: '4turn' | '12turn'
     - `currentTurn`: number (1〜)
     - `score`: number (環境度スコア)
     - `inventory`: { [itemId: string]: number } (各資源・アイテムの所持数)
3. **マスターデータ定義**
   - ゲームに登場するゴミ・資源・リサイクル製品のデータ構造（ID、名前、カテゴリ、画像キーなど）をJSONまたはTypeScriptの定数として定義してください。

## 期待する成果物
- 各シーンの雛形（`.ts`ファイル群）
- グローバル状態を管理するモジュールまたはPhaser Registryの設定コード
- マスターデータの定義ファイル
