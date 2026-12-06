import type { CellInput, StageDefinition, TileInput } from '@/types/puzzle';
import { isEmptyCell, parseCellKey, toCellKey } from './cells';
import {
  collapseParadoxBoard,
  collectSegmentCellKeys,
  countNonWallCells,
  findParadoxSegments,
  type TrackedBoardCell,
} from './paradox';
import type { TilePlacementMap, ValidationResult } from './types';
import { checkSolution } from './validator';

/** トレイ上の各タイルを一意に識別するインスタンス */
export interface TileInstance {
  readonly id: string;
  readonly index: number;
  readonly value: TileInput;
}

/** 盤面セルキー -> 配置済みタイルID のマップ */
export type PlacedTileIdMap = Readonly<Record<string, string>>;

/** Undo 復元用の盤面スナップショット */
export interface BoardSnapshot {
  readonly grid: CellInput[][];
  readonly placedTileIds: PlacedTileIdMap;
  readonly consumedTileIds: readonly string[];
  readonly paradoxOccurred: boolean;
}

/** プレイ画面の状態 */
export interface PuzzleGameState {
  readonly stage: StageDefinition;
  /** パラドックスによる変形を反映した現在の盤面 */
  readonly currentGrid: CellInput[][];
  readonly tileInstances: readonly TileInstance[];
  readonly placedTileIds: PlacedTileIdMap;
  /** パラドックスで盤面とともに消滅し、リストに戻らないタイルID一覧 */
  readonly consumedTileIds: readonly string[];
  /** パラドックスが1回以上発生したか */
  readonly paradoxOccurred: boolean;
  /** 赤く光って消滅演出中のパラドックス対象セルキー一覧 */
  readonly pendingParadoxCellKeys: readonly string[];
  readonly history: readonly BoardSnapshot[];
  readonly selectedTileId: string | null;
  readonly isClearModalOpen: boolean;
  readonly hasShownClearModal: boolean;
}

export type PuzzleGameAction =
  | { readonly type: 'SELECT_TILE'; readonly tileId: string | null }
  | { readonly type: 'PLACE_TILE'; readonly cellKey: string; readonly tileId: string }
  | { readonly type: 'TAP_CELL'; readonly cellKey: string }
  | { readonly type: 'REMOVE_FROM_CELL'; readonly cellKey: string }
  | { readonly type: 'MOVE_CELL_TILE'; readonly fromCellKey: string; readonly toCellKey: string }
  | { readonly type: 'RESOLVE_PARADOX' }
  | { readonly type: 'UNDO' }
  | { readonly type: 'RESET' }
  | { readonly type: 'CLOSE_CLEAR_MODAL' }
  | { readonly type: 'OPEN_CLEAR_MODAL' }
  | { readonly type: 'LOAD_STAGE'; readonly stage: StageDefinition };

function cloneGrid(grid: readonly (readonly CellInput[])[]): CellInput[][] {
  return grid.map((row) => [...row]);
}

/** ステージ定義からタイルインスタンス一覧を生成する */
export function createTileInstances(stage: StageDefinition): TileInstance[] {
  return stage.tiles.map((value, index) => ({
    id: `tile-${index}`,
    index,
    value,
  }));
}

/** 指定セルキーが現在の盤面上の空きマス（'_'）かどうか判定する */
function isGridEmptyCell(
  grid: readonly (readonly CellInput[])[],
  cellKey: string,
): boolean {
  const coord = parseCellKey(cellKey);
  if (coord === null) {
    return false;
  }
  const row = grid[coord.row];
  if (!row || coord.col >= row.length) {
    return false;
  }
  return isEmptyCell(row[coord.col]);
}

/** 配置済みタイルIDマップから、正誤判定用の TilePlacementMap へ変換する */
export function buildPlacementMap(
  tileInstances: readonly TileInstance[],
  placedTileIds: PlacedTileIdMap,
): TilePlacementMap {
  const tileById = new Map(tileInstances.map((tile) => [tile.id, tile.value]));
  const result: Record<string, TileInput> = {};

  for (const [cellKey, tileId] of Object.entries(placedTileIds)) {
    const value = tileById.get(tileId);
    if (value !== undefined) {
      result[cellKey] = value;
    }
  }

  return result;
}

/** 現在のゲーム状態に対する正誤判定結果を計算する */
export function evaluateGameState(state: PuzzleGameState): ValidationResult {
  const placementMap = buildPlacementMap(state.tileInstances, state.placedTileIds);
  const consumedSet = new Set(state.consumedTileIds);
  const availableTiles = state.tileInstances
    .filter((tile) => !consumedSet.has(tile.id))
    .map((tile) => tile.value);

  return checkSolution(state.currentGrid, availableTiles, placementMap);
}

/** パラドックスによる盤面全消滅クリアを満たしているか判定する */
export function isParadoxVanishCleared(state: PuzzleGameState): boolean {
  return (
    state.paradoxOccurred &&
    state.pendingParadoxCellKeys.length === 0 &&
    countNonWallCells(state.currentGrid) === 0
  );
}

/** 通常クリアまたはパラドックス全消滅クリアを満たしているか判定する */
export function isGameStateCleared(state: PuzzleGameState): boolean {
  if (state.pendingParadoxCellKeys.length > 0) {
    return false;
  }
  if (isParadoxVanishCleared(state)) {
    return true;
  }
  const validation = evaluateGameState(state);
  return validation.allEmptyCellsFilled && validation.isCorrect;
}

/** 使用済み（盤面に配置中、またはパラドックスで消滅済み）のタイルID集合を返す */
export function getUsedTileIdSet(
  placedTileIds: PlacedTileIdMap,
  consumedTileIds: readonly string[] = [],
): Set<string> {
  return new Set([...Object.values(placedTileIds), ...consumedTileIds]);
}

/** 初期ゲーム状態を作成する */
export function createInitialGameState(stage: StageDefinition): PuzzleGameState {
  const initialGrid = cloneGrid(stage.grid);
  const initialParadoxSegments = findParadoxSegments(initialGrid, {});

  return {
    stage,
    currentGrid: initialGrid,
    tileInstances: createTileInstances(stage),
    placedTileIds: {},
    consumedTileIds: [],
    paradoxOccurred: false,
    pendingParadoxCellKeys: collectSegmentCellKeys(initialParadoxSegments),
    history: [],
    selectedTileId: null,
    isClearModalOpen: false,
    hasShownClearModal: false,
  };
}

function commitPlacementChange(
  state: PuzzleGameState,
  nextPlacedTileIds: PlacedTileIdMap,
): PuzzleGameState {
  const snapshot: BoardSnapshot = {
    grid: cloneGrid(state.currentGrid),
    placedTileIds: state.placedTileIds,
    consumedTileIds: state.consumedTileIds,
    paradoxOccurred: state.paradoxOccurred,
  };

  const placementMap = buildPlacementMap(state.tileInstances, nextPlacedTileIds);
  const paradoxSegments = findParadoxSegments(state.currentGrid, placementMap);

  return {
    ...state,
    placedTileIds: nextPlacedTileIds,
    pendingParadoxCellKeys: collectSegmentCellKeys(paradoxSegments),
    history: [...state.history, snapshot],
    selectedTileId: null,
    isClearModalOpen: false,
    hasShownClearModal: false,
  };
}

function resolveParadoxState(state: PuzzleGameState): PuzzleGameState {
  const placementMap = buildPlacementMap(state.tileInstances, state.placedTileIds);
  const paradoxSegments = findParadoxSegments(state.currentGrid, placementMap);

  if (paradoxSegments.length === 0) {
    return {
      ...state,
      pendingParadoxCellKeys: [],
    };
  }

  interface CellMeta {
    readonly placedTileId?: string;
  }

  const trackedBoard: TrackedBoardCell<CellMeta>[][] = state.currentGrid.map(
    (row, r) =>
      row.map((cell, c) => {
        const key = toCellKey(r, c);
        return {
          cell,
          meta: { placedTileId: state.placedTileIds[key] },
        };
      }),
  );

  const { board: collapsedBoard, removedMetas } = collapseParadoxBoard(
    trackedBoard,
    paradoxSegments,
    (): CellMeta => ({}),
  );

  const nextConsumed = new Set(state.consumedTileIds);
  for (const meta of removedMetas) {
    if (meta.placedTileId !== undefined) {
      nextConsumed.add(meta.placedTileId);
    }
  }

  const nextGrid: CellInput[][] = collapsedBoard.map((row) =>
    row.map((item) => item.cell),
  );
  const nextPlacedTileIds: Record<string, string> = {};

  for (let r = 0; r < collapsedBoard.length; r++) {
    for (let c = 0; c < collapsedBoard[r].length; c++) {
      const tileId = collapsedBoard[r][c].meta.placedTileId;
      if (tileId !== undefined) {
        nextPlacedTileIds[toCellKey(r, c)] = tileId;
      }
    }
  }

  // 圧縮後の盤面で連鎖パラドックスが発生しているか再判定
  const nextPlacementMap = buildPlacementMap(state.tileInstances, nextPlacedTileIds);
  const nextParadoxSegments = findParadoxSegments(nextGrid, nextPlacementMap);

  return {
    ...state,
    currentGrid: nextGrid,
    placedTileIds: nextPlacedTileIds,
    consumedTileIds: Array.from(nextConsumed),
    paradoxOccurred: true,
    pendingParadoxCellKeys: collectSegmentCellKeys(nextParadoxSegments),
    selectedTileId: null,
    isClearModalOpen: false,
    hasShownClearModal: false,
  };
}

/** プレイ画面の状態遷移リデューサー */
export function puzzleGameReducer(
  state: PuzzleGameState,
  action: PuzzleGameAction,
): PuzzleGameState {
  switch (action.type) {
    case 'LOAD_STAGE':
      return createInitialGameState(action.stage);

    case 'RESOLVE_PARADOX':
      return resolveParadoxState(state);

    case 'SELECT_TILE': {
      if (state.pendingParadoxCellKeys.length > 0) {
        return state;
      }
      if (action.tileId === null) {
        return { ...state, selectedTileId: null };
      }
      const usedTileIds = getUsedTileIdSet(
        state.placedTileIds,
        state.consumedTileIds,
      );
      if (usedTileIds.has(action.tileId)) {
        return state;
      }
      const exists = state.tileInstances.some((tile) => tile.id === action.tileId);
      if (!exists) {
        return state;
      }
      return {
        ...state,
        selectedTileId: state.selectedTileId === action.tileId ? null : action.tileId,
      };
    }

    case 'PLACE_TILE': {
      if (state.pendingParadoxCellKeys.length > 0) {
        return state;
      }
      const { cellKey, tileId } = action;
      if (!isGridEmptyCell(state.currentGrid, cellKey)) {
        return state;
      }
      if (state.consumedTileIds.includes(tileId)) {
        return state;
      }
      const exists = state.tileInstances.some((tile) => tile.id === tileId);
      if (!exists) {
        return state;
      }

      if (state.placedTileIds[cellKey] === tileId) {
        return { ...state, selectedTileId: null };
      }

      const nextPlaced: Record<string, string> = { ...state.placedTileIds };

      for (const [existingKey, existingTileId] of Object.entries(nextPlaced)) {
        if (existingTileId === tileId) {
          delete nextPlaced[existingKey];
        }
      }

      nextPlaced[cellKey] = tileId;
      return commitPlacementChange(state, nextPlaced);
    }

    case 'TAP_CELL': {
      if (state.pendingParadoxCellKeys.length > 0) {
        return state;
      }
      const { cellKey } = action;
      if (!isGridEmptyCell(state.currentGrid, cellKey)) {
        return state;
      }

      if (state.selectedTileId !== null) {
        const nextPlaced: Record<string, string> = {
          ...state.placedTileIds,
          [cellKey]: state.selectedTileId,
        };
        return commitPlacementChange(state, nextPlaced);
      }

      if (state.placedTileIds[cellKey] !== undefined) {
        const nextPlaced: Record<string, string> = { ...state.placedTileIds };
        delete nextPlaced[cellKey];
        return commitPlacementChange(state, nextPlaced);
      }

      return state;
    }

    case 'REMOVE_FROM_CELL': {
      if (state.pendingParadoxCellKeys.length > 0) {
        return state;
      }
      const { cellKey } = action;
      if (state.placedTileIds[cellKey] === undefined) {
        return state;
      }
      const nextPlaced: Record<string, string> = { ...state.placedTileIds };
      delete nextPlaced[cellKey];
      return commitPlacementChange(state, nextPlaced);
    }

    case 'MOVE_CELL_TILE': {
      if (state.pendingParadoxCellKeys.length > 0) {
        return state;
      }
      const { fromCellKey, toCellKey } = action;
      if (fromCellKey === toCellKey) {
        return state;
      }
      if (!isGridEmptyCell(state.currentGrid, toCellKey)) {
        return state;
      }
      const movingTileId = state.placedTileIds[fromCellKey];
      if (movingTileId === undefined) {
        return state;
      }

      const nextPlaced: Record<string, string> = { ...state.placedTileIds };
      const targetTileId = nextPlaced[toCellKey];

      nextPlaced[toCellKey] = movingTileId;
      if (targetTileId !== undefined) {
        nextPlaced[fromCellKey] = targetTileId;
      } else {
        delete nextPlaced[fromCellKey];
      }

      return commitPlacementChange(state, nextPlaced);
    }

    case 'UNDO': {
      if (state.history.length === 0) {
        return state;
      }
      const previous = state.history[state.history.length - 1];
      return {
        ...state,
        currentGrid: cloneGrid(previous.grid),
        placedTileIds: previous.placedTileIds,
        consumedTileIds: previous.consumedTileIds,
        paradoxOccurred: previous.paradoxOccurred,
        pendingParadoxCellKeys: [],
        history: state.history.slice(0, -1),
        selectedTileId: null,
        isClearModalOpen: false,
        hasShownClearModal: false,
      };
    }

    case 'RESET': {
      const hasAnyChanges =
        Object.keys(state.placedTileIds).length > 0 ||
        state.consumedTileIds.length > 0 ||
        state.paradoxOccurred ||
        state.selectedTileId !== null ||
        state.pendingParadoxCellKeys.length > 0;
      if (!hasAnyChanges) {
        return state;
      }
      return createInitialGameState(state.stage);
    }

    case 'CLOSE_CLEAR_MODAL':
      return {
        ...state,
        isClearModalOpen: false,
        hasShownClearModal: true,
      };

    case 'OPEN_CLEAR_MODAL': {
      if (!isGameStateCleared(state)) {
        return state;
      }
      return {
        ...state,
        isClearModalOpen: true,
        hasShownClearModal: true,
      };
    }
  }
}

/** 盤面のセル座標からキーを取得するための再エクスポート */
export { toCellKey };
