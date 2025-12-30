// chess-backend/src/utils/cache.ts

import { Redis } from 'ioredis';

/**
 * Cache manager for active games
 */
export class GameCacheManager {
  constructor(private redis: Redis) {}

  async cacheGame(gameId: string, gameData: any, ttlSeconds: number = 3600) {
    await this.redis.setex(
      `game:${gameId}`,
      ttlSeconds,
      JSON.stringify(gameData)
    );
  }

  async getGame(gameId: string) {
    const data = await this.redis.get(`game:${gameId}`);
    return data ? JSON.parse(data) : null;
  }

  async deleteGame(gameId: string) {
    await this.redis.del(`game:${gameId}`);
  }

  async cacheUserSuggestions(userId: string, suggestions: any[]) {
    await this.redis.setex(
      `suggestions:${userId}`,
      3600,
      JSON.stringify(suggestions)
    );
  }

  async getUserSuggestions(userId: string) {
    const data = await this.redis.get(`suggestions:${userId}`);
    return data ? JSON.parse(data) : null;
  }
}

// Usage in backend:
// const redis = new Redis(process.env.REDIS_URL);
// const cacheManager = new GameCacheManager(redis);
// await cacheManager.cacheGame(gameId, gameState);
