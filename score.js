export const ROUNDS = 10;

// 장당 보너스 점수. 키 순서가 입력창 표시 순서.
export const BONUS = {
  old: { pirateBySK: 30, skByMermaid: 50 },
  new: { fourteen: 10, black14: 20, mermaidByPirate: 20, pirateBySK: 30, skByMermaid: 40, loot: 20 },
};

export const BONUS_LABEL = {
  fourteen: '일반 14',
  black14: '검정 14',
  mermaidByPirate: '해적으로 인어',
  pirateBySK: '스컬킹으로 해적',
  skByMermaid: '인어로 스컬킹',
  loot: '전리품 동맹',
};

// entry: { bid, won, bonus: {키: 장수}, adjust }. 예측·획득이 비었으면 null.
// 보너스는 예측을 맞혔을 때만, 직접 조정은 항상 더한다.
export function roundScore(entry, round, version) {
  if (!entry || entry.bid == null || entry.won == null) return null;
  const { bid, won } = entry;
  const adjust = entry.adjust || 0;
  if (bid !== won) return (bid === 0 ? -round * 10 : -Math.abs(bid - won) * 10) + adjust;
  let bonus = 0;
  for (const [key, pts] of Object.entries(BONUS[version])) bonus += (entry.bonus?.[key] || 0) * pts;
  return (bid === 0 ? round * 10 : bid * 20) + bonus + adjust;
}

export function totals(game) {
  return game.players.map((_, p) =>
    game.rounds.reduce((sum, r, i) => sum + (roundScore(r[p], i + 1, game.version) || 0), 0));
}

// 동점은 같은 순위
export function ranks(scores) {
  return scores.map(s => 1 + scores.filter(o => o > s).length);
}
