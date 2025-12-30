// chess-backend/src/utils/validation.ts

/**
 * Validate game state is legal
 */
export function isValidGameState(fen: string): boolean {
  // Basic FEN validation
  const parts = fen.split(' ');
  if (parts.length !== 6) return false;

  const [board, turn, castling, enPassant, halfmove, fullmove] = parts;

  // Validate pieces
  const rows = board.split('/');
  if (rows.length !== 8) return false;

  for (const row of rows) {
    let fileCount = 0;
    for (const char of row) {
      if (/\d/.test(char)) {
        fileCount += parseInt(char);
      } else if (/[pnbrqkPNBRQK]/.test(char)) {
        fileCount++;
      } else {
        return false;
      }
    }
    if (fileCount !== 8) return false;
  }

  // Validate turn
  if (!['w', 'b'].includes(turn)) return false;

  // Validate castling rights
  if (!/^(-|[KQkq]+)$/.test(castling)) return false;

  // Validate numbers
  if (isNaN(parseInt(halfmove)) || isNaN(parseInt(fullmove))) return false;

  return true;
}

