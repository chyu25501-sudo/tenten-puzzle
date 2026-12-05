import type { WorldDefinition } from '@/types/puzzle';

/**
 * ワールドマップ配置・解放条件データ定義
 *
 * 各ノードでは、ワールドマップ上の相対座標（x, y: 0〜100 の%指定）と
 * 前提クリア条件（unlockAfter）のみを定義する。
 */
export const WORLDS: readonly WorldDefinition[] = [
  {
    id: 'world-1',
    name: 'ワールド 1',
    nodes: [
      {
        stageId: 'w1-1',
        x: 10,
        y: 45,
        unlockAfter: [],
      },
      {
        stageId: 'w1-2',
        x: 25,
        y: 45,
        unlockAfter: ['w1-1'],
      },
      {
        stageId: 'w1-3',
        x: 40,
        y: 45,
        unlockAfter: ['w1-2'],
      },
      {
        stageId: 'w1-4',
        x: 60,
        y: 45,
        unlockAfter: ['w1-3'],
      },
      {
        stageId: 'w1-5',
        x: 75,
        y: 45,
        unlockAfter: ['w1-4'],
      },
      {
        stageId: 'w1-6',
        x: 90,
        y: 45,
        unlockAfter: ['w1-5'],
      },
    ],
  },
];
