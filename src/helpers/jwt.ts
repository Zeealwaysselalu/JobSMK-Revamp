import 'dotenv/config'
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'

const key = process.env.JWT_KEY || ''

function generateToken(
  payload: object,
  expiresIn: string = process.env.JWT_EXPIRED || '15m'
): string {
  return jwt.sign(payload, key, { expiresIn } as SignOptions)
}

function verifyToken(token: string): JwtPayload | string {
  return jwt.verify(token, key)
}

function decodeToken(token: string): JwtPayload | string | null {
  return jwt.decode(token)
}

function parseDuration(duration: string, defaultMs: number): number {
  const match = /^(\d+)([smhd])$/.exec(duration)
  if (!match) return defaultMs
  const value = parseInt(match[1], 10)
  const unit = match[2]
  switch (unit) {
    case 's':
      return value * 1000
    case 'm':
      return value * 60 * 1000
    case 'h':
      return value * 60 * 60 * 1000
    case 'd':
      return value * 24 * 60 * 60 * 1000
    default:
      return defaultMs
  }
}

function getJwtMaxAge(): number {
  return parseDuration(process.env.JWT_EXPIRED || '15m', 15 * 60 * 1000)
}

function getRefreshTokenMaxAge(): number {
  return parseDuration(
    process.env.REFRESH_TOKEN_EXPIRED || '7d',
    7 * 24 * 60 * 60 * 1000
  )
}

function getRefreshTokenExpirySeconds(): number {
  return Math.floor(getRefreshTokenMaxAge() / 1000)
}

export {
  generateToken,
  verifyToken,
  decodeToken,
  getJwtMaxAge,
  getRefreshTokenMaxAge,
  getRefreshTokenExpirySeconds
}
