export {
  getFixedCellNumber,
  getTileNumber,
  isEmptyCell,
  isSpecialCell,
  isSpecialTile,
  isWallCell,
  normalizeNumber,
  parseCellKey,
  serializeTileKey,
  toCellKey,
} from './cells';
export { extractSegments } from './segments';
export {
  buildPlacementMap,
  createInitialGameState,
  createTileInstances,
  evaluateGameState,
  getUsedTileIdSet,
  puzzleGameReducer,
  type PlacedTileIdMap,
  type PuzzleGameAction,
  type PuzzleGameState,
  type TileInstance,
} from './gameState';
export { solvePuzzle, solveStage } from './solver';
export {
  DEFAULT_TARGET_SUM,
  type CellCoord,
  type LineDirection,
  type LineEvaluation,
  type LineSegment,
  type NumericPlacementMap,
  type SolveOptions,
  type SolveResult,
  type TilePlacementMap,
  type ValidationResult,
} from './types';
export { checkSolution, evaluateLines, validateTileUsage } from './validator';
