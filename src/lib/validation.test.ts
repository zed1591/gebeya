import { describe, it, expect } from 'vitest'
import { validators, formatPhone } from './validation'

describe('validators', () => {
  it('validates email correctly', () => {
    expect(validators.email('test@example.com')).toBe(true)
    expect(validators.email('invalid-email')).toBe(false)
    expect(validators.email('')).toBe(false)
  })

  it('validates Ethiopian phone numbers (Ethio Telecom and Safaricom)', () => {
    // Ethio Telecom (9)
    expect(validators.phone('0911223344')).toBe(true)
    expect(validators.phone('+251911223344')).toBe(true)
    expect(validators.phone('+251 911 22 33 44')).toBe(true)
    expect(validators.phone('0911-223-344')).toBe(true)

    // Safaricom Ethiopia (7)
    expect(validators.phone('0711223344')).toBe(true)
    expect(validators.phone('+251711223344')).toBe(true)
    expect(validators.phone('0712 34 56 78')).toBe(true)

    // Invalid numbers
    expect(validators.phone('123456')).toBe(false)
    expect(validators.phone('')).toBe(false)
    expect(validators.phone('0811223344')).toBe(false)
  })

  it('validates buyer contact (phone, email, telegram handle)', () => {
    expect(validators.contact('0911223344')).toBe(true)
    expect(validators.contact('+251911223344')).toBe(true)
    expect(validators.contact('buyer@example.com')).toBe(true)
    expect(validators.contact('@ethio_artisan')).toBe(true)
    expect(validators.contact('invalid')).toBe(false)
    expect(validators.contact('')).toBe(false)
  })

  it('validates full name having at least first and last name', () => {
    expect(validators.fullName('Abebe Bikila')).toBe(true)
    expect(validators.fullName('Abebe')).toBe(false)
  })

  it('validates address length', () => {
    expect(validators.address('Bole Subcity, House 123, Addis Ababa')).toBe(true)
    expect(validators.address('Short')).toBe(false)
  })

  it('formats phone correctly', () => {
    expect(formatPhone('911223344')).toBe('0911223344')
    expect(formatPhone('+251911223344')).toBe('+251911223344')
  })
})
