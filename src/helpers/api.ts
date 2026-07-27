import { HttpStatusCode } from 'axios'
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client'
import { Request } from 'express'
import * as Sentry from '@sentry/node'

type Paginate = {
  per_page: number
  current_page: number
  total_row: number
  total_page: number
}

type Result = {
  success: boolean
  message: string
  metadata: Paginate | {}
  data: unknown
}

type ResultParams = {
  err?: Error | PrismaClientKnownRequestError | null
  req?: Request
}

export function api(
  res: any,
  code: HttpStatusCode,
  { err = null }: ResultParams = {}
): Result {
  let metadata: Result['metadata'] = {}
  let message = 'success'

  if (err && code !== HttpStatusCode.Ok) {
    message = err.message

    if (
      code >= HttpStatusCode.InternalServerError ||
      err instanceof PrismaClientKnownRequestError ||
      (typeof (err as any).code === 'string' &&
        (err as any).code.startsWith('P'))
    ) {
      const mode = process.env.MODE || process.env.NODE_ENV
      if (mode === 'production') {
        Sentry.captureException(err)
      }
    }

    if (
      err instanceof PrismaClientKnownRequestError ||
      (err &&
        (typeof (err as any).clientVersion === 'string' ||
          (typeof (err as any).code === 'string' &&
            (err as any).code.startsWith('P'))))
    ) {
      message = `Internal Server error: ${(err as any).code}`
    }

    if (err.name === 'schema-validator' && Array.isArray(err)) {
      message = err[0].msg
    }
  } else if (res && typeof res === 'object' && 'data' in (res as any)) {
    if (res.message) {
      message = res.message
    }

    if (res.per_page && res.page) {
      const perPage = Number(res.per_page) || 10
      const page = Number(res.page) || 1

      metadata = {
        per_page: perPage,
        current_page: page,
        total_row: res.count,
        total_page: Math.ceil(res.count / perPage)
      }
    }

    res = res.data
  }

  return {
    success: code >= 200 && code < 300,
    message: message,
    metadata: metadata,
    data: res
  }
}

export function prismaPaginate(page: number, perPage: number) {
  return {
    skip: (page - 1) * perPage,
    take: perPage,
    include: {
      _count: true
    }
  }
}
