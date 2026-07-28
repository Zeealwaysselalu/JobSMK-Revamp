import { Request, Response, NextFunction } from 'express'
import { HttpStatusCode } from 'axios'
import { api } from '../helpers/api.js'
import prisma from '../db/client.js'
import type { AuthRoleAccess } from '../types/index.js'


type AccessMethod = 'index' | 'view' | 'insert' | 'update' | 'delete'

function hasAccessPermission(
  roleAccess: Pick<
    AuthRoleAccess,
    'index' | 'view' | 'insert' | 'update' | 'delete'
  >,
  method: AccessMethod
): boolean {
  const permissionMap = {
    index: roleAccess.index,
    view: roleAccess.view,
    insert: roleAccess.insert,
    update: roleAccess.update,
    delete: roleAccess.delete
  }

  return Boolean(permissionMap[method])
}

function findRoleAccess(
  roleAccesses: AuthRoleAccess[] | undefined,
  menuCode: string
): AuthRoleAccess | undefined {
  return roleAccesses?.find((roleAccess) => roleAccess.menu_code === menuCode)
}

async function isSuperadminRole(roleId: string): Promise<boolean> {
  const role = await prisma.role.findFirst({
    where: {
      id: roleId
    },
    select: {
      code: true,
      name: true
    }
  })

  return (
    role?.code === 'ADMIN' ||
    (role?.name ?? '').toLowerCase() === 'administrator'
  )
}

async function shouldBypassPermission(req: Request): Promise<boolean> {
  if (req.isSuperAdmin === true) {
    return true
  }

  if (req.isSuperAdmin === false) {
    return false
  }

  if (!req.user?.role_id) {
    return false
  }

  return isSuperadminRole(req.user.role_id)
}

export const authorize =
  (menuCode: string, method: AccessMethod) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'Unauthorized'
        }
      }

      if (!req.user.role_id) {
        throw {
          code: HttpStatusCode.Forbidden,
          message: 'Role not found'
        }
      }

      if (await shouldBypassPermission(req)) {
        return next()
      }

      const inMemoryAccess = findRoleAccess(req.user.role_accesses, menuCode)
      if (inMemoryAccess) {
        if (!hasAccessPermission(inMemoryAccess, method)) {
          throw {
            code: HttpStatusCode.Forbidden,
            message: 'User not have permission'
          }
        }

        return next()
      }

      const roleAccess = await prisma.role_Accesses.findFirst({
        where: {
            role_id: req.user.role_id,
            menu_code: menuCode
        }
      })

      if (!roleAccess) {
        throw {
          code: HttpStatusCode.Forbidden,
          message: 'Access denied'
        }
      }

      if (!hasAccessPermission(roleAccess, method)) {
        throw {
          code: HttpStatusCode.Forbidden,
          message: 'Role has not permissions'
        }
      }

      return next()
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      res.status(code).json(
        api(null, code, {
          err
        })
      )
    }
  }

export const authorizeAny =
  (menuCodes: string[], method: AccessMethod = 'index') =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw {
          code: HttpStatusCode.Unauthorized,
          message: 'Unauthorized'
        }
      }

      if (!req.user.role_id) {
        throw {
          code: HttpStatusCode.Forbidden,
          message: 'Role not found  '
        }
      }

      if (await shouldBypassPermission(req)) {
        return next()
      }

      if (req.user.role_accesses?.length) {
        const hasPermission = menuCodes.some((menuCode) => {
          const roleAccess = findRoleAccess(req.user!.role_accesses, menuCode)
          return roleAccess ? hasAccessPermission(roleAccess, method) : false
        })

        if (!hasPermission) {
          throw {
            code: HttpStatusCode.Forbidden,
            message: 'User not have permission'
          }
        }

        return next()
      }

      const roleAccessList = await prisma.role_Accesses.findMany({
        where: {
            role_id: req.user.role_id, 
            menu_code: { in: menuCodes }
        }
      })

      const hasPermission = roleAccessList.some((roleAccess) =>
        hasAccessPermission(roleAccess, method)
      )

      if (!hasPermission) {
        throw {
          code: HttpStatusCode.Forbidden,
          message: 'User not have permission'
        }
      }

      return next()
    } catch (err: any) {
      console.error(err)
      const code = err?.code ?? HttpStatusCode.InternalServerError
      res.status(code).json(
        api(null, code, {
          err
        })
      )
    }
  }
