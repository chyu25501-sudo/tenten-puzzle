import type { CellInput, SpecialCell, SpecialTile, TileInput } from '@/types/puzzle';

/** 盤面上のセル座標（0始まり） */
export interface CellCoord {
  readonly row: number;
  readonly col: number;
}

/** ラインの方向 */
export type LineDirection = 'horizontal' | 'vertical';

/** 壁（'.'）で区切られた長さ2以上の連続ライン */
export interface LineSegment {
  readonly direction: LineDirection;
  readonly cells: readonly CellCoord[];
}

/**
 * 空きマスへのタイル配置マップ
 * キーは `toCellKey(row, col)`（例: `"1,2"`）
 */
export type TilePlacementMap = Readonly<Record<string, TileInput | undefined>>;

/** ソルバーが返す数値配置マップ */
export type NumericPlacementMap = Readonly<Record<string, number>>;

/** 1ラインごとの合計評価結果 */
export interface LineEvaluation {
  readonly segment: LineSegment;
  /** 現在そのラインに入っている数値の算術和 */
  readonly sum: number;
  /** ライン内のすべてのマスに数値が確定しているか */
  readonly isComplete: boolean;
  /** 全マス確定かつ合計が目標値と一致しているか */
  readonly isValid: boolean;
}

/** 盤面の正誤判定結果 */
export interface ValidationResult {
  /** クリア条件をすべて満たしているか */
  readonly isCorrect: boolean;
  /** 判定に用いた目標合計値 */
  readonly targetSum: number;
  /** 盤面上の空きマスがすべて埋まっているか */
  readonly allEmptyCellsFilled: boolean;
  /** 壁・固定マス・盤面外など不正な位置への配置があるか */
  readonly hasInvalidPlacement: boolean;
  /** タイルリストを過不足なく使い切っているか */
  readonly tilesUsedExactly: boolean;
  /** 抽出されたすべての対象ラインの合計が目標値と一致しているか */
  readonly allLinesValid: boolean;
  /** 対象ラインごとの詳細評価結果 */
  readonly lineEvaluations: readonly LineEvaluation[];
}

/** 自動ソルバーのオプション */
export interface SolveOptions {
  /** 目標合計値（デフォルト: 10） */
  readonly targetSum?: number;
  /** 解の探索上限（未指定時は全通りを探索） */
  readonly maxSolutions?: number;
  /** 返却する solutions 配列の最大保持件数（未指定時は見つかった全解を保持） */
  readonly collectSolutionsLimit?: number;
}

/** 自動ソルバーの探索結果 */
export interface SolveResult {
  /** 解が1つ以上存在するか */
  readonly hasSolution: boolean;
  /** 見つかった解の総数 */
  readonly solutionCount: number;
  /** 解がちょうど1通り（唯一解）か */
  readonly isUnique: boolean;
  /** 見つかった配置解の一覧 */
  readonly solutions: readonly NumericPlacementMap[];
  /** maxSolutions に達して探索を途中で打ち切ったか */
  readonly truncated: boolean;
}

/** デフォルトの目標合計値 */
export const DEFAULT_TARGET_SUM = 10;

export type { CellInput, SpecialCell, SpecialTile, TileInput };
