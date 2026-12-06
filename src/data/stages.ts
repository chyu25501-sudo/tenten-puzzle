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
    grid: [
      ['.', 8, '.', '.'],
      [1, '_', '_', 4],
      ['.', '.', 7, '.'],
    ],
    tiles: [2, 3],
  },
  {
    id: 'w1-2',
    worldId: 'world-1',
    stageNumber: 2,
    title: 'ステージ 2',
    grid: [
      ['.', '_', '.'],
      ['_', '_', '.'],
      ['.', '_', 8],
    ],
    tiles: [2, 3, 5, 5],
  },
  {
    id: 'w1-3',
    worldId: 'world-1',
    stageNumber: 3,
    title: 'ステージ 3',
    grid: [
      ['.', '_', '.', 9],
      [3, '_', '_', '_'],
      ['.', 2, '.', '.'],
    ],
    tiles: [1, 2, 4, 6],
  },
  {
    id: 'w1-4',
    worldId: 'world-1',
    stageNumber: 4,
    title: 'ステージ 4',
    grid: [
      ['.', '_', '.'],
      ['_', '_', '.'],
      ['.', '_', '_'],
    ],
    tiles: [3, 3, 4, 7, 7],
  },
  {
    id: 'w1-5',
    worldId: 'world-1',
    stageNumber: 5,
    title: 'ステージ 5',
    grid: [
      ['_', '_', '_'],
      ['_', 2, '_'],
      ['_', 7, '.'],
    ],
    tiles: [1, 2, 3, 4, 5, 6],
  },
  {
    id: 'w1-6',
    worldId: 'world-1',
    stageNumber: 6,
    title: 'ステージ 6',
    grid: [
      ['.', '_', 4, '.'],
      ['.', '_', '.', '.'],
      ['_', '_', '_', '.'],
      ['.', '.', '_', '_'],
      ['.', '_', 3, '.'],
    ],
    tiles: [1, 2, 3, 4, 5, 6, 7, 8],
  },
  {
    id: 'w1-7',
    worldId: 'world-1',
    stageNumber: 7,
    title: 'ステージ 7',
    grid: [
      ['_', '_', '_', '.', '_', '_', '_'],
      [4, '.', 6, '_', 4, '.', 7],
    ],
    tiles: [0, 0, 1, 3, 4, 6, 6],
  },
];

/** IDからステージ定義を取得するためのマップ */
export const STAGE_MAP: ReadonlyMap<string, StageDefinition> = new Map(
  STAGES.map((stage) => [stage.id, stage]),
);
