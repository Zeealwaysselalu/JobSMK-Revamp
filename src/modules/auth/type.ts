export interface ResetPasswordRequest {
  new_password: string
  confirm_password: string
}

export interface ChangePasswordRequest {
  old_password: string
  new_password: string
  confirm_password: string
}

export interface LoginRequest {
  username: string
  password: string
  remember_me: boolean
  captcha_token?: string
}
