-- AlterTable
ALTER TABLE "Challenges" ALTER COLUMN "expiresAt" SET DEFAULT now() + interval '24 hours';

-- AlterTable
ALTER TABLE "Games" ADD COLUMN     "aiDifficulty" TEXT,
ADD COLUMN     "isAIGame" BOOLEAN NOT NULL DEFAULT false;
