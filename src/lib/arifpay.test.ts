import { describe, it, expect } from 'vitest'
import { formatEthiopianPhone, ETHIOPIAN_PROVIDERS_CONFIG } from './arifpay'

describe('arifpay mobile payments', () => {
  describe('formatEthiopianPhone', () => {
    it('formats local 09... numbers to 251...', () => {
      expect(formatEthiopianPhone('0911234567')).toBe('251911234567')
    })

    it('formats local 07... numbers (Safaricom) to 251...', () => {
      expect(formatEthiopianPhone('0712345678')).toBe('251712345678')
    })

    it('preserves existing 251 prefix', () => {
      expect(formatEthiopianPhone('251911234567')).toBe('251911234567')
    })

    it('cleans non-numeric characters', () => {
      expect(formatEthiopianPhone('+251 (911) 23-45-67')).toBe('251911234567')
    })

    it('handles bare numbers without leading 0', () => {
      expect(formatEthiopianPhone('911234567')).toBe('251911234567')
    })
  })

  describe('ETHIOPIAN_PROVIDERS_CONFIG', () => {
    it('has configuration for Telebirr, CBE Birr, and M-PESA', () => {
      expect(ETHIOPIAN_PROVIDERS_CONFIG.telebirr.shortCode).toBe('5515')
      expect(ETHIOPIAN_PROVIDERS_CONFIG.cbebirr.shortCode).toBe('847')
      expect(ETHIOPIAN_PROVIDERS_CONFIG.mpesa.shortCode).toBe('8060')
    })
  })
})
