// chess-backend/src/utils/gameLogic.ts

/**
 * Detect if a position is an endgame
 */
export function isEndgame(fen: string): boolean {
  // Simple heuristic: count material on board
  const board = fen.split(' ')[0];
  const materialCount = board
    .split('')
    .filter(c => /[a-zA-Z]/.test(c) && c !== 'K' && c !== 'k').length;
  
  return materialCount < 8; // Less than 8 pieces (excluding kings)
}

/**
 * Detect if position is a middlegame
 */
export function isMiddlegame(fen: string): boolean {
  const board = fen.split(' ')[0];
  const materialCount = board
    .split('')
    .filter(c => /[a-zA-Z]/.test(c) && c !== 'K' && c !== 'k').length;
  
  return materialCount >= 8 && materialCount <= 24;
}

/**
 * Detect if position is an opening
 */
export function isOpening(moveCount: number): boolean {
  return moveCount < 12; // First 12 half-moves
}

/**
 * Calculate position complexity score
 * Used to determine if position needs deeper analysis
 */
export function calculateComplexity(fen: string, depth: number): number {
  // More complex positions might benefit from deeper analysis
  const board = fen.split(' ')[0];
  const pieces = board.split('').filter(c => /[a-zA-Z]/.test(c)).length;
  
  // Complex = many pieces, many possible moves
  const baseComplexity = pieces / 32 * 100;
  
  // Endgames are simpler (less analysis needed)
  if (isEndgame(fen)) return baseComplexity * 0.7;
  if (isOpening(depth)) return baseComplexity * 0.9;
  
  return baseComplexity;
}

/**
 * Suggest analysis depth based on position
 */
export function suggestAnalysisDepth(fen: string, moveCount: number): number {
  if (isOpening(moveCount)) return 20;
  if (isEndgame(fen)) return 28; // Deeper endgame analysis
  return 24; // Default middlegame
}

