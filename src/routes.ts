import { Router, Request, Response } from 'express'
import authRoutes from './modules/auth/routes.js'

const router = Router()

router.get('/', (req: Request, res: Response) => {
  res.json({
    status: 'success',
    message: 'Welcome to JobSMK API',
    version: '1.0.0'
  })
})

router.use('/auth', authRoutes)

export default router
