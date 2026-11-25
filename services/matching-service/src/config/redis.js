import Redis from 'ioredis';
import { config } from './env.js';
import { logger } from '../utils/logger.js';

let redisClient = null;
let redisAvailable = false;

export function getRedisClient() {
  if (!config.redis.enabled) return null;
  if (redisClient) return redisClient;

  redisClient = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 1500,
    commandTimeout: 1500,
    retryStrategy(times) {
      // Exponential backoff capped at 10s so service never hangs
      if (times > 5) return null;
      return Math.min(times * 500, 3000);
    },
  });

  redisClient.on('connect', () => {
    redisAvailable = true;
    logger.info(`[REDIS] Connected to ${config.redis.host}:${config.redis.port}`);
  });

  redisClient.on('ready', () => {
    redisAvailable = true;
  });

  redisClient.on('error', (err) => {
    if (redisAvailable) {
      logger.warn(`[REDIS WARN] Connection issue: ${err.message}. Falling back to uncached mode.`);
    }
    redisAvailable = false;
  });

  redisClient.on('close', () => {
    redisAvailable = false;
  });

  return redisClient;
}

export async function connectRedis() {
  if (!config.redis.enabled) {
    logger.info('[REDIS] Disabled by configuration.');
    return false;
  }

  const client = getRedisClient();
  if (!client) return false;

  try {
    await client.connect();
    await client.ping();
    redisAvailable = true;
    return true;
  } catch (err) {
    redisAvailable = false;
    logger.warn(`[REDIS WARN] Redis unavailable at startup (${err.message}). Continuing without cache.`);
    return false;
  }
}

export async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisAvailable = false;
    redisClient = null;
  }
}

export function isRedisAvailable() {
  return redisAvailable && redisClient?.status === 'ready';
}

export async function getCache(key) {
  if (!isRedisAvailable()) return null;

  try {
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    logger.warn(`[REDIS GET WARN] ${err.message}`);
    return null;
  }
}

export async function setCache(key, value, ttlSeconds = config.redis.recommendationsTtl) {
  if (!isRedisAvailable()) return false;

  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch (err) {
    logger.warn(`[REDIS SET WARN] ${err.message}`);
    return false;
  }
}

export async function deleteCacheByPattern(pattern) {
  if (!isRedisAvailable()) return 0;

  try {
    let cursor = '0';
    let deletedCount = 0;

    do {
      const [nextCursor, keys] = await redisClient.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        deletedCount += await redisClient.del(...keys);
      }
    } while (cursor !== '0');

    return deletedCount;
  } catch (err) {
    logger.warn(`[REDIS DEL WARN] ${err.message}`);
    return 0;
  }
}
