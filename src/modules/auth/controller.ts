import { RequestHandler } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import prisma from '../../db/client.js'
import { validateRequest } from '../../helpers/validation.js'
import { api } from '../../helpers/api.js'
import { HttpStatusCode } from 'axios'
import { LoginSchema, ChangePasswordSchema } from './schema.js'

export const login: RequestHandler = async (req, res): Promise<void> => {
  try {
    const data = validateRequest(LoginSchema, req)

    const user = await prisma.user.findUnique({
      where: { username: data.username }
    })
    if (!user || user.deleted_at) {
      throw {
        code: HttpStatusCode.Unauthorized,
        message: 'Invalid credentials or inactive account'
      }
    }

    const isValidPassword = await bcrypt.compare(data.password, user.password)
    if (!isValidPassword) {
      throw {
        code: HttpStatusCode.Unauthorized,
        message: 'Invalid credentials'
      }
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role_id },
      process.env.JWT_SECRET as string,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any }
    )

    res.json(
      api(
        {
          token,
          user: {
            id: user.id,
            name: user.name,
            username: user.username,
            role_id: user.role_id
          }
        },
        HttpStatusCode.Ok
      )
    )
  } catch (error: any) {
    const code = error.code || HttpStatusCode.InternalServerError
    res.status(code).json(api(null, code, { err: error }))
  }
}

export const logout: RequestHandler = async (req, res): Promise<void> => {
  res.json(api({ data: null, message: 'Logout successful' }, HttpStatusCode.Ok))
}

export const changePassword: RequestHandler = async (
  req: any,
  res
): Promise<void> => {
  try {
    const data = validateRequest(ChangePasswordSchema, req as any)
    const userId = (req as any).user?.id

    if (!userId) {
      throw { code: HttpStatusCode.Unauthorized, message: 'Unauthorized' }
    }

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) {
      throw { code: HttpStatusCode.NotFound, message: 'User not found' }
    }

    const isValidPassword = await bcrypt.compare(
      data.old_password,
      user.password
    )
    if (!isValidPassword) {
      throw { code: HttpStatusCode.BadRequest, message: 'Invalid old password' }
    }

    const hashedPassword = await bcrypt.hash(data.new_password, 10)
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword }
    })

    res.json(
      api(
        { data: null, message: 'Password updated successfully' },
        HttpStatusCode.Ok
      )
    )
  } catch (error: any) {
    const code = error.code || HttpStatusCode.InternalServerError
    res.status(code).json(api(null, code, { err: error }))
  }
}

export const getMe: RequestHandler = async (req: any, res): Promise<void> => {
  try {
    const userId = (req as any).user?.id

    if (!userId) {
      throw { code: HttpStatusCode.Unauthorized, message: 'Unauthorized' }
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true
      }
    })

    if (!user || user.deleted_at) {
      throw {
        code: HttpStatusCode.NotFound,
        message: 'User not found or inactive'
      }
    }

    const { password, created_at, updated_at, deleted_at, role, ...baseUser } =
      user

    let cleanRole = null
    if (role) {
      const {
        id,
        status,
        created_at: rc,
        updated_at: ru,
        deleted_at: rd,
        ...restRole
      } = role
      cleanRole = restRole
    }

    res.json(api({ ...baseUser, role: cleanRole }, HttpStatusCode.Ok))
  } catch (error: any) {
    const code = error.code || HttpStatusCode.InternalServerError
    res.status(code).json(api(null, code, { err: error }))
  }
}
