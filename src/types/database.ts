export interface Product {
  id: string
  name: string
  description: string
  price: number
  compare_at_price?: number
  /** The cover image kept for older product cards and integrations. */
  image_url: string | null
  /** Ordered product gallery. The first image is the cover image. */
  image_urls?: string[]
  video_url?: string
  status?: 'draft' | 'active' | 'archived'
  sku?: string
  brand?: string
  tags?: string[]
  material?: string
  dimensions?: string
  weight_grams?: number
  delivery_days?: number
  return_policy?: string
  published_at?: string
  updated_at?: string
  category_id: string
  vendor_id?: string
  stock: number
  low_stock_threshold?: number
  created_at: string
  category?: Category
  vendor?: Vendor
  reviews?: Review[]
  avg_rating?: number
  review_count?: number
}

export interface ProductVariant {
  id: string
  product_id: string
  name: string
  value: string
  price_delta: number
  stock: number
  sku?: string
  created_at: string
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

export interface VendorLedgerEntry {
  id: string
  vendor_id: string
  order_id?: string
  amount: number
  status: 'earned' | 'paid'
  created_at: string
  order?: { id: string; total: number; created_at: string; status: string }
}

export interface Payment {
  id: string
  order_id: string
  user_id?: string
  method: 'telebirr' | 'cbebirr' | 'mpesa' | 'cod' | 'card'
  amount: number
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cancelled'
  provider_reference?: string
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface Notification {
  id: string
  user_id: string
  type: string
  title: string
  body?: string
  read: boolean
  created_at: string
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
  variant_label?: string
  unit_price?: number
  created_at: string
  product?: Product
}

export interface Order {
  id: string
  user_id: string
  total: number
  subtotal?: number
  discount?: number
  coupon_code?: string
  vendor_earnings?: number
  platform_fee?: number
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  shipping_address: string
  city: string
  phone: string
  payment_method?: string
  payment_status?: 'pending' | 'processing' | 'completed' | 'failed' | 'refunded' | 'cod'
  created_at: string
  order_items?: OrderItem[]
  tracking?: OrderTracking[]
}

export interface Coupon {
  id: string
  code: string
  description?: string
  discount_type: 'percent' | 'fixed'
  discount_value: number
  min_order: number
  max_discount?: number
  active: boolean
  starts_at?: string
  expires_at?: string
  usage_limit?: number
  times_used: number
  created_by?: string
  created_at: string
}

export interface RefundRequest {
  id: string
  order_id: string
  user_id: string
  reason: string
  status: 'requested' | 'approved' | 'rejected' | 'refunded'
  amount: number
  admin_note?: string
  reviewed_by?: string
  created_at: string
  reviewed_at?: string
  order?: Order
}

export interface AuditLog {
  id: string
  admin_user_id?: string
  action: string
  entity: string
  entity_id?: string
  details?: Record<string, any>
  created_at: string
}

export interface SupportTicket {
  id: string
  user_id: string
  subject: string
  message: string
  status: 'open' | 'pending' | 'resolved' | 'closed'
  priority: 'low' | 'normal' | 'high' | 'urgent'
  admin_reply?: string
  replied_by?: string
  created_at: string
  updated_at: string
}

export interface Bundle {
  id: string
  name: string
  description?: string
  image_url?: string
  product_ids: string[]
  discount_type: 'percent' | 'fixed'
  discount_value: number
  active: boolean
  created_at: string
}

export interface OrderItem {
  id: string
  order_id: string
  product_id: string
  quantity: number
  price: number
  variant_label?: string
  unit_price?: number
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
