import { z, ZodError } from 'zod'
import { Request } from 'express'
import { HttpStatusCode } from 'axios'

export const validateRequest = <T extends z.ZodTypeAny>(
  schema: T,
  req: Request
) => {
  try {
    return schema.parse(req.body)
  } catch (error) {
    if (error instanceof ZodError) {
      const messages = error.issues.map((e: any) => ({
        path: e.path.join('.'),
        message: e.message
      }))

      if (messages[0].path === '') {
        throw {
          code: HttpStatusCode.UnprocessableEntity,
          message: 'Invalid request body'
        }
      }

      throw {
        code: HttpStatusCode.UnprocessableEntity,
        message: `${messages[0].path}: ${messages[0].message}`
      }
    }

    throw error
  }
}
