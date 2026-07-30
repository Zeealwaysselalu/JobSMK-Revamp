import { z } from 'zod'

const loginSchema = z.object({
  username: z.string().trim().min(1, 'Please fill username input type'),
  password: z.string().min(1, 'Please fill password'),
  remember_me: z.boolean().optional().default(false),
  captcha_token: z.string().optional()
})

const changePasswordSchema = z
  .object({
    old_password: z.string().min(1, 'Old password required'),
    new_password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string().min(1, 'Please confirm your new password')
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password']
  })

const resetPasswordSchema = z
  .object({
    new_password: z
      .string({ error: 'New password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(20, 'Password must be at most 20 characters'),
    confirm_password: z
      .string({ error: 'Confirm password is required' })
      .min(1, 'Please confirm your new password')
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password']
  })

export { loginSchema, changePasswordSchema, resetPasswordSchema }
