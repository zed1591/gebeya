export const validators = {
  email: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  },

  phone: (phone: string): boolean => {
    const phoneRegex = /^(?:\+251|0)9\d{8}$/
    return phoneRegex.test(phone)
  },

  password: (password: string): string | null => {
    if (password.length < 6) return 'Password must be at least 6 characters'
    return null
  },

  fullName: (name: string): boolean => {
    return name.trim().length >= 3 && name.trim().split(' ').length >= 2
  },

  address: (address: string): boolean => {
    return address.trim().length >= 10
  },

  quantity: (qty: number, max: number): boolean => {
    return qty > 0 && qty <= max
  }
}

export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('251')) {
    return '+' + cleaned
  }
  if (cleaned.startsWith('9')) {
    return '0' + cleaned
  }
  return cleaned
}
