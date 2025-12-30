import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import dotenv from 'dotenv';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { Chess } from 'chess.js';
import { makeAIMove } from './services/stockfish';

dotenv.config();

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true
}));
app.use(express.json());

// Auth routes
const authRoutes = require('./routes/auth').default;
const userRoutes = require('./routes/users').default;
const gameRoutes = require('./routes/games').default;
const challengeRoutes = require('./routes/challenges').default;

// Auth middleware
const authMiddleware = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret');
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/games', authMiddleware, gameRoutes);
app.use('/api/challenges', authMiddleware, challengeRoutes);

// WebSocket handlers
// Store active games in memory
const activeGames = new Map<string, any>();

io.on('connection', (socket: Socket) => {
  const userId = socket.handshake.query.userId as string || socket.id;
  console.log('User connected:', userId);
  
  socket.join(`user:${userId}`);

  socket.on('game:join', async (gameId: string) => {
    console.log('Joined game:', gameId);
    socket.join(`game:${gameId}`);

    // Initialize game state if not exists
    if (!activeGames.has(gameId)) {
      // Try to load game state from database
      const game = await prisma.games.findUnique({
        where: { id: gameId },
        include: {
          moves: {
            orderBy: { moveNumber: 'asc' }
          }
        }
      });

      const chess = new Chess();

      // Replay all moves from database to reconstruct state
      if (game && game.moves.length > 0) {
        for (const move of game.moves) {
          try {
            chess.move(move.moveUCI);
          } catch (error) {
            console.error('Error replaying move:', move.moveUCI, error);
          }
        }
        console.log(`Reconstructed game ${gameId} with ${game.moves.length} moves`);
      }

      activeGames.set(gameId, {
        chess,
        moves: []
      });

      // Send current game state to joining player
      socket.emit('game:state', {
        fen: chess.fen(),
        moveCount: game?.moves.length || 0
      });
    } else {
      // Send current state to joining player
      const gameState = activeGames.get(gameId);
      socket.emit('game:state', {
        fen: gameState.chess.fen(),
        moveCount: gameState.moves.length
      });
    }

    io.to(`game:${gameId}`).emit('user:joined');
  });

  socket.on('game:move', async (data: {
    gameId: string;
    moveUCI: string;
    playerColor: 'WHITE' | 'BLACK';
  }) => {
    try {
      console.log('Received move:', data);

      if (!userId) {
        socket.emit('error', { message: 'User not authenticated' });
        return;
      }

      const gameState = activeGames.get(data.gameId);
      if (!gameState) {
        socket.emit('error', { message: 'Game not found. Please refresh the page.' });
        return;
      }

      const chess = gameState.chess;

      console.log('Current FEN:', chess.fen());
      console.log('Attempting move:', data.moveUCI);

      // Try to make the move
      let move;
      try {
        move = chess.move(data.moveUCI);
      } catch (error) {
        // Move failed - send current board state to resync
        console.error('Invalid move, sending board state for resync');
        socket.emit('game:resync', {
          fen: chess.fen(),
          message: 'Board state was out of sync. Refreshed.'
        });
        return;
      }

      if (!move) {
        socket.emit('game:resync', {
          fen: chess.fen(),
          message: 'Invalid move. Board state refreshed.'
        });
        return;
      }

      gameState.moves.push(move);
      console.log('Valid move:', move.san);

      // Save to database
      const game = await prisma.games.findUnique({
        where: { id: data.gameId }
      });

      let savedMoveId: string | undefined;

      if (game) {
        const savedMove = await prisma.moves.create({
          data: {
            gameId: data.gameId,
            moveNumber: gameState.moves.length,
            playerColor: data.playerColor,
            playerId: userId,
            moveUCI: data.moveUCI,
            moveSAN: move.san,
            timestamp: new Date()
          }
        });
        savedMoveId = savedMove.id;
      }

      // Broadcast move to OTHER players
      socket.broadcast.to(`game:${data.gameId}`).emit('game:move', {
        moveUCI: data.moveUCI,
        moveSAN: move.san,
        fen: chess.fen()
      });

      // Generate suggestions for THIS player (who just moved)
      // Show better alternatives they could have played
      if (game && (game.whiteEnablesAI || game.blackEnablesAI)) {
        console.log('Generating move analysis for player...');
        await generateMoveAnalysis(gameState.chess, data.gameId, socket, data.moveUCI, data.playerColor, savedMoveId);
      }

      if (chess.isCheckmate()) {
        const result = data.playerColor === 'WHITE' ? 'WHITE_WIN' : 'BLACK_WIN';
        await endGame(data.gameId, result, io);
        activeGames.delete(data.gameId);
      } else if (chess.isDraw()) {
        await endGame(data.gameId, 'DRAW', io);
        activeGames.delete(data.gameId);
      } else if (game && game.isAIGame && !chess.isGameOver()) {
        // AI opponent's turn - make AI move automatically
        console.log('AI game detected, making AI move...');
        setTimeout(async () => {
          try {
            const aiMove = await makeAIMove(chess.fen(), game.aiDifficulty as any || 'medium');
            const aiMoveObj = chess.move(aiMove.moveUCI);

            if (aiMoveObj) {
              gameState.moves.push(aiMoveObj);

              // Save AI move to database
              await prisma.moves.create({
                data: {
                  gameId: data.gameId,
                  moveNumber: gameState.moves.length,
                  playerColor: data.playerColor === 'WHITE' ? 'BLACK' : 'WHITE',
                  playerId: game.blackPlayerId, // AI player ID (same as human for now)
                  moveUCI: aiMove.moveUCI,
                  moveSAN: aiMove.moveSAN,
                  timestamp: new Date()
                }
              });

              // Broadcast AI move to player
              io.to(`game:${data.gameId}`).emit('game:move', {
                moveUCI: aiMove.moveUCI,
                moveSAN: aiMove.moveSAN,
                fen: chess.fen(),
                playerId: 'AI'
              });

              console.log('AI played:', aiMove.moveSAN);

              // Check if game ended after AI move
              if (chess.isCheckmate()) {
                const result = data.playerColor === 'WHITE' ? 'BLACK_WIN' : 'WHITE_WIN';
                await endGame(data.gameId, result, io);
                activeGames.delete(data.gameId);
              } else if (chess.isDraw()) {
                await endGame(data.gameId, 'DRAW', io);
                activeGames.delete(data.gameId);
              }
            }
          } catch (error) {
            console.error('AI move error:', error);
          }
        }, 1000); // 1 second delay so it feels more natural
      }
    } catch (error) {
      console.error('Move error:', error);
      socket.emit('error', { message: (error as Error).message });
    }
  });

  // New function: Analyze the move that was just played
  async function generateMoveAnalysis(chess: Chess, gameId: string, socket: Socket, playedMoveUCI: string, playerColor: string, moveId?: string) {
    try {
      // Undo the last move to analyze the position BEFORE it was played
      const lastMove = chess.undo();
      if (!lastMove) {
        console.log('No move to undo');
        return;
      }

      // Get all legal moves at the position before the player moved
      const legalMoves = chess.moves({ verbose: true });

      // Analyze each possible move
      const moveAnalysis = legalMoves.map(move => {
        const testChess = new Chess(chess.fen());
        testChess.move(move.san);

        // Simple evaluation based on material and position
        const evaluation = evaluatePosition(testChess);

        return {
          uci: `${move.from}${move.to}${move.promotion || ''}`,
          san: move.san,
          evaluation: evaluation
        };
      }).sort((a, b) => b.evaluation - a.evaluation);

      // Restore the move that was actually played
      chess.move(lastMove.san);

      const playerMoveData = moveAnalysis.find(m => m.uci === playedMoveUCI || m.san === lastMove.san);
      const playerEval = playerMoveData?.evaluation || 0;
      const bestMoves = moveAnalysis.slice(0, 3);

      console.log(`Move analysis for ${lastMove.san}:`);
      console.log(`Player move eval: ${playerEval.toFixed(2)}`);
      console.log(`Top 3 moves:`, bestMoves.map(m => `${m.san}: ${m.evaluation.toFixed(2)}`));

      // Only show suggestions if there are better moves
      const betterMoves = bestMoves.filter(m => m.evaluation > playerEval && m.uci !== playedMoveUCI);

      console.log(`Better moves found: ${betterMoves.length}`);

      if (betterMoves.length > 0) {
        // Send suggestions to the player who moved
        const suggestions = betterMoves.map((m, i) => ({
          rank: i + 1,
          moveSAN: m.san,
          moveUCI: m.uci,
          evaluation: Math.round((m.evaluation - playerEval) * 100), // Show improvement in centipawns
          explanation: `${m.san} would have been stronger (evaluation: +${(m.evaluation - playerEval).toFixed(1)})`
        }));

        console.log('Sending suggestions:', suggestions);
        socket.emit('game:suggestions', { suggestions });

        // Save suggestions to database if we have a moveId
        if (moveId) {
          try {
            for (const suggestion of suggestions) {
              await prisma.suggestions.create({
                data: {
                  moveId: moveId,
                  rank: suggestion.rank,
                  suggestedMoveUCI: suggestion.moveUCI,
                  suggestedMoveSAN: suggestion.moveSAN,
                  evaluation: suggestion.evaluation,
                  explanation: suggestion.explanation
                }
              });
            }
            console.log(`Saved ${suggestions.length} suggestions to database`);
          } catch (error) {
            console.error('Failed to save suggestions:', error);
          }
        }
      }
    } catch (error) {
      console.error('Move analysis error:', error);
    }
  }

  // Simple position evaluation function with positional bonuses
  function evaluatePosition(chess: Chess): number {
    const pieceValues: { [key: string]: number } = {
      'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0
    };

    // Center squares (more valuable positions)
    const centerSquares = ['e4', 'e5', 'd4', 'd5'];
    const extendedCenter = ['c3', 'c4', 'c5', 'c6', 'd3', 'd6', 'e3', 'e6', 'f3', 'f4', 'f5', 'f6'];

    let evaluation = 0;
    const board = chess.board();

    // Material count and positional bonuses
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const piece = board[i][j];
        if (piece) {
          const value = pieceValues[piece.type] || 0;
          const sign = piece.color === 'w' ? 1 : -1;
          evaluation += value * sign;

          // Positional bonuses
          const square = String.fromCharCode(97 + j) + (8 - i);

          // Center control bonus for pawns and knights
          if (piece.type === 'p' || piece.type === 'n') {
            if (centerSquares.includes(square)) {
              evaluation += 0.3 * sign;
            } else if (extendedCenter.includes(square)) {
              evaluation += 0.15 * sign;
            }
          }

          // Development bonus - knights and bishops off back rank
          if ((piece.type === 'n' || piece.type === 'b')) {
            const backRank = piece.color === 'w' ? 1 : 8;
            if (parseInt(square[1]) !== backRank) {
              evaluation += 0.2 * sign;
            }
          }
        }
      }
    }

    // Mobility bonus (number of legal moves)
    const mobilityBonus = chess.moves().length * 0.05;
    evaluation += mobilityBonus;

    return evaluation;
  }

  socket.on('game:leave', (gameId: string) => {
    socket.leave(`game:${gameId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', userId);
  });
});

// AI Suggestion Generation
async function generateSuggestions(gameId: string, fen: string, io: Server) {
  try {
    const bestMoves = generateMockAnalysis(fen);

    io.to(`game:${gameId}`).emit('game:suggestions', {
      suggestions: bestMoves.map((m, i) => ({
        rank: i + 1,
        moveSAN: m.san,
        moveUCI: m.uci,
        evaluation: m.evaluation,
        explanation: getMoveExplanation(m)
      }))
    });
  } catch (error) {
    console.error('Failed to generate suggestions:', error);
  }
}

// Mock Stockfish analysis
function generateMockAnalysis(fen: string) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  
  if (moves.length === 0) return [];

  // Get top 3 legal moves with random evaluations
  const bestMoves = moves.slice(0, 3).map((move: any, i: number) => ({
    san: move.san,
    uci: `${move.from}${move.to}`,
    evaluation: 50 - i * 20
  }));

  return bestMoves;
}

// Get move explanation
function getMoveExplanation(move: any): string {
  const explanations = [
    `${move.san} is a strong move. It improves your position and creates threats.`,
    `${move.san} centralizes your piece and controls important squares.`,
    `${move.san} attacks the opponent's piece and gains material advantage.`,
    `${move.san} develops your piece while protecting your king.`,
    `${move.san} creates a powerful attacking position against the opponent's king.`,
    `${move.san} improves your piece coordination and board control.`,
  ];
  
  return explanations[Math.floor(Math.random() * explanations.length)];
}

// End game and update player stats
async function endGame(gameId: string, result: string, io: Server) {
  try {
    // Get game details
    const game = await prisma.games.findUnique({
      where: { id: gameId },
      include: {
        whitePlayer: true,
        blackPlayer: true,
        moves: {
          include: {
            suggestions: true
          }
        }
      }
    });

    if (!game) {
      console.error('Game not found:', gameId);
      return;
    }

    // Update game status
    await prisma.games.update({
      where: { id: gameId },
      data: {
        status: 'COMPLETED',
        result: result as any,
        endedAt: new Date()
      }
    });

    // Calculate stats for each player
    const whitePlayerId = game.whitePlayerId;
    const blackPlayerId = game.blackPlayerId;

    // Determine winners/losers
    let whiteResult: 'win' | 'loss' | 'draw';
    let blackResult: 'win' | 'loss' | 'draw';

    if (result === 'WHITE_WIN') {
      whiteResult = 'win';
      blackResult = 'loss';
    } else if (result === 'BLACK_WIN') {
      whiteResult = 'loss';
      blackResult = 'win';
    } else {
      whiteResult = 'draw';
      blackResult = 'draw';
    }

    // Update white player stats (skip if AI game)
    if (!game.isAIGame || whitePlayerId !== blackPlayerId) {
      await updatePlayerStats(whitePlayerId, whiteResult, game.id, game.moves, 'WHITE');
    }

    // Update black player stats (only for human vs human)
    if (!game.isAIGame && whitePlayerId !== blackPlayerId) {
      await updatePlayerStats(blackPlayerId, blackResult, game.id, game.moves, 'BLACK');
    }

    // Get updated ratings
    const whitePlayer = await prisma.users.findUnique({ where: { id: whitePlayerId } });
    const blackPlayer = await prisma.users.findUnique({ where: { id: blackPlayerId } });

    io.to(`game:${gameId}`).emit('game:ended', {
      result,
      whiteRating: whitePlayer?.rating || 1200,
      blackRating: blackPlayer?.rating || 1200
    });

    console.log(`Game ${gameId} ended: ${result}`);
  } catch (error) {
    console.error('Failed to end game:', error);
  }
}

// Update player statistics
async function updatePlayerStats(
  userId: string,
  result: 'win' | 'loss' | 'draw',
  gameId: string,
  moves: any[],
  playerColor: string
) {
  try {
    // Get current user stats
    const user = await prisma.users.findUnique({ where: { id: userId } });
    if (!user) return;

    // Calculate rating change (simple ELO-like system)
    let ratingChange = 0;
    if (result === 'win') ratingChange = 25;
    else if (result === 'loss') ratingChange = -20;
    else ratingChange = 0; // draw

    const newRating = Math.max(0, user.rating + ratingChange);

    // Update user stats
    await prisma.users.update({
      where: { id: userId },
      data: {
        totalGames: { increment: 1 },
        wins: result === 'win' ? { increment: 1 } : undefined,
        losses: result === 'loss' ? { increment: 1 } : undefined,
        draws: result === 'draw' ? { increment: 1 } : undefined,
        rating: newRating,
        peakRating: Math.max(user.peakRating, newRating),
        level: calculateLevel(newRating)
      }
    });

    // Track progress (suggestions taken vs ignored)
    const playerMoves = moves.filter(m => m.playerColor === playerColor);
    let suggestionsAvailable = 0;
    let suggestionsTaken = 0;

    for (const move of playerMoves) {
      if (move.suggestions && move.suggestions.length > 0) {
        suggestionsAvailable += move.suggestions.length;
        // Would need to track if player actually took the suggestion
        // For now, just count available suggestions
      }
    }

    // Create progress log entry
    await prisma.progressLog.create({
      data: {
        userId,
        gameId,
        gameNumber: user.totalGames + 1,
        suggestionsAvailable,
        suggestionsTaken,
        suggestionsIgnored: suggestionsAvailable - suggestionsTaken,
        gameDate: new Date()
      }
    });

    console.log(`Updated stats for user ${userId}: ${result}, new rating: ${newRating}`);
  } catch (error) {
    console.error('Failed to update player stats:', error);
  }
}

// Calculate level based on rating
function calculateLevel(rating: number): string {
  if (rating < 1000) return 'BEGINNER';
  if (rating < 1400) return 'INTERMEDIATE';
  if (rating < 1800) return 'ADVANCED';
  return 'MASTER';
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Start server
httpServer.listen(PORT, () => {
  console.log(`Chess backend running on port ${PORT}`);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  httpServer.close();
});