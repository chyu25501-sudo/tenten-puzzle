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
  /** 盤面上の空きマスがすべて埋まっているか */
  readonly allEmptyCellsFilled: boolean;
  /** 壁・固定マス・盤面外など不正な位置への配置があるか */
  readonly hasInvalidPlacement: boolean;
  /** 配置したタイルがすべてリストの所持枚数以内に収まっているか（余剰タイルは許容） */
  readonly tilesValid: boolean;
  /** 抽出されたすべての対象ラインの合計が条件（下2桁が10）を満たしているか */
  readonly allLinesValid: boolean;
  /** 対象ラインごとの詳細評価結果 */
  readonly lineEvaluations: readonly LineEvaluation[];
}

/** 自動ソルバーのオプション */
export interface SolveOptions {
  /** 解の探索上限（未指定時は全通りを探索） */
  readonly maxSolutions?: number;
  /** 返却する solutions 配列の最大保持件数（未指定時は見つかった全解を保持） */
  readonly collectSolutionsLimit?: number;
}

/** 個別解の詳細情報（パラドックス有無と発生ラインの元座標キーを保持） */
export interface SolutionDetail {
  /** 初期盤面の座標キー（"row,col"）に対する配置数値マップ */
  readonly placements: NumericPlacementMap;
  /** この解でパラドックスが発生するか */
  readonly usesParadox: boolean;
  /** パラドックスが発生するラインに含まれる初期盤面の座標キー一覧 */
  readonly paradoxCellKeys: readonly string[];
  /** パラドックスにより盤面が全消滅してクリアとなる解か */
  readonly isVanishClear: boolean;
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
  /** 見つかった解ごとの詳細情報一覧 */
  readonly solutionDetails: readonly SolutionDetail[];
  /** 見つかった解の中にパラドックスを使う解が含まれるか */
  readonly hasParadoxSolution: boolean;
  /** 解が存在し、かつすべての解がパラドックスを必要とするか */
  readonly requiresParadox: boolean;
  /** maxSolutions に達して探索を途中で打ち切ったか */
  readonly truncated: boolean;
}

export type { CellInput, SpecialCell, SpecialTile, TileInput };
