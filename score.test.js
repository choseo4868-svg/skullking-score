import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roundScore, totals, ranks } from './score.js';

test('예측 1 이상 적중: 예측 × 20', () => {
  assert.equal(roundScore({ bid: 2, won: 2 }, 3, 'new'), 40);
});

test('예측 1 이상 실패: 차이 × -10, 보너스 무시', () => {
  assert.equal(roundScore({ bid: 3, won: 1, bonus: { black14: 1 } }, 5, 'new'), -20);
});

test('예측 0 적중/실패: 라운드 × ±10', () => {
  assert.equal(roundScore({ bid: 0, won: 0 }, 7, 'old'), 70);
  assert.equal(roundScore({ bid: 0, won: 2 }, 7, 'old'), -70);
});

test('버전별 보너스', () => {
  const e = { bid: 1, won: 1, bonus: { skByMermaid: 1, fourteen: 2 } };
  assert.equal(roundScore(e, 1, 'old'), 20 + 50);       // 구판엔 14 보너스 없음
  assert.equal(roundScore(e, 1, 'new'), 20 + 40 + 20);
});

test('직접 조정은 실패해도 더함', () => {
  assert.equal(roundScore({ bid: 1, won: 0, adjust: 10 }, 1, 'new'), 0);
});

test('미입력은 null, 합계에선 0', () => {
  assert.equal(roundScore({ bid: 1 }, 1, 'new'), null);
  const game = { version: 'new', players: ['a', 'b'], rounds: [[{ bid: 1, won: 1 }, {}], [{ bid: 0, won: 0 }, { bid: 1, won: 0 }]] };
  assert.deepEqual(totals(game), [20 + 20, -10]);
});

test('동점은 같은 순위', () => {
  assert.deepEqual(ranks([50, 80, 50, 10]), [2, 1, 2, 4]);
});
