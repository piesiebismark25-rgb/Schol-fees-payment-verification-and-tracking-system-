export type Permission = string

export interface User {
  id: number
  full_name: string
  email: string | null
  phone: string | null
  status: 'active' | 'inactive'
  role: { slug: string; name: string; is_staff: boolean }
  permissions: Permission[]
  must_change_password: boolean
  last_login_at: string | null
}

export interface Institution {
  name: string
  short_name: string
  logo_path: string
  motto: string
  phone: string
  email: string
}
