// chess-backend/src/utils/analytics.ts

/**
 * Generate analytics summary for a player
 */
export function generatePlayerAnalytics(stats: {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  peakRating: number;
  currentRating: number;
  progressLogs: Array<{ suggestionsAvailable: number; suggestionsTaken: number }>;
}) {
  const winRate = (stats.wins / stats.totalGames) * 100 || 0;
  const drawRate = (stats.draws / stats.totalGames) * 100 || 0;
  const lossRate = (stats.losses / stats.totalGames) * 100 || 0;

  // Average adoption rate
  const avgAdoption = stats.progressLogs.length > 0
    ? stats.progressLogs.reduce((sum, log) => {
        return sum + (log.suggestionsTaken / log.suggestionsAvailable);
      }, 0) / stats.progressLogs.length
    : 0;

  // Rating trend (last 5 games vs first 5 games)
  const ratingTrend =
    stats.currentRating > stats.peakRating ? 'up' : 'down';

  return {
    winRate: parseFloat(winRate.toFixed(1)),
    drawRate: parseFloat(drawRate.toFixed(1)),
    lossRate: parseFloat(lossRate.toFixed(1)),
    avgAdoptionRate: parseFloat((avgAdoption * 100).toFixed(1)),
    ratingTrend,
    ratingDifference: stats.currentRating - stats.peakRating,
    totalGames: stats.totalGames,
    recentPerformance: 'strong' // TODO: Calculate based on recent games
  };
}

/**
 * Rank players by ELO
 */
export function rankPlayers(
  players: Array<{ id: string; rating: number }>
): Array<{ id: string; rating: number; rank: number }> {
  return players
    .sort((a, b) => b.rating - a.rating)
    .map((player, index) => ({
      ...player,
      rank: index + 1
    }));
}

/**
 * Get rating bracket for leaderboard filtering
 */
export function getPlayersByRatingBracket(
  players: Array<{ rating: number }>,
  minRating: number,
  maxRating: number
) {
  return players.filter(p => p.rating >= minRating && p.rating <= maxRating);
}

