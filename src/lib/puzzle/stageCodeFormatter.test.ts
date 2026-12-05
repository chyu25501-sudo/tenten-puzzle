import { describe, expect, it } from 'vitest';
import type { StageDefinition } from '@/types/puzzle';
import { formatStageCode, parseTileNumbersInput } from './stageCodeFormatter';

describe('formatStageCode', () => {
  it('stages.ts 形式のコードリテラルを2桁・負の数を含めて正しく整形する', () => {
    const stage: StageDefinition = {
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
    };

    const code = formatStageCode(stage);

    expect(code).toBe(
      [
        '  {',
        "    id: 'w1-3',",
        "    worldId: 'world-1',",
        '    stageNumber: 3,',
        "    title: 'ステージ 3',",
        '    targetSum: 10,',
        '    grid: [',
        "      [12, '_', '.'],",
        "      ['.', '_', 15],",
        "      ['.', '_', '.'],",
        '    ],',
        '    tiles: [-5, -2, 17],',
        '  },',
      ].join('\n'),
    );
  });

  it('タイトル・ID・文字列stageNumber内のシングルクォートも含めて正しく整形する', () => {
    const stage: StageDefinition = {
      id: "w1-1'",
      worldId: 'world-1',
      stageNumber: 'EX',
      title: "テスト'タイトル",
      targetSum: 10,
      grid: [[2, '_', 5]],
      tiles: [3],
    };

    const code = formatStageCode(stage);
    expect(code).toContain("id: 'w1-1\\'',");
    expect(code).toContain("stageNumber: 'EX',");
    expect(code).toContain("title: 'テスト\\'タイトル',");
  });
});

describe('parseTileNumbersInput', () => {
  it('カンマ・空白・読点区切りの正負および複数桁整数をパースできる', () => {
    expect(parseTileNumbersInput('3')).toEqual([3]);
    expect(parseTileNumbersInput('-5, -2, 17')).toEqual([-5, -2, 17]);
    expect(parseTileNumbersInput('11 0 -0、+4')).toEqual([11, 0, 0, 4]);
    expect(parseTileNumbersInput('   ')).toEqual([]);
  });

  it('小数や非数値が含まれる場合は null を返す', () => {
    expect(parseTileNumbersInput('1.5')).toBeNull();
    expect(parseTileNumbersInput('1, abc, 3')).toBeNull();
    expect(parseTileNumbersInput('--5')).toBeNull();
  });
});
