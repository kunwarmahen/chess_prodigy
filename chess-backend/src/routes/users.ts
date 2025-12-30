
// chess-backend/src/routes/users.ts
import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { rankPlayers, generatePlayerAnalytics } from '../utils/analytics';

const router = express.Router();
const prisma = new PrismaClient();

// Get leaderboard
router.get('/leaderboard', async (req: Request, res: Response) => {
  try {
    const { limit = 50, offset = 0 } = req.query;

    const users = await prisma.users.findMany({
      where: { totalGames: { gt: 0 } }, // Only show players with games
      select: {
        id: true,
        username: true,
        rating: true,
        level: true,
        totalGames: true,
        wins: true,
        losses: true,
        draws: true
      },
      orderBy: { rating: 'desc' },
      take: parseInt(limit as string),
      skip: parseInt(offset as string)
    });

    // Add rank to each player
    const ranked = users.map((player, index) => ({
      ...player,
      rank: parseInt(offset as string) + index + 1
    }));

    res.json(ranked);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// Search players - MUST come before /:userId to avoid route conflicts
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q = '', limit = 10 } = req.query;

    const users = await prisma.users.findMany({
      where: {
        username: {
          contains: q as string,
          mode: 'insensitive'
        }
      },
      select: {
        id: true,
        username: true,
        rating: true,
        level: true
      },
      take: parseInt(limit as string)
    });

    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// Get user profile
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.users.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        rating: true,
        level: true,
        totalGames: true,
        wins: true,
        losses: true,
        draws: true,
        peakRating: true
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Get user's progress data (for graph)
router.get('/:userId/progress-graph', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const progressLogs = await prisma.progressLog.findMany({
      where: { userId },
      orderBy: { gameDate: 'asc' },
      select: {
        gameNumber: true,
        suggestionsAvailable: true,
        suggestionsTaken: true,
        gameDate: true
      }
    });

    // Calculate adoption rate for each game
    const graphData = progressLogs.map(log => ({
      gameNumber: log.gameNumber,
      suggestionsPerGame: log.suggestionsAvailable,
      adoptionRate: log.suggestionsAvailable > 0 ? log.suggestionsTaken / log.suggestionsAvailable : 0,
      wins: 0 // TODO: Add this from game results
    }));

    res.json(graphData);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch progress data' });
  }
});

export default router;
