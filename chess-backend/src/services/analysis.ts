// chess-backend/src/services/analysis.ts
import fetch from 'node-fetch';
import { spawnSync } from 'child_process';
import path from 'path';

// Interface for Stockfish evaluation
interface StockfishEval {
  bestmoves: Array<{
    uci: string;
    san: string;
    evaluation: number; // in centipawns
    depth: number;
  }>;
  evaluation: number;
}

/**
 * Analyze position using Stockfish
 * Returns best moves with evaluations
 */
export async function analyzePosition(fen: string, depth: number = 24): Promise<StockfishEval> {
  return new Promise((resolve, reject) => {
    try {
      // Use the Stockfish binary directly
      const stockfishPath = process.env.STOCKFISH_PATH || '/usr/games/stockfish';
      
      const input = `
        position fen ${fen}
        go depth ${depth}
      `;

      const result = spawnSync(stockfishPath, [], {
        input,
        encoding: 'utf-8',
        timeout: 30000
      });

      if (result.error) {
        throw new Error(`Stockfish error: ${result.error.message}`);
      }

      // Parse Stockfish output
      const output = result.stdout as string;
      const lines = output.split('\n');
      
      let evaluation = 0;
      const bestmoves = [];

      // Look for info lines with pv (principal variation)
      for (const line of lines) {
        if (line.includes('info') && line.includes('pv')) {
          // Example: "info depth 20 score cp 50 nodes 1000000 nps 500000 pv e2e4 e7e5"
          const depthMatch = line.match(/depth (\d+)/);
          const scoreMatch = line.match(/score cp ([-\d]+)/);
          const pvMatch = line.match(/pv (.+)$/);

          if (scoreMatch && pvMatch) {
            evaluation = parseInt(scoreMatch[1]);
            const pv = pvMatch[1].split(' ');
            
            // First move in pv is the best move
            bestmoves.push({
              uci: pv[0],
              san: uciToSan(fen, pv[0]),
              evaluation,
              depth: parseInt(depthMatch?.[1] || '0')
            });
          }
        }
      }

      // Remove duplicates, keep top 5
      const uniqueMoves = Array.from(
        new Map(bestmoves.map(m => [m.uci, m])).values()
      ).slice(0, 5);

      resolve({
        bestmoves: uniqueMoves,
        evaluation
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Convert UCI move to standard algebraic notation
 * This is a simplified version - consider using chess.js
 */
function uciToSan(fen: string, uci: string): string {
  // For now, return uci as fallback
  // In production, use chess.js library
  return uci;
}

/**
 * Generate explanation for why a move is better
 * Uses local LLM (Ollama with Qwen)
 */
export async function generateMoveExplanation(
  fen: string,
  suggestedMoveUci: string,
  evaluation: number
): Promise<string> {
  try {
    // First, try using your local Qwen model via Ollama
    const explanation = await generateViaOllama(fen, suggestedMoveUci, evaluation);
    return explanation;
  } catch (error) {
    console.error('LLM explanation error:', error);
    // Fallback to simple heuristic explanation
    return generateHeuristicExplanation(fen, suggestedMoveUci, evaluation);
  }
}

/**
 * Generate explanation using local Ollama instance with Qwen
 */
async function generateViaOllama(
  fen: string,
  suggestedMoveUci: string,
  evaluation: number
): Promise<string> {
  const ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
  const model = process.env.OLLAMA_MODEL || 'qwen2.5:14b';

  const prompt = `You are a chess coach. Given a chess position and a suggested move, provide a brief (1-2 sentence) explanation of why this move is strong.

Current position (FEN): ${fen}
Suggested move (UCI): ${suggestedMoveUci}
Evaluation: +${evaluation > 0 ? evaluation : evaluation} centipawns

Provide only the explanation, no preamble. Be specific about tactics or strategy.`;

  try {
    const response = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json() as { response: string };
    return data.response.trim();
  } catch (error) {
    throw new Error(`Failed to get Ollama response: ${error}`);
  }
}

/**
 * Fallback heuristic explanation when LLM is unavailable
 */
function generateHeuristicExplanation(
  fen: string,
  moveUci: string,
  evaluation: number
): string {
  const explanations = [
    "Controls the center of the board",
    "Develops a piece toward active squares",
    "Attacks opponent's weak points",
    "Improves your piece safety",
    "Creates threats and tactical opportunities",
    "Supports your other pieces",
    "Blocks opponent's attack",
    "Improves your position by a small margin"
  ];

  // Use evaluation to pick explanation quality
  const index = Math.min(
    Math.floor(Math.abs(evaluation) / 50),
    explanations.length - 1
  );
  
  return explanations[index];
}

/**
 * Analyze multiple positions and compare them
 * Used for showing why current move was suboptimal
 */
export async function comparePositions(
  beforeFen: string,
  afterFen: string,
  alternativeFen: string
): Promise<{
  currentEval: number;
  alternativeEval: number;
  improvement: number;
}> {
  const before = await analyzePosition(beforeFen, 20);
  const after = await analyzePosition(afterFen, 20);
  const alternative = await analyzePosition(alternativeFen, 20);

  return {
    currentEval: before.evaluation,
    alternativeEval: alternative.evaluation,
    improvement: alternative.evaluation - before.evaluation
  };
}

/**
 * Get piece values for simple evaluation
 */
const PIECE_VALUES: { [key: string]: number } = {
  'p': 1,
  'n': 3,
  'b': 3,
  'r': 5,
  'q': 9,
  'k': 0
};

/**
 * Simple material evaluation (fallback if Stockfish unavailable)
 */
export function simpleMaterialEvaluation(fen: string): number {
  const board = fen.split(' ')[0];
  let evaluation = 0;

  for (const char of board) {
    if (char === '/' || /\d/.test(char)) continue;
    
    const value = PIECE_VALUES[char.toLowerCase()] || 0;
    evaluation += char === char.toUpperCase() ? value : -value;
  }

  return evaluation * 100; // Convert to centipawns
}
