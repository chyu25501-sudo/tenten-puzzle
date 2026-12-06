import { describe, expect, it } from 'vitest';
import { hasValidLineSumInRange, isValidLineSum } from './sumRule';

describe('isValidLineSum', () => {
  it('下2桁が10となる正負の整数をすべて正解と判定する', () => {
    expect(isValidLineSum(10)).toBe(true);
    expect(isValidLineSum(110)).toBe(true);
    expect(isValidLineSum(210)).toBe(true);
    expect(isValidLineSum(1010)).toBe(true);
    expect(isValidLineSum(-10)).toBe(true);
    expect(isValidLineSum(-110)).toBe(true);
    expect(isValidLineSum(-210)).toBe(true);
    expect(isValidLineSum(-1010)).toBe(true);
  });

  it('下2桁が10でない整数や小数を不正解と判定する', () => {
    expect(isValidLineSum(0)).toBe(false);
    expect(isValidLineSum(9)).toBe(false);
    expect(isValidLineSum(11)).toBe(false);
    expect(isValidLineSum(100)).toBe(false);
    expect(isValidLineSum(109)).toBe(false);
    expect(isValidLineSum(111)).toBe(false);
    expect(isValidLineSum(-9)).toBe(false);
    expect(isValidLineSum(-90)).toBe(false);
    expect(isValidLineSum(-100)).toBe(false);
    expect(isValidLineSum(-109)).toBe(false);
    expect(isValidLineSum(10.5)).toBe(false);
  });
});

describe('hasValidLineSumInRange', () => {
  it('閉区間内に下2桁が10の整数が含まれるかを厳密に判定する', () => {
    expect(hasValidLineSumInRange(10, 10)).toBe(true);
    expect(hasValidLineSumInRange(11, 109)).toBe(false);
    expect(hasValidLineSumInRange(11, 110)).toBe(true);
    expect(hasValidLineSumInRange(-110, -110)).toBe(true);
    expect(hasValidLineSumInRange(-109, -11)).toBe(false);
    expect(hasValidLineSumInRange(-10, 9)).toBe(true);
    expect(hasValidLineSumInRange(-9, 9)).toBe(false);
    expect(hasValidLineSumInRange(-90, -90)).toBe(false);
    expect(hasValidLineSumInRange(100, 50)).toBe(false);
    expect(hasValidLineSumInRange(12, 112)).toBe(true);
  });
});
