// chess-backend/src/utils/rating.ts

/**
 * Calculate ELO rating change using standard formula
 * @param playerRating Current rating of the player
 * @param opponentRating Current rating of opponent
 * @param result 1 = win, 0.5 = draw, 0 = loss
 * @param kFactor Determines rating volatility (higher = more change)
 */
export function calculateEloChange(
  playerRating: number,
  opponentRating: number,
  result: number,
  kFactor: number = 32
): number {
  // Expected score based on ratings
  const expectedScore = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  
  // Rating change
  const ratingChange = kFactor * (result - expectedScore);
  
  return Math.round(ratingChange);
}

/**
 * Determine player level based on rating
 */
export function getLevelFromRating(rating: number): string {
  if (rating < 1400) return 'BEGINNER';
  if (rating < 1600) return 'INTERMEDIATE';
  if (rating < 1800) return 'ADVANCED';
  return 'MASTER';
}

/**
 * Calculate win percentage
 */
export function calculateWinPercentage(
  wins: number,
  losses: number,
  draws: number
): number {
  const total = wins + losses + draws;
  if (total === 0) return 0;
  return (wins / total) * 100;
}

/**
 * Determine if improvement is happening
 * Based on: fewer suggestions per game over time
 */
export function calculateImprovementTrend(
  progressLogs: Array<{ gameNumber: number; suggestionsAvailable: number }>
): {
  isImproving: boolean;
  trend: number; // -1 to 1 (negative = improving, positive = regressing)
  percentChange: number;
} {
  if (progressLogs.length < 2) {
    return { isImproving: false, trend: 0, percentChange: 0 };
  }

  const first = progressLogs[0].suggestionsAvailable;
  const last = progressLogs[progressLogs.length - 1].suggestionsAvailable;
  
  const percentChange = ((last - first) / first) * 100;
  const trend = (last - first) / (progressLogs.length - 1);
  const isImproving = trend < 0; // Fewer suggestions = improvement

  return {
    isImproving,
    trend,
    percentChange
  };
}

/**
 * Calculate suggestion adoption rate for a game
 */
export function calculateAdoptionRate(
  suggestionsTaken: number,
  suggestionsAvailable: number
): number {
  if (suggestionsAvailable === 0) return 0;
  return suggestionsTaken / suggestionsAvailable;
}

/**
 * Get the next level for a player
 */
export function getNextLevelThreshold(currentLevel: string): number {
  const thresholds: { [key: string]: number } = {
    'BEGINNER': 1400,
    'INTERMEDIATE': 1600,
    'ADVANCED': 1800,
    'MASTER': Infinity
  };
  return thresholds[currentLevel] || 1200;
}

/**
 * Calculate progress percentage to next level
 */
export function getProgressToNextLevel(
  currentRating: number,
  currentLevel: string
): number {
  const levelThresholds: { [key: string]: { min: number; max: number } } = {
    'BEGINNER': { min: 1000, max: 1400 },
    'INTERMEDIATE': { min: 1400, max: 1600 },
    'ADVANCED': { min: 1600, max: 1800 },
    'MASTER': { min: 1800, max: 2400 }
  };

  const range = levelThresholds[currentLevel];
  if (!range) return 0;

  const progress = ((currentRating - range.min) / (range.max - range.min)) * 100;
  return Math.min(Math.max(progress, 0), 100);
}

