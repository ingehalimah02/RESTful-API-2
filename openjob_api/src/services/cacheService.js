const Redis = require('ioredis');

// Pastikan inisialisasi mengambil host dan port dari environment variables
const redisHost = process.env.REDIS_HOST || 'localhost';
const redisPort = parseInt(process.env.REDIS_PORT, 10) || 6379;

let redisClient = null;

try {
  redisClient = new Redis({
    host: redisHost,
    port: redisPort,
    maxRetriesPerRequest: 1, // Fail fast if redis is not running
  });

  redisClient.on('connect', () => {
    console.log('✅ Redis connected successfully');
  });

  redisClient.on('error', (err) => {
    console.error('❌ Redis error:', err.message);
  });
} catch (error) {
  console.error('❌ Failed to initialize Redis Client:', error.message);
}

/**
 * Mendapatkan value dari cache (jika ada).
 * Mengembalikan data yang di-parse atau null jika tidak ada/error.
 */
const get = async (key) => {
  if (!redisClient) return null;
  try {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    console.error(`[Cache GET] Error for key ${key}:`, err.message);
    return null;
  }
};

/**
 * Menyimpan data ke cache dengan TTL tertentu (default 1 jam / 3600 detik).
 */
const set = async (key, value, ttl = 3600) => {
  if (!redisClient) return;
  try {
    const stringValue = JSON.stringify(value);
    await redisClient.set(key, stringValue, 'EX', ttl);
  } catch (err) {
    console.error(`[Cache SET] Error for key ${key}:`, err.message);
  }
};

/**
 * Menghapus satu key tertentu dari cache.
 */
const deleteKey = async (key) => {
  if (!redisClient) return;
  try {
    await redisClient.del(key);
  } catch (err) {
    console.error(`[Cache DELETE] Error for key ${key}:`, err.message);
  }
};

module.exports = {
  get,
  set,
  delete: deleteKey,
  client: redisClient,
};
