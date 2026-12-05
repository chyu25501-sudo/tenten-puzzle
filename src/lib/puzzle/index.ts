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
export { formatStageCode, parseTileNumbersInput } from './stageCodeFormatter';
export {
  formatUnsolvableStagesMessage,
  verifyAllStages,
  type StagesVerificationSummary,
  type StageVerificationReport,
} from './verifyStages';
export {
  buildWorldEdges,
  buildWorldMapHref,
  findWorldIdForStage,
  getStageNodeStatus,
  isStageUnlockedInWorlds,
  resolveActiveWorld,
  type StageNodeStatus,
  type WorldConnectionEdge,
} from './worldProgress';
export {
  formatWorldCode,
  snapPercent,
  toggleUnlockEdge,
  wouldCreateCycle,
  type ToggleEdgeResult,
} from './worldCodeFormatter';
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
