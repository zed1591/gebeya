export interface Product {
  id: string
  name: string
  description: string
  price: number
  compare_at_price?: number
  image_url: string
  category_id: string
  stock: number
  created_at: string
  category?: Category
  reviews?: Review[]
  avg_rating?: number
  review_count?: number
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
