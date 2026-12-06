import { describe, expect, it } from 'vitest';
import { STAGE_MAP, STAGES } from '@/data/stages';
import { WORLDS } from '@/data/worlds';
import type { CellInput, TileInput } from '@/types/puzzle';

describe('ステージ・ワールドのデータ定義', () => {
  it('ステージIDが一意であり、盤面が有効な矩形の2次元配列である', () => {
    const ids = new Set<string>();

    for (const stage of STAGES) {
      expect(ids.has(stage.id)).toBe(false);
      ids.add(stage.id);

      expect(stage.grid.length).toBeGreaterThan(0);
      const colCount = stage.grid[0].length;
      expect(colCount).toBeGreaterThan(0);

      for (const row of stage.grid) {
        expect(row.length).toBe(colCount);
      }

      const emptyCellCount = stage.grid
        .flat()
        .filter((cell) => cell === '_').length;
      expect(stage.tiles.length).toBeGreaterThanOrEqual(emptyCellCount);
    }
  });

  it('ワールド定義のノードが実在するステージを参照し、座標が0〜100%の範囲内である', () => {
    for (const world of WORLDS) {
      const nodeIds = new Set<string>();

      for (const node of world.nodes) {
        expect(STAGE_MAP.has(node.stageId)).toBe(true);
        expect(nodeIds.has(node.stageId)).toBe(false);
        nodeIds.add(node.stageId);

        expect(node.x).toBeGreaterThanOrEqual(0);
        expect(node.x).toBeLessThanOrEqual(100);
        expect(node.y).toBeGreaterThanOrEqual(0);
        expect(node.y).toBeLessThanOrEqual(100);

        for (const prereqId of node.unlockAfter) {
          expect(STAGE_MAP.has(prereqId)).toBe(true);
          expect(prereqId).not.toBe(node.stageId);
        }
      }
    }
  });

  it('2桁以上の整数・負の数・将来の特殊オブジェクトをCellInputとTileInputで表現できる', () => {
    const sampleGrid: CellInput[][] = [
      ['.', '_', 11, -5, { kind: 'custom', value: 2, params: { multiplier: 2 } }],
    ];
    const sampleTiles: TileInput[] = [
      12,
      -3,
      { kind: 'custom', label: '?', params: { wildcard: true } },
    ];

    expect(sampleGrid[0]).toHaveLength(5);
    expect(sampleTiles).toHaveLength(3);
  });
});
