export interface Product {
  id: string
  name: string
  description: string
  price: number
  compare_at_price?: number
  image_url: string
  video_url?: string
  category_id: string
  vendor_id?: string
  stock: number
  created_at: string
  category?: Category
  vendor?: Vendor
  reviews?: Review[]
  avg_rating?: number
  review_count?: number
}

export interface Vendor {
  id: string
  user_id: string
  shop_name: string
  shop_slug: string
  description?: string
  business_type?: string
  years_in_business?: number
  tax_id?: string
  website?: string
  logo_url?: string
  banner_url?: string
  location?: string
  city: string
  phone?: string
  email?: string
  is_approved: boolean
  is_active: boolean
  status?: 'pending' | 'approved' | 'rejected'
  rejected_at?: string
  rejection_reason?: string
  commission_rate: number
  total_sales: number
  total_orders: number
  rating: number
  review_count: number
  created_at: string
  updated_at: string
}

export interface VendorBankDetails {
  id: string
  vendor_id: string
  bank_name?: string
  account_name?: string
  account_number?: string
  mobile_money_provider?: string
  mobile_money_number?: string
  created_at: string
}

export interface VendorPayout {
  id: string
  vendor_id: string
  amount: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  payment_method?: string
  payment_reference?: string
  created_at: string
  processed_at?: string
}

export interface Category {
  id: string
  name: string
  description: string
  image_url: string
  created_at: string
}

export interface User {
  id: string
  email: string
  full_name: string
  phone: string
  address: string
  city: string
  preferences?: Record<string, any>
  created_at: string
}

export interface CartItem {
  id: string
  user_id: string
  product_id: string
  quantity: number
  created_at: string
  product?: Product
}

export interface Order {
  id: string
  user_id: string
  total: number
  vendor_earnings?: number
  platform_fee?: number
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  shipping_address: string
  city: string
  phone: string
  payment_method?: string
  created_at: string
  order_items?: OrderItem[]
  tracking?: OrderTracking[]
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  product?: Product
}

export interface Review {
  id: string
  user_id: string
  product_id: string
  rating: number
  comment: string
  created_at: string
  user?: { full_name: string }
}

export interface WishlistItem {
  id: string
  user_id: string
  product_id: string
  created_at: string
  product?: Product
}

export interface OrderTracking {
  id: string
  order_id: string
  status: string
  note: string
  created_at: string
}
