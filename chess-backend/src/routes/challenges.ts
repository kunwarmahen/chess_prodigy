// chess-backend/src/routes/challenges.ts
import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authMiddleware } from './auth';

const router = express.Router();
const prisma = new PrismaClient();

interface ChallengeRequest extends Request {
  user?: { id: string };
}

// Create challenge
router.post('/', authMiddleware, async (req: ChallengeRequest, res: Response) => {
  try {
    const { challengedId, colorAssignment = 'RANDOM' } = req.body;
    const challengerId = req.user!.id;

    if (challengerId === challengedId) {
      return res.status(400).json({ error: 'Cannot challenge yourself' });
    }

    // Check if challenged user exists
    const challenged = await prisma.users.findUnique({ where: { id: challengedId } });
    if (!challenged) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Create challenge
    const challenge = await prisma.challenges.create({
      data: {
        challengerId,
        challengedId,
        colorAssignment,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      }
    });

    res.status(201).json(challenge);
  } catch (error) {
    console.error('Create challenge error:', error);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
});

// Get incoming challenges
router.get('/incoming', authMiddleware, async (req: ChallengeRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const challenges = await prisma.challenges.findMany({
      where: {
        challengedId: userId,
        status: 'PENDING',
        expiresAt: { gt: new Date() }
      },
      include: {
        challenger: { select: { id: true, username: true, rating: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(challenges);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

// Accept challenge
router.put('/:challengeId/accept', authMiddleware, async (req: ChallengeRequest, res: Response) => {
  try {
    const { challengeId } = req.params;
    const userId = req.user!.id;

    const challenge = await prisma.challenges.findUnique({
      where: { id: challengeId }
    });

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    if (challenge.challengedId !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (challenge.status !== 'PENDING') {
      return res.status(400).json({ error: 'Challenge already responded to' });
    }

    // Create game
    let whitePlayerId = challenge.challengerId;
    let blackPlayerId = challenge.challengedId;

    if (challenge.colorAssignment === 'BLACK') {
      [whitePlayerId, blackPlayerId] = [blackPlayerId, whitePlayerId];
    } else if (challenge.colorAssignment === 'RANDOM') {
      if (Math.random() > 0.5) {
        [whitePlayerId, blackPlayerId] = [blackPlayerId, whitePlayerId];
      }
    }

    const game = await prisma.games.create({
      data: {
        whitePlayerId,
        blackPlayerId,
        status: 'IN_PROGRESS',
        whiteEnablesAI: true,
        blackEnablesAI: true,
        startedAt: new Date()
      }
    });

    // Update challenge
    await prisma.challenges.update({
      where: { id: challengeId },
      data: {
        status: 'ACCEPTED',
        gameId: game.id,
        respondedAt: new Date()
      }
    });

    res.json({ game });
  } catch (error) {
    console.error('Accept challenge error:', error);
    res.status(500).json({ error: 'Failed to accept challenge' });
  }
});

// Reject challenge
router.put('/:challengeId/reject', authMiddleware, async (req: ChallengeRequest, res: Response) => {
  try {
    const { challengeId } = req.params;
    const userId = req.user!.id;

    const challenge = await prisma.challenges.findUnique({ where: { id: challengeId } });

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    if (challenge.challengedId !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.challenges.update({
      where: { id: challengeId },
      data: {
        status: 'REJECTED',
        respondedAt: new Date()
      }
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject challenge' });
  }
});

export default router;

