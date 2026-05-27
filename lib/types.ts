export type UserRole = 'employee' | 'manager' | 'admin'

export type ItemCategory = 'laptop' | 'screen' | 'software' | 'peripheral' | 'other'

export type RequestStatus = 'pending' | 'approved' | 'rejected'

export interface Profile {
  id: string
  full_name: string
  role: UserRole
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface InventoryItem {
  id: string
  item_name: string
  category: ItemCategory
  total_stock: number
  available_stock: number
  description: string | null
  created_at: string
  updated_at: string
}

export interface Request {
  id: string
  employee_id: string
  item_id: string
  quantity: number
  status: RequestStatus
  attachment_path: string | null
  notes: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface User {
  id: string
  email: string
  user_metadata?: {
    full_name?: string
  }
}
