declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
      rawBody?: string
      remember_me?: boolean | string
      isSuperAdmin?: boolean
      locale?: string
      setLocale?: (locale: string) => void
      __?: (phrase: string, ...args: any[]) => string
      activityLog?: ActivityLogContext
    }
  }
}

export interface AuthRoleAccess {
  menu_code: string
  index: boolean
  view: boolean
  insert: boolean
  update: boolean
  delete: boolean
}

export interface AuthUser {
  id: string
  name?: string
  username: string
  status?: string
  role_id?: string | null
  role_code?: string | null
  role_name?: string | null
  role_accesses?: AuthRoleAccess[]
}

export interface ActivityLogContext {
  module: string
  action: string
  resource_id?: string | null
  resource_name?: string | null
  description: string
  before_data?: any | null
  after_data?: any | null
  user_id?: string | null
}
