import dotenv from 'dotenv'

dotenv.config()

import { PrismaClient } from '@prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import { dbConfig } from '../config/db.config.js'
import pg from 'pg'

const connectionString = dbConfig.databaseUrl
const env = process.env.NODE_ENV || 'development'

const url = new URL(connectionString)
const connectionLimit = url.searchParams.get('connection_limit')
const max = connectionLimit ? parseInt(connectionLimit, 10) : 50

const pool = new pg.Pool({ connectionString, max })
const adapter = new PrismaPg(pool)

const prisma = new PrismaClient({
  adapter,
  log: ['staging', 'development'].includes(env)
    ? ['query', 'error', 'warn']
    : ['error']
})

export default prisma
