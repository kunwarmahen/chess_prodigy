import express from 'express';
import { PrismaClient } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();
const prisma = new PrismaClient();

router.post('/', async (req: any, res: any) => {
  try {
    const {
      opponentId,
      whiteEnablesAI = true,
      blackEnablesAI = true,
      isAIGame = false,
      aiDifficulty = 'medium'
    } = req.body;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const game = await prisma.games.create({
      data: {
        id: uuidv4(),
        whitePlayerId: currentUserId,
        blackPlayerId: opponentId || currentUserId,
        status: 'IN_PROGRESS',
        whiteEnablesAI,
        blackEnablesAI,
        isAIGame,
        aiDifficulty: isAIGame ? aiDifficulty : null,
        startedAt: new Date()
      }
    });

    console.log('Created game:', game.id, isAIGame ? '(AI opponent)' : '(human vs human)');
    res.status(201).json(game);
  } catch (error) {
    console.error('Game creation error:', error);
    res.status(500).json({ error: 'Failed to create game' });
  }
});

router.get('/:gameId', async (req: any, res: any) => {
  try {
    const game = await prisma.games.findUnique({
      where: { id: req.params.gameId },
      include: { moves: true }
    });

    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    res.json(game);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch game' });
  }
});

export default router;