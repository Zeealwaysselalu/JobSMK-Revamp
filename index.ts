import express, {
  Express,
  Request,
  Response,
  ErrorRequestHandler
} from 'express'
import dotenv from 'dotenv'
import { httpLogger, logger } from './src/config/logger.js'
import cors, { CorsOptionsDelegate } from 'cors'
import { createServer } from 'http'
import cookieParser from 'cookie-parser'
import routes from './src/routes.js'

dotenv.config()

process.env.TZ = 'Asia/Jakarta'

const app: Express = express()
const port = process.env.PORT || 3000
const mode = process.env.MODE || process.env.NODE_ENV

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)
const corsOptions: CorsOptionsDelegate = (req, callback) => {
  const origin = req.headers.origin
  const clientType = req.headers['x-client-type'] || null

  if (mode !== 'local' && origin && allowedOrigins.includes(origin)) {
    callback(null, { origin: true, credentials: true })
  } else if (mode === 'local') {
    callback(null, { origin: true, credentials: true })
  } else if (clientType === 'mobile') {
    callback(null, { origin: true, credentials: true })
  } else {
    callback(new Error('Not allowed by CORS'))
  }
}

app.use(cors(corsOptions))

app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(httpLogger)
app.use(cookieParser())

app.use((req, res, next) => {
  res.setTimeout(30 * 1000, () => {
    if (!res.headersSent) {
      res.status(408).json({
        message: 'Request timeout'
      })
    }
  })
  next()
})

app.get('/', (req: Request, res: Response) => {
  res.json({ message: 'damn, you hit it!!' })
})

app.use('/api/v1', routes)

app.use(((err, req, res, next) => {
  if (err.message === 'Not allowed by CORS') {
    res.status(401).json({
      status: '401',
      message: 'CORS policy: This origin is not allowed'
    })
    return
  }

  next(err)
}) as ErrorRequestHandler)

app.use((req: Request, res: Response) => {
  res.status(404).json({ status: '404', message: 'API not found' })
})

const server = createServer(app)

server.setTimeout(30 * 1000)

server.listen(port, () => {
  logger.info(`🚀 Server is running on http://localhost:${port}`)
  logger.info(`📝 Environment: ${process.env.NODE_ENV || 'development'}`)
})

export default app
