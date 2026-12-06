/** ライン合計の判定に用いる下2桁の基準値 */
export const TARGET_LAST_TWO_DIGITS = 10;

/** 下2桁抽出の法 */
export const TARGET_MODULO = 100;

/**
 * ラインの合計値がクリア条件を満たすか判定する。
 * 10進表記の下2桁が「10」である整数（例: 10, 110, 210, -10, -110）を正解とする。
 */
export function isValidLineSum(sum: number): boolean {
  if (!Number.isInteger(sum)) {
    return false;
  }
  return Math.abs(sum) % TARGET_MODULO === TARGET_LAST_TWO_DIGITS;
}

/**
 * 正の領域（>= 10）において、閉区間 [minVal, maxVal] 内に
 * `n % 100 === 10` を満たす整数が存在するか O(1) で判定する。
 */
function hasPositiveTargetInRange(minVal: number, maxVal: number): boolean {
  if (minVal > maxVal || maxVal < TARGET_LAST_TWO_DIGITS) {
    return false;
  }
  const lo = Math.max(minVal, TARGET_LAST_TWO_DIGITS);
  const rem = lo % TARGET_MODULO;
  const firstCandidate =
    rem <= TARGET_LAST_TWO_DIGITS
      ? lo + (TARGET_LAST_TWO_DIGITS - rem)
      : lo + (TARGET_MODULO + TARGET_LAST_TWO_DIGITS - rem);
  return firstCandidate <= maxVal;
}

/**
 * 閉区間 [minSum, maxSum] 内に `isValidLineSum(s) === true` を満たす整数が存在するか
 * O(1) で厳密に判定する（自動ソルバーの枝刈り用）。
 */
export function hasValidLineSumInRange(
  minSum: number,
  maxSum: number,
): boolean {
  if (minSum > maxSum) {
    return false;
  }
  if (maxSum - minSum >= TARGET_MODULO) {
    return true;
  }
  return (
    hasPositiveTargetInRange(minSum, maxSum) ||
    hasPositiveTargetInRange(-maxSum, -minSum)
  );
}
