import type { StageDefinition } from '@/types/puzzle';

/**
 * ステージ問題データ定義
 *
 * 盤面（grid）の記述ルール:
 * - '.'    : 壁（マスなし／ライン区切り）
 * - '_'    : 空きマス（プレイヤーが数字タイルを配置する場所）
 * - 数値   : 初期配置の固定数字（2桁以上の整数や負の数もそのまま記述可能）
 * - Object : 将来の特殊マス（SpecialCell）
 *
 * タイル（tiles）の記述ルール:
 * - 数値（正負・複数桁）または将来の特殊タイル（SpecialTile）を配列で記述する。
 */
export const STAGES: readonly StageDefinition[] = [
  {
    id: 'w1-1',
    worldId: 'world-1',
    stageNumber: 1,
    title: 'ステージ 1',
    targetSum: 10,
    grid: [
      [2, '_', 5],
    ],
    tiles: [3],
  },
  {
    id: 'w1-2',
    worldId: 'world-1',
    stageNumber: 2,
    title: 'ステージ 2',
    targetSum: 10,
    grid: [
      ['.', 4, '.'],
      [2, '_', '_'],
      ['.', '_', '.'],
    ],
    tiles: [1, 3, 5],
  },
  {
    id: 'w1-3',
    worldId: 'world-1',
    stageNumber: 3,
    title: 'ステージ 3',
    targetSum: 10,
    grid: [
      [12, '_', '.'],
      ['.', '_', 15],
      ['.', '_', '.'],
    ],
    tiles: [-5, -2, 17],
  },
];

/** IDからステージ定義を取得するためのマップ */
export const STAGE_MAP: ReadonlyMap<string, StageDefinition> = new Map(
  STAGES.map((stage) => [stage.id, stage]),
);
