/* eslint-disable @typescript-eslint/no-unused-vars */
import { Request, Response } from 'express'
import { api } from '../../helpers/api.js'
import * as JWT from '../../helpers/jwt.js'
import { HttpStatusCode } from 'axios'
import { validateRequest } from '../../helpers/validation.js'
import {
  loginSchema,
  changePasswordSchema,
  resetPasswordSchema
} from './schema.js'
import { setCacheWithTTL, delCache } from '../../helpers/redis.js'
import {
  getAuthCookieClearOptions,
  getAuthCookieOptions
} from '../../helpers/auth-cookies.js'
import type { MenuNode } from '../../types/index.js'
import {
  ChangePasswordRequest,
  LoginRequest,
  ResetPasswordRequest
} from './type.js'
import bcrypt from 'bcrypt'
import prisma from '../../db/client.js'
import { createId } from '@paralleldrive/cuid2'

function buildMenuTree(
  allMenus: any[],
  assignedMenuCodes: string[],
  accessMap?: Record<string, any>
): MenuNode[] {
  const assignedMenuSet = new Set(assignedMenuCodes)
  const menuMap: Record<string, MenuNode> = {}

  allMenus.forEach((m: any) => {
    const acc = accessMap ? accessMap[m.code] || {} : {}
    menuMap[m.code] = {
      id: m.id,
      name: m.name,
      code: m.code,
      path: m.path,
      permissions: {
        index: acc.index ?? false,
        view: acc.view ?? false,
        insert: acc.insert ?? false,
        update: acc.can_update ?? false,
        delete: acc.delete ?? false,
        export: acc.export ?? false
      },
      children: []
    }
  })

  const access: MenuNode[] = []
  allMenus.forEach((m: any) => {
    const node = menuMap[m.code]
    if (m.parent_code) {
      const parent = menuMap[m.parent_code]
      if (parent && assignedMenuSet.has(m.code)) {
        parent.children!.push(node)
      }
    } else if (
      assignedMenuSet.has(m.code) ||
      (node.children?.length ?? 0) > 0
    ) {
      access.push(node)
    }
  })

  return access.map((a) => {
    if (a.children?.length === 0) delete a.children
    return a
  })
}

class Controller {
  static async login(req: Request, res: Response): Promise<Response> {
    try {
      const data: LoginRequest = await validateRequest(loginSchema, req)

      const user = await prisma.user.findFirst({
        where: { username: data.username },
        include: {
          role: {
            select: {
              id: true,
              name: true,
              status: true,
              roleAccesses: {
                include: {
                  menuCode: true
                }
              }
            }
          }
        }
      })

      if (!user) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'Username or password not valid'
        }
      }

      if (user.deleted_at !== null) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'User account not active '
        }
      }

      const validatedPassword = await bcrypt.compare(
        data.password,
        user.password
      )
      if (!validatedPassword) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'Username or password not valid'
        }
      }

      if (!user.role || user.role.status !== 'active') {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'User role not active'
        }
      }

      const payload = {
        id: user.id,
        name: user.name,
        username: user.username
      }

      const accessToken = JWT.generateToken(payload)
      const refreshToken = createId()
      const rememberMe = data.remember_me ?? false

      await setCacheWithTTL(
        `refresh_token:${refreshToken}`,
        {
          user_id: user.id,
          remember_me: rememberMe
        },
        rememberMe ? JWT.getRefreshTokenExpirySeconds() : 24 * 60 * 60
      )

      const refreshCookieOptions = getAuthCookieOptions(
        rememberMe ? JWT.getRefreshTokenMaxAge() : undefined
      )

      res.cookie('refresh_token', refreshToken, refreshCookieOptions)

      const accessCookieOptions = getAuthCookieOptions(
        rememberMe ? JWT.getJwtMaxAge() : undefined
      )

      res.cookie('access_token', accessToken, accessCookieOptions)

      const body = api(
        { access_token: accessToken, refresh_token: refreshToken },
        HttpStatusCode.Ok,
        { req }
      )
      body.message = 'Login success'

      // This activity log in progress
      // captureActivity(req, {
      //   module: 'Auth',
      //   action: 'Login',
      //   description: t(req, 'activity_log.login', [user.username])
      // })
      // if (req.activityLog) {
      //   req.activityLog.user_id = user.id
      // }

      return res.status(HttpStatusCode.Ok).json(body)
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      return res.status(code).json(api(null, code, { err }))
    }
  }

  static async logout(req: Request, res: Response): Promise<Response> {
    try {
      const refreshToken =
        req.cookies.refresh_token ||
        (typeof req.headers['x-refresh-token'] === 'string'
          ? req.headers['x-refresh-token']
          : undefined)

      if (refreshToken) {
        await delCache(`refresh_token:${refreshToken}`)
      }

      for (const options of getAuthCookieClearOptions()) {
        res.clearCookie('access_token', options)
        res.clearCookie('refresh_token', options)
      }

      let usernameToLog = 'Unknown'
      let userIdToLog = null
      const token = req.cookies.access_token
      if (token) {
        try {
          const decoded = JWT.verifyToken(token) as any
          if (decoded && decoded.username) {
            usernameToLog = decoded.username
            userIdToLog = decoded.id
          }
        } catch (e) {
          // Ignore error since token could be expired or invalid during logout
        }
      }

      // This activtiy log in progress
      // captureActivity(req, {
      //   module: 'Auth',
      //   action: 'Logout',
      //   description: t(req, 'activity_log.logout', [usernameToLog])
      // })
      // if (req.activityLog) {
      //   req.activityLog.user_id = userIdToLog
      // }

      return res
        .status(HttpStatusCode.Ok)
        .json(
          api({ data: null, message: 'Logout succesfuly' }, HttpStatusCode.Ok)
        )
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      return res.status(code).json(api(null, code, { err }))
    }
  }

  static async getMe(req: Request, res: Response): Promise<Response> {
    try {
      const user = await prisma.user.findUnique({
        where: {
          id: req.user!.id
        },
        include: {
          role: {
            include: {
              roleAccesses: {
                include: {
                  menuCode: true
                }
              }
            }
          }
        }
        // include: [
        //   {
        //     model: db.Role,
        //     as: 'role',
        //     include: [
        //       {
        //         model: db.RoleAccess,
        //         as: 'role_accesses',
        //         include: [{ model: db.Menu, as: 'menu' }]
        //       }
        //     ]
        //   }
        // ]
      })

      if (!user) {
        throw {
          code: HttpStatusCode.NotFound,
          message: 'User not found'
        }
      }

      const roleCode = user.role?.code ?? ''
      const isSuperadmin =
        roleCode === 'ADMIN' ||
        (user.role?.name ?? '').toLowerCase() === 'administrator'

      const allMenus = await prisma.menu.findMany({
        select: {
          id: true,
          name: true,
          code: true,
          parent_code: true,
          sequence: true,
          path: true
        },
        orderBy: {
          sequence: 'asc'
        }
      })
      // attributes: ['id', 'name', 'code', 'parent_code', 'sequence', 'path'],
      // order: [['sequence', 'ASC']]

      const assignedMenuCodes =
        user.role?.roleAccesses?.map((ra: any) => ra.menuCode) ?? []
      const accessMap: Record<string, any> = {}
      user.role?.roleAccesses?.forEach((ra: any) => {
        accessMap[ra.menuCode] = ra
      })
      const finalAccess = buildMenuTree(allMenus, assignedMenuCodes, accessMap)

      const result = {
        id: user.id,
        name: user.name,
        username: user.username,
        is_superadmin: isSuperadmin,
        role_id: user.role?.id ?? null,
        role_name: user.role?.name ?? 'none',
        remember_me: req.remember_me === true || req.remember_me === 'true',
        access: finalAccess
      }

      return res
        .status(HttpStatusCode.Ok)
        .json(api(result, HttpStatusCode.Ok, { req }))
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      return res.status(code).json(api(null, code, { err }))
    }
  }

  static async changePassword(req: Request, res: Response): Promise<Response> {
    try {
      const data: ChangePasswordRequest = await validateRequest(
        changePasswordSchema,
        req
      )

      const currentUser = await prisma.user.findUnique({
        where: {
          id: req.user!.id
        }
      })
      if (!currentUser) {
        throw {
          code: HttpStatusCode.NotFound,
          message: 'User not found'
        }
      }

      if (!currentUser.is_need_reset_password) {
        if (!data.old_password) {
          throw {
            code: HttpStatusCode.BadRequest,
            message: 'Old password required!'
          }
        }

        const isValidOldPassword = await bcrypt.compare(
          data.old_password,
          currentUser.password
        )
        if (!isValidOldPassword) {
          throw {
            code: HttpStatusCode.BadRequest,
            message: 'Old password not valid'
          }
        }
      }

      const isSameAsOld = await bcrypt.compare(
        data.new_password,
        currentUser.password
      )
      if (isSameAsOld) {
        throw {
          code: HttpStatusCode.BadRequest,
          message: 'Old password and new password are same password'
        }
      }

      const newPasswordHash = await bcrypt.hash(data.new_password, 10)

      await prisma.user.update({
        where: {
          id: currentUser.id
        },
        data: {
          password: newPasswordHash,
          is_need_reset_password: false
        }
      })

      // Activity log in progress
      // captureActivity(req, {
      //   module: 'Auth',
      //   action: 'Change Password',
      //   description: t(req, 'activity_log.update', [
      //     'Auth Password',
      //     currentUser.username
      //   ]),
      //   before: null,
      //   after: { username: currentUser.username }
      // })

      return res
        .status(HttpStatusCode.Ok)
        .json(
          api(
            { data: null, message: 'Password changed succesfully' },
            HttpStatusCode.Ok
          )
        )
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      return res.status(code).json(api(null, code, { err }))
    }
  }

  static async resetPassword(req: Request, res: Response): Promise<Response> {
    try {
      const data: ResetPasswordRequest = await validateRequest(
        resetPasswordSchema,
        req
      )

      const currentUser = await prisma.user.findUnique({
        where: {
          id: req.user!.id
        }
      })

      if (!currentUser) {
        throw {
          code: HttpStatusCode.NotFound,
          message: 'User not found'
        }
      }

      if (currentUser.deleted_at !== null) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'Account not active'
        }
      }

      if (currentUser.is_need_reset_password) {
        const newPasswordHash = await bcrypt.hash(data.new_password, 10)

        await prisma.user.update({
          where: {
            id: currentUser.id
          },
          data: {
            password: newPasswordHash,
            is_need_reset_password: false,
            updated_at: new Date()
          }
        })

        // Activity log in progress
        // captureActivity(req, {
        //   module: 'Auth',
        //   action: 'Reset Password',
        //   description: t(req, 'activity_log.update', [
        //     'Auth Password Reset',
        //     currentUser.username
        //   ]),
        //   before: null,
        //   after: { username: currentUser.username }
        // })
      }

      return res
        .status(HttpStatusCode.Ok)
        .json(
          api(
            { data: null, message: 'Password changed succesfully' },
            HttpStatusCode.Ok
          )
        )
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      return res.status(code).json(api(null, code, { err }))
    }
  }
}

export default Controller
