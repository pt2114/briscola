import { newGame } from './briscola.js';

// Series metadata travels with the game, through ordinary saves and reconnects.
export function ensureSeries(game) {
  if (game.series) return game;
  return { ...game, series: { id: game.id, wins: [0, 0], round: 1, ties: 0, winnerIndex: null, scoredGameId: null } };
}
export function newSeriesGame(players, starter) {
  return ensureSeries(newGame(players, starter));
}
export function settleSeries(game) {
  const next = ensureSeries(game), series = next.series;
  if (!next.result || series.scoredGameId === next.id || series.winnerIndex !== null) return next;
  const wins = [...series.wins];
  if (!next.result.tie) wins[next.result.winnerIndex] += 1;
  return { ...next, series: { ...series, wins, ties: series.ties + (next.result.tie ? 1 : 0), scoredGameId: next.id, winnerIndex: wins[0] >= 2 ? 0 : wins[1] >= 2 ? 1 : null } };
}
export function nextSeriesGame(game) {
  const current = settleSeries(game);
  if (current.series.winnerIndex !== null) return newSeriesGame(current.players, 1 - current.startingPlayerIndex);
  // A deliberate mid-game redeal keeps earned wins. A tie replays the same round.
  const next = newGame(current.players, current.winner ? 1 - current.startingPlayerIndex : current.startingPlayerIndex);
  return { ...next, series: { ...current.series, round: current.series.wins[0] + current.series.wins[1] + 1 } };
}
export function addSeriesRecord(record, game) {
  const winner = game.series?.winnerIndex;
  if (winner === null || winner === undefined) return;
  record.matches = (record.matches || 0) + 1;
  record.matchWins ||= {};
  const name = game.players[winner];
  record.matchWins[name] = (record.matchWins[name] || 0) + 1;
}
