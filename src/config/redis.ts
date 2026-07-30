import 'dotenv/config'
import { Redis } from 'ioredis'

const redis = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: Number(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 0,
  enableReadyCheck: false,
  enableOfflineQueue: false
})

redis.on('error', (err: Error) => {
  console.error('[REDIS CACHE ERROR]', err.message)
})

redis.on('connect', () => {})

export default redis
