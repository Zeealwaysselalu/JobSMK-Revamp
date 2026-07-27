import { Router } from 'express'
import { login, logout, changePassword, getMe } from './controller.js'
import { authentication } from '../../middleware/auth.js'

const router = Router()

router.post('/login', login)
router.post('/logout', authentication, logout)
router.post('/change-password', authentication, changePassword)
router.get('/me', authentication, getMe)

export default router
