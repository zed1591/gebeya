export const validators = {
  email: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email.trim())
  },

  phone: (phone: string): boolean => {
    if (!phone) return false
    // Strip spaces, dashes, parentheses, dots
    const cleaned = phone.trim().replace(/[\s\-\(\)\.]/g, '')
    // Accepts Ethio Telecom (9) and Safaricom Ethiopia (7)
    // Formats: +2519..., +2517..., 2519..., 2517..., 09..., 07..., 9..., 7...
    const phoneRegex = /^(?:\+251|251|0)?[79]\d{8}$/
    return phoneRegex.test(cleaned)
  },

  contact: (contact: string): boolean => {
    if (!contact) return false
    const trimmed = contact.trim()
    // 1. Check if Telegram handle (@username)
    if (/^@[a-zA-Z0-9_]{3,}$/.test(trimmed)) return true
    // 2. Check if Email
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return true
    // 3. Check if Ethiopian Phone
    const cleanedPhone = trimmed.replace(/[\s\-\(\)\.]/g, '')
    if (/^(?:\+251|251|0)?[79]\d{8}$/.test(cleanedPhone)) return true
    return false
  },

  password: (password: string): string | null => {
    if (password.length < 12) return 'Use at least 12 characters.'
    if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) return 'Include both uppercase and lowercase letters.'
    if (!/[0-9]/.test(password)) return 'Include at least one number.'
    if (!/[^A-Za-z0-9]/.test(password)) return 'Include at least one symbol.'
    return null
  },

  fullName: (name: string): boolean => {
    const parts = name.trim().split(/\s+/).filter(Boolean)
    return parts.length >= 2 && name.trim().length >= 3
  },

  address: (address: string): boolean => {
    return address.trim().length >= 6
  },

  quantity: (qty: number, max: number): boolean => {
    return qty > 0 && qty <= max
  }
}

export const formatPhone = (phone: string): string => {
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('251') && cleaned.length === 12) {
    return '+' + cleaned
  }
  if ((cleaned.startsWith('9') || cleaned.startsWith('7')) && cleaned.length === 9) {
    return '0' + cleaned
  }
  return cleaned
}
