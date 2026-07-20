import pino from 'pino'
import pinoHttp from 'pino-http'

const isProduction = process.env.NODE_ENV === 'production'

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.old_password',
      'req.body.new_password',
      'req.body.confirm_password',
      'req.body.token',
      'res.headers["set-cookie"]'
    ],
    remove: true
  },
  transport: !isProduction
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          messageFormat: '{msg}'
        }
      }
    : undefined
})

export const httpLogger = pinoHttp({
  logger,
  customLogLevel: function (req, res, err) {
    if (res.statusCode >= 400 && res.statusCode < 500) {
      return 'warn'
    } else if (res.statusCode >= 500 || err) {
      return 'error'
    } else if (res.statusCode >= 300 && res.statusCode < 400) {
      return 'silent'
    }
    return 'info'
  },
  customSuccessMessage: function (req, res) {
    if (res.statusCode === 404) {
      return 'Not Found'
    }
    return `[${req.method}] ${req.url} completed`
  },
  customErrorMessage: function (req, res, err) {
    return `[${req.method}] ${req.url} failed with message: ${err.message}`
  },
  serializers: {
    req(req) {
      return {
        method: req.method,
        url: req.url,
        query: req.query,
        params: req.params,
        body: req.raw?.body
      }
    },
    res(res) {
      return {
        statusCode: res.statusCode
      }
    }
  }
})
