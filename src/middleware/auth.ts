import { Request, Response, NextFunction } from 'express'
import { HttpStatusCode } from 'axios'
import * as JWT from '../helpers/jwt.js'
import { api } from '../helpers/api.js'
import { getCache, delCache, setCacheWithTTL } from '../helpers/redis.js'
import type { AuthUser, RefreshTokenData } from '../types/index.js'
import { createId } from '@paralleldrive/cuid2'
import {
  getAuthCookieClearOptions,
  getAuthCookieOptions
} from '../helpers/auth-cookies.js'
import prisma from '../db/client.js'

const USER_ROLE_INCLUDE = [
  {
    role: {
      select: {
        id: true,
        code: true,
        name: true,
        status: true,
        role_accesses: {
          include: {
            menu: true
          }
        }
      }
    }
  }
] as const

function clearAuthCookies(res: Response): void {
  for (const options of getAuthCookieClearOptions()) {
    res.clearCookie('access_token', options)
    res.clearCookie('refresh_token', options)
    res.clearCookie('x-csrf-token', options)
  }
}

function getAuthTokens(req: Request): {
  accessToken?: string
  refreshToken?: string
} {
  let accessToken = req.cookies.access_token as string | undefined
  let refreshToken = req.cookies.refresh_token as string | undefined

  if (!accessToken) {
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
      accessToken = authHeader.slice(7)
    }
  }

  if (!refreshToken) {
    const refreshHeader = req.headers['x-refresh-token']
    if (typeof refreshHeader === 'string' && refreshHeader) {
      refreshToken = refreshHeader
    }
  }

  return { accessToken, refreshToken }
}

function isSuperAdminRole(
  role?: {
    code?: string | null
    name?: string | null
  } | null
): boolean {
  return (
    role?.code === 'ADMIN' ||
    (role?.name ?? '').toLowerCase() === 'administrator'
  )
}

function buildAuthUser(user: any): AuthUser {
  const roleAccesses =
    user.role?.role_accesses?.map((roleAccess: any) => ({
      menu_code: roleAccess.menu_code,
      index: roleAccess.index,
      view: roleAccess.view,
      insert: roleAccess.insert,
      can_update: roleAccess.can_update,
      delete: roleAccess.delete,
      export: roleAccess.export
    })) ?? []

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    status: user.status,
    role_id: user.role?.id ?? user.role_id ?? null,
    role_code: user.role?.code ?? null,
    role_name: user.role?.name ?? null,
    role_accesses: roleAccesses
  }
}

async function loadUserWithRole(userId: string) {
  return prisma.user.findUnique({
    where: {
      id: userId
    },
    select: {
      id: true,
      name: true,
      username: true,
      deleted_at: true,
      role_id: true,
      ...USER_ROLE_INCLUDE
    }
  })
  // db.User.findByPk(userId, {
  //   attributes: ['id', 'name', 'username', 'status', 'deleted_at', 'role_id'],
  //   include: USER_ROLE_INCLUDE as any
  // })
}

function attachAuthenticatedUser(req: Request, user: any): void {
  req.user = buildAuthUser(user)
  req.isSuperAdmin = isSuperAdminRole(user.role)
}

async function assertActiveUser(
  req: Request,
  res: Response,
  user: any,
  refreshToken?: string
): Promise<void> {
  if (!user || user.status !== 'active' || user.deleted_at !== null) {
    if (refreshToken) await delCache(`refresh_token:${refreshToken}`)
    clearAuthCookies(res)
    throw {
      code: HttpStatusCode.Unauthorized,
      message: 'User account inactive'
    }
  }

  if (!user.role || user.role.status !== 'active') {
    if (refreshToken) await delCache(`refresh_token:${refreshToken}`)
    clearAuthCookies(res)
    throw {
      code: HttpStatusCode.Unauthorized,
      message: 'User role inactive or deleted'
    }
  }
}

const authentication = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { accessToken, refreshToken } = getAuthTokens(req)

    let payload: any

    if (accessToken) {
      try {
        payload = JWT.verifyToken(accessToken)
      } catch {
        payload = undefined
      }

      if (payload && payload.id) {
        const user = await loadUserWithRole(payload.id)
        await assertActiveUser(req, res, user, refreshToken)
        attachAuthenticatedUser(req, user)
        return next()
      }
    }

    if (!refreshToken) {
      throw {
        code: HttpStatusCode.Unauthorized,
        message: 'Unauthorized'
      }
    }

    const parsed = await getCache<RefreshTokenData>(
      `refresh_token:${refreshToken}`
    )
    if (!parsed) {
      throw {
        code: HttpStatusCode.Unauthorized,
        message: 'Unauthorized'
      }
    }

    const rememberMe =
      parsed.remember_me === true ||
      (parsed as any).remember_me === 'true' ||
      (parsed as any).rememberMe === 1

    req.remember_me = rememberMe

    const user = await loadUserWithRole(parsed.user_id)
    await assertActiveUser(req, res, user)
    attachAuthenticatedUser(req, user)

    const newAccessToken = JWT.generateToken({ id: user!.id })
    const newRefreshToken = createId()

    await setCacheWithTTL(
      `refresh_token:${newRefreshToken}`,
      {
        user_id: user!.id,
        remember_me: rememberMe
      },
      rememberMe ? JWT.getRefreshTokenExpirySeconds() : 24 * 60 * 60
    )

    setTimeout(async () => {
      await delCache(`refresh_token:${refreshToken}`)
    }, 20000)

    const accessCookieOptions = getAuthCookieOptions(
      rememberMe ? JWT.getJwtMaxAge() : undefined
    )

    res.cookie('access_token', newAccessToken, accessCookieOptions)
    const refreshCookieOptions = getAuthCookieOptions(
      rememberMe ? JWT.getRefreshTokenMaxAge() : undefined
    )
    res.cookie('refresh_token', newRefreshToken, refreshCookieOptions)
    res.setHeader('x-access-token', newAccessToken)
    res.setHeader('x-refresh-token', newRefreshToken)

    return next()
  } catch (err: any) {
    console.error(err)
    const code = err?.code ?? HttpStatusCode.InternalServerError
    res.status(code).json(api(null, code, { err }))
  }
}

export { authentication }
