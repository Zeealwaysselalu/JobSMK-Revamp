import redis from '../config/redis.js'

const setCache = async (key: string, value: any): Promise<void> => {
  try {
    const todayEnd = Math.floor(new Date().setHours(23, 59, 59, 999) / 1000)
    await redis.set(
      key,
      JSON.stringify(value),
      'EX',
      todayEnd - Math.floor(Date.now() / 1000)
    )
  } catch (error) {
    console.error(`Failed to set cache for key: ${key}`, error)
  }
}

const setCacheWithTTL = async (
  key: string,
  value: any,
  ttlSeconds: number
): Promise<void> => {
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds)
  } catch (error) {
    console.error(`Failed to set cache with TTL for key: ${key}`, error)
  }
}

const getCache = async <T = any>(key: string): Promise<T | null> => {
  try {
    const cachedValue = await redis.get(key)
    if (cachedValue) {
      return JSON.parse(cachedValue) as T
    }
    return null
  } catch (error) {
    console.error(`Failed to get cache for key: ${key}`, error)
    return null
  }
}

const delCache = async (key: string): Promise<null> => {
  try {
    await redis.del(key)
    return null
  } catch (error) {
    console.error(`Failed to delete cache for key: ${key}`, error)
    return null
  }
}

const delCacheByPattern = async (pattern: string): Promise<void> => {
  const keys = await redis.keys(pattern)
  if (keys.length) {
    await redis.del(keys)
  }
}

export { setCache, setCacheWithTTL, getCache, delCache, delCacheByPattern }
