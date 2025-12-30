-- CreateTable
CREATE TABLE "Users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 1200,
    "level" TEXT NOT NULL DEFAULT 'BEGINNER',
    "totalGames" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "peakRating" DOUBLE PRECISION NOT NULL DEFAULT 1200,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Games" (
    "id" TEXT NOT NULL,
    "whitePlayerId" TEXT NOT NULL,
    "blackPlayerId" TEXT NOT NULL,
    "whiteEnablesAI" BOOLEAN NOT NULL DEFAULT true,
    "blackEnablesAI" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
    "result" TEXT,
    "pgn" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Moves" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "moveNumber" INTEGER NOT NULL,
    "playerColor" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "moveUCI" TEXT NOT NULL,
    "moveSAN" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Moves_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Suggestions" (
    "id" TEXT NOT NULL,
    "moveId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "suggestedMoveUCI" TEXT NOT NULL,
    "suggestedMoveSAN" TEXT NOT NULL,
    "evaluation" DOUBLE PRECISION NOT NULL,
    "explanation" TEXT NOT NULL,
    "engineEvaluation" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Suggestions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Challenges" (
    "id" TEXT NOT NULL,
    "challengerId" TEXT NOT NULL,
    "challengedId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "colorAssignment" TEXT,
    "gameId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL DEFAULT now() + interval '24 hours',
    "respondedAt" TIMESTAMP(3),

    CONSTRAINT "Challenges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgressLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "gameNumber" INTEGER NOT NULL,
    "suggestionsTaken" INTEGER NOT NULL,
    "suggestionsIgnored" INTEGER NOT NULL,
    "suggestionsAvailable" INTEGER NOT NULL,
    "averageEngineEvalBefore" DOUBLE PRECISION,
    "averageEngineEvalAfter" DOUBLE PRECISION,
    "gameDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgressLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlayerStats" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "totalGames" INTEGER NOT NULL DEFAULT 0,
    "wins" INTEGER NOT NULL DEFAULT 0,
    "losses" INTEGER NOT NULL DEFAULT 0,
    "draws" INTEGER NOT NULL DEFAULT 0,
    "averageRating" DOUBLE PRECISION,
    "peakRating" DOUBLE PRECISION,
    "currentStreak" INTEGER,
    "lastGameDate" TIMESTAMP(3),

    CONSTRAINT "PlayerStats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Users_username_key" ON "Users"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");

-- CreateIndex
CREATE INDEX "Users_rating_idx" ON "Users"("rating");

-- CreateIndex
CREATE INDEX "Users_createdAt_idx" ON "Users"("createdAt");

-- CreateIndex
CREATE INDEX "Games_whitePlayerId_idx" ON "Games"("whitePlayerId");

-- CreateIndex
CREATE INDEX "Games_blackPlayerId_idx" ON "Games"("blackPlayerId");

-- CreateIndex
CREATE INDEX "Games_status_idx" ON "Games"("status");

-- CreateIndex
CREATE INDEX "Games_createdAt_idx" ON "Games"("createdAt");

-- CreateIndex
CREATE INDEX "Moves_gameId_idx" ON "Moves"("gameId");

-- CreateIndex
CREATE INDEX "Moves_playerId_idx" ON "Moves"("playerId");

-- CreateIndex
CREATE INDEX "Moves_timestamp_idx" ON "Moves"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "Moves_gameId_moveNumber_key" ON "Moves"("gameId", "moveNumber");

-- CreateIndex
CREATE INDEX "Suggestions_moveId_idx" ON "Suggestions"("moveId");

-- CreateIndex
CREATE UNIQUE INDEX "Suggestions_moveId_rank_key" ON "Suggestions"("moveId", "rank");

-- CreateIndex
CREATE INDEX "Challenges_challengerId_idx" ON "Challenges"("challengerId");

-- CreateIndex
CREATE INDEX "Challenges_challengedId_idx" ON "Challenges"("challengedId");

-- CreateIndex
CREATE INDEX "Challenges_status_idx" ON "Challenges"("status");

-- CreateIndex
CREATE INDEX "ProgressLog_userId_idx" ON "ProgressLog"("userId");

-- CreateIndex
CREATE INDEX "ProgressLog_gameId_idx" ON "ProgressLog"("gameId");

-- CreateIndex
CREATE INDEX "ProgressLog_gameDate_idx" ON "ProgressLog"("gameDate");

-- CreateIndex
CREATE UNIQUE INDEX "PlayerStats_userId_key" ON "PlayerStats"("userId");

-- CreateIndex
CREATE INDEX "PlayerStats_userId_idx" ON "PlayerStats"("userId");

-- AddForeignKey
ALTER TABLE "Games" ADD CONSTRAINT "Games_whitePlayerId_fkey" FOREIGN KEY ("whitePlayerId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Games" ADD CONSTRAINT "Games_blackPlayerId_fkey" FOREIGN KEY ("blackPlayerId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Moves" ADD CONSTRAINT "Moves_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Moves" ADD CONSTRAINT "Moves_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suggestions" ADD CONSTRAINT "Suggestions_moveId_fkey" FOREIGN KEY ("moveId") REFERENCES "Moves"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenges" ADD CONSTRAINT "Challenges_challengerId_fkey" FOREIGN KEY ("challengerId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Challenges" ADD CONSTRAINT "Challenges_challengedId_fkey" FOREIGN KEY ("challengedId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressLog" ADD CONSTRAINT "ProgressLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgressLog" ADD CONSTRAINT "ProgressLog_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
