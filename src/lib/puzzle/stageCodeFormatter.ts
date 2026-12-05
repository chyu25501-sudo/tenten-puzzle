import type { CellInput, StageDefinition, TileInput } from '@/types/puzzle';

function escapeSingleQuoted(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function formatCellLiteral(cell: CellInput): string {
  if (cell === '.' || cell === '_') {
    return `'${cell}'`;
  }
  if (typeof cell === 'number') {
    return String(cell === 0 ? 0 : cell);
  }
  return JSON.stringify(cell);
}

function formatTileLiteral(tile: TileInput): string {
  if (typeof tile === 'number') {
    return String(tile === 0 ? 0 : tile);
  }
  return JSON.stringify(tile);
}

/**
 * StageDefinition を src/data/stages.ts にそのまま貼り付けられる TypeScript コードへ整形する。
 */
export function formatStageCode(stage: StageDefinition): string {
  const gridLines = stage.grid.map(
    (row) => `      [${row.map(formatCellLiteral).join(', ')}],`,
  );
  const tilesLine = stage.tiles.map(formatTileLiteral).join(', ');
  const stageNumberLiteral =
    typeof stage.stageNumber === 'number'
      ? String(stage.stageNumber)
      : `'${escapeSingleQuoted(stage.stageNumber)}'`;

  return [
    '  {',
    `    id: '${escapeSingleQuoted(stage.id)}',`,
    `    worldId: '${escapeSingleQuoted(stage.worldId)}',`,
    `    stageNumber: ${stageNumberLiteral},`,
    `    title: '${escapeSingleQuoted(stage.title)}',`,
    `    targetSum: ${stage.targetSum},`,
    '    grid: [',
    ...gridLines,
    '    ],',
    `    tiles: [${tilesLine}],`,
    '  },',
  ].join('\n');
}

/**
 * カンマまたは空白区切りの整数入力文字列（例: "-5, -2, 17"）を数値配列へパースする。
 * 不正なトークンが含まれる場合は null を返す。
 */
export function parseTileNumbersInput(input: string): number[] | null {
  const trimmed = input.trim();
  if (trimmed === '') {
    return [];
  }

  const tokens = trimmed.split(/[\s,、]+/).filter((token) => token.length > 0);
  const numbers: number[] = [];

  for (const token of tokens) {
    if (!/^[+-]?\d+$/.test(token)) {
      return null;
    }
    const parsed = Number(token);
    if (!Number.isSafeInteger(parsed)) {
      return null;
    }
    numbers.push(parsed === 0 ? 0 : parsed);
  }

  return numbers;
}
