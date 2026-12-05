import { describe, expect, it } from 'vitest';
import type { CellInput } from '@/types/puzzle';
import { extractSegments } from './segments';

describe('extractSegments', () => {
  it('壁（"."）で区切られた長さ2以上の縦・横ラインのみを抽出する', () => {
    const grid: CellInput[][] = [
      ['.', 4, '.'],
      [2, '_', '_'],
      ['.', '_', '.'],
    ];

    const segments = extractSegments(grid);

    expect(segments).toEqual([
      {
        direction: 'horizontal',
        cells: [
          { row: 1, col: 0 },
          { row: 1, col: 1 },
          { row: 1, col: 2 },
        ],
      },
      {
        direction: 'vertical',
        cells: [
          { row: 0, col: 1 },
          { row: 1, col: 1 },
          { row: 2, col: 1 },
        ],
      },
    ]);
  });

  it('同じ行・同じ列で壁により分断された複数の連続ラインを個別に抽出する', () => {
    const grid: CellInput[][] = [
      [12, '_', '.', -5, '_'],
      ['.', '_', '.', '_', '.'],
      ['.', '.', '.', '.', '.'],
      ['_', '_', '.', 1, '.'],
      ['_', '.', '.', 9, '.'],
    ];

    const segments = extractSegments(grid);

    expect(segments).toEqual([
      {
        direction: 'horizontal',
        cells: [
          { row: 0, col: 0 },
          { row: 0, col: 1 },
        ],
      },
      {
        direction: 'horizontal',
        cells: [
          { row: 0, col: 3 },
          { row: 0, col: 4 },
        ],
      },
      {
        direction: 'horizontal',
        cells: [
          { row: 3, col: 0 },
          { row: 3, col: 1 },
        ],
      },
      {
        direction: 'vertical',
        cells: [
          { row: 3, col: 0 },
          { row: 4, col: 0 },
        ],
      },
      {
        direction: 'vertical',
        cells: [
          { row: 0, col: 1 },
          { row: 1, col: 1 },
        ],
      },
      {
        direction: 'vertical',
        cells: [
          { row: 0, col: 3 },
          { row: 1, col: 3 },
        ],
      },
      {
        direction: 'vertical',
        cells: [
          { row: 3, col: 3 },
          { row: 4, col: 3 },
        ],
      },
    ]);
  });

  it('単発の1マス（飛び地）や壁のみの盤面では長さ1のマスを抽出しない', () => {
    const isolatedGrid: CellInput[][] = [
      ['_', '.', 10],
      ['.', -5, '.'],
      [11, '.', '_'],
    ];

    expect(extractSegments(isolatedGrid)).toEqual([]);
    expect(extractSegments([])).toEqual([]);
    expect(extractSegments([['.', '.'], ['.', '.']])).toEqual([]);
  });
});
