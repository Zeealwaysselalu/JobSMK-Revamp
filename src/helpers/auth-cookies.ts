import type { CookieOptions } from 'express'

const isProduction = process.env.NODE_ENV === 'production'

function buildCookieOptions(
  overrides: Partial<CookieOptions> = {}
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    ...(isProduction ? { partitioned: true } : {}),
    ...overrides
  }
}

export function getAuthCookieOptions(maxAge?: number): CookieOptions {
  return buildCookieOptions(maxAge !== undefined ? { maxAge } : {})
}

export function getAuthCookieClearOptions(): CookieOptions[] {
  const variants: Array<Partial<CookieOptions>> = [
    {},
    { secure: true, sameSite: 'none', partitioned: true },
    { secure: false, sameSite: 'none', partitioned: true },
    { secure: false, sameSite: 'lax' }
  ]

  return variants.map((overrides) => buildCookieOptions(overrides))
}
