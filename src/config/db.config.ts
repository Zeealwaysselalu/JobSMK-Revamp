import dotenv from 'dotenv'

dotenv.config()

process.env.TZ = 'Asia/Jakarta'

let dbUrl = process.env.DATABASE_URL || ''
if (dbUrl && !dbUrl.includes('timezone=Asia/Jakarta')) {
  const separator = dbUrl.includes('?') ? '&' : '?'
  dbUrl += `${separator}timezone=Asia/Jakarta`
}

export const dbConfig = {
  databaseUrl: dbUrl
}

export default dbConfig
