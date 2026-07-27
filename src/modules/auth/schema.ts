import { z } from 'zod'

export const LoginSchema = z.object({
  username: z
    .string({
      error: 'Username is required'
    })
    .min(3, 'Username must be at least 3 characters long'),
  password: z
    .string({
      error: 'Password is required'
    })
    .min(4, 'Password must be at least 4 characters long')
})

export type LoginInput = z.infer<typeof LoginSchema>

export const ChangePasswordSchema = z
  .object({
    old_password: z
      .string({
        error: 'Old password is required'
      })
      .min(4, 'Old password must be at least 4 characters long'),
    new_password: z
      .string({
        error: 'New password is required'
      })
      .min(8, 'New password must be at least 8 characters long'),
    confirm_new_password: z
      .string({
        error: 'Password confirmation is required'
      })
      .min(8, 'Confirm password must be at least 8 characters long')
  })
  .refine((data) => data.new_password === data.confirm_new_password, {
    error: 'Passwords do not match',
    path: ['confirm_new_password']
  })

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>
