/**
 * 将来の特殊マス拡張用オブジェクト型
 * 必要に応じて kind のユニオン型を拡張して利用する。
 */
export interface SpecialCell {
  readonly kind: 'custom';
  /** 初期配置の数値（必要な場合） */
  readonly value?: number;
  /** 特殊ルール用の追加パラメータ */
  readonly params?: Readonly<Record<string, string | number | boolean>>;
}

/**
 * 盤面上の1マスを表す入力型
 * - `'.'` : 壁（ラインを区切る配置不可マス）
 * - `'_'` : タイルを配置できる空きマス
 * - `number` : 初期配置の固定数字（2桁以上の整数・負の数を含む）
 * - `SpecialCell` : 将来の特殊マスオブジェクト
 */
export type CellInput = '.' | '_' | number | SpecialCell;

/**
 * 将来の特殊タイル拡張用オブジェクト型
 * 必要に応じて kind のユニオン型を拡張して利用する。
 */
export interface SpecialTile {
  readonly kind: 'custom';
  readonly value?: number;
  readonly label?: string;
  readonly params?: Readonly<Record<string, string | number | boolean>>;
}

/**
 * 数字リスト上の1タイルを表す入力型
 * - `number` : 通常の数字タイル（2桁以上の整数・負の数を含む）
 * - `SpecialTile` : 将来の特殊タイルオブジェクト
 */
export type TileInput = number | SpecialTile;

/** 1ステージの問題データ定義（ルール推測を妨げない最小限の情報のみを保持） */
export interface StageDefinition {
  /** ステージ一意ID（例: 'w1-1'） */
  readonly id: string;
  /** 所属ワールドID（例: 'world-1'） */
  readonly worldId: string;
  /** ワールドマップ上に表示する番号・記号（例: 1, 'EX', '★'） */
  readonly stageNumber: number | string;
  /** ステージタイトル */
  readonly title: string;
  /** 各対象ラインの目標合計値（基本は 10） */
  readonly targetSum: number;
  /** 盤面データ（2次元配列） */
  readonly grid: CellInput[][];
  /** 使用可能な数字タイルリスト */
  readonly tiles: TileInput[];
}

/** ワールドマップ上のステージ配置ノード（座標と解放条件のみを保持） */
export interface WorldStageNode {
  /** 対象ステージID（StageDefinition.id を参照） */
  readonly stageId: string;
  /** ワールドマップ上のX座標（0〜100 の%指定） */
  readonly x: number;
  /** ワールドマップ上のY座標（0〜100 の%指定） */
  readonly y: number;
  /** 解放条件となる前提クリアステージID一覧（空配列なら初期解放） */
  readonly unlockAfter: string[];
}

/** ワールドマップ定義 */
export interface WorldDefinition {
  /** ワールド一意ID（例: 'world-1'） */
  readonly id: string;
  /** ワールド表示名（最小限の識別名） */
  readonly name: string;
  /** ワールド内のステージ配置ノード一覧 */
  readonly nodes: WorldStageNode[];
}
