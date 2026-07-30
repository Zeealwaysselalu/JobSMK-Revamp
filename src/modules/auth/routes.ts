import { Router } from 'express'
import Controller from './controller.js'
import { authentication } from '../../middleware/auth.js'

const router = Router()

router.post('/login', Controller.login)
router.post('/logout', authentication, Controller.logout)
router.post('/change-password', authentication, Controller.changePassword)
router.get('/me', authentication, Controller.getMe)

export default router
