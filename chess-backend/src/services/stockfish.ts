import { Chess } from 'chess.js';
import { spawn } from 'child_process';

interface StockfishMove {
  move: string; // UCI format (e.g., "e2e4")
  evaluation: number; // centipawns
}

/**
 * Get best move from Stockfish for current position
 */
export async function getStockfishMove(
  fen: string,
  skillLevel: number = 10,
  depth: number = 15
): Promise<StockfishMove> {
  return new Promise((resolve, reject) => {
    const stockfishPath = process.env.STOCKFISH_PATH || 'stockfish';

    console.log(`[Stockfish] Starting with path: ${stockfishPath}, skill: ${skillLevel}, depth: ${depth}`);

    let stockfish;
    try {
      stockfish = spawn(stockfishPath);
    } catch (error) {
      console.error('[Stockfish] Failed to spawn:', error);
      reject(error);
      return;
    }

    let bestMove = '';
    let evaluation = 0;
    let timeout: NodeJS.Timeout;
    let receivedOutput = false;

    stockfish.stdout.on('data', (data) => {
      const output = data.toString();
      receivedOutput = true;

      const lines = output.split('\n');

      for (const line of lines) {
        // Log important lines for debugging
        if (line.includes('bestmove') || line.includes('score cp')) {
          console.log('[Stockfish]', line.trim());
        }

        // Look for best move
        if (line.startsWith('bestmove')) {
          const match = line.match(/bestmove ([a-h][1-8][a-h][1-8][qrbn]?)/);
          if (match) {
            bestMove = match[1];
          }
        }

        // Look for evaluation
        if (line.includes('score cp')) {
          const match = line.match(/score cp ([-\d]+)/);
          if (match) {
            evaluation = parseInt(match[1]);
          }
        }
      }
    });

    stockfish.stderr.on('data', (data) => {
      console.error('[Stockfish] Error output:', data.toString());
    });

    stockfish.on('close', (code) => {
      clearTimeout(timeout);
      console.log(`[Stockfish] Process closed with code ${code}`);

      if (bestMove) {
        console.log(`[Stockfish] ✓ Best move found: ${bestMove} (eval: ${evaluation})`);
        resolve({ move: bestMove, evaluation });
      } else {
        const error = receivedOutput
          ? 'Stockfish did not return a valid move'
          : 'Stockfish did not produce any output';
        console.error(`[Stockfish] ✗ ${error}`);
        reject(new Error(error));
      }
    });

    stockfish.on('error', (error) => {
      clearTimeout(timeout);
      console.error('[Stockfish] Process error:', error);
      reject(error);
    });

    // Set timeout to kill stockfish if it takes too long
    timeout = setTimeout(() => {
      console.error('[Stockfish] ✗ Timeout after 10 seconds');
      stockfish.kill();
      reject(new Error('Stockfish timeout'));
    }, 10000);

    // Send commands to Stockfish
    try {
      stockfish.stdin.write('uci\n');
      stockfish.stdin.write(`setoption name Skill Level value ${skillLevel}\n`);
      stockfish.stdin.write(`position fen ${fen}\n`);
      stockfish.stdin.write(`go depth ${depth}\n`);
      stockfish.stdin.end();
    } catch (error) {
      clearTimeout(timeout);
      console.error('[Stockfish] Failed to write commands:', error);
      reject(error);
    }
  });
}

/**
 * Make AI move for a given position
 * Returns the move in UCI format and updated FEN
 */
export async function makeAIMove(
  fen: string,
  difficulty: 'easy' | 'medium' | 'hard' = 'medium'
): Promise<{ moveUCI: string; moveSAN: string; newFen: string; evaluation: number }> {
  // Map difficulty to Stockfish skill level and depth
  const settings = {
    easy: { skillLevel: 5, depth: 8 },
    medium: { skillLevel: 10, depth: 15 },
    hard: { skillLevel: 20, depth: 20 }
  };

  const { skillLevel, depth } = settings[difficulty];

  console.log(`[AI] Making move with difficulty: ${difficulty} (skill: ${skillLevel}, depth: ${depth})`);

  try {
    const { move, evaluation } = await getStockfishMove(fen, skillLevel, depth);

    // Apply the move to get SAN notation and new FEN
    const chess = new Chess(fen);
    const moveObj = chess.move(move);

    if (!moveObj) {
      throw new Error(`Invalid move from Stockfish: ${move}`);
    }

    console.log(`[AI] ✓ Stockfish played: ${moveObj.san} (${move})`);

    return {
      moveUCI: move,
      moveSAN: moveObj.san,
      newFen: chess.fen(),
      evaluation
    };
  } catch (error) {
    console.error('[AI] ✗ Stockfish failed, using random move fallback:', error);
    // Fallback to random legal move
    const result = makeRandomMove(fen);
    console.log(`[AI] Random fallback: ${result.moveSAN}`);
    return result;
  }
}

/**
 * Fallback: Make a random legal move
 */
function makeRandomMove(fen: string): { moveUCI: string; moveSAN: string; newFen: string; evaluation: number } {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });

  if (moves.length === 0) {
    throw new Error('No legal moves available');
  }

  const randomMove = moves[Math.floor(Math.random() * moves.length)];
  chess.move(randomMove.san);

  return {
    moveUCI: `${randomMove.from}${randomMove.to}${randomMove.promotion || ''}`,
    moveSAN: randomMove.san,
    newFen: chess.fen(),
    evaluation: 0
  };
}
