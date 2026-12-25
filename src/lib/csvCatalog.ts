export interface ParsedCsvProduct {
  name: string
  price: number
  stock: number
  category: string
  description: string
  image_url: string
  valid: boolean
  error?: string
}

export const CSV_TEMPLATE = [
  'name,price,stock,category,description,image_url',
  '"Wireless Studio Headphones",6500,25,"Electronics & Tech","Noise-isolating Bluetooth headphones with 40h battery","/images/product-headphones.jpg"',
  '"Industrial Hand Tool Set",4200,15,"Tools & Industrial","Heavy-duty hardened steel pliers and wrench set","/images/product-tools.jpg"',
].join('\n')

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

export function parseProductCsv(text: string): ParsedCsvProduct[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length < 2) return []

  const header = parseCsvLine(lines[0]).map(h => h.toLowerCase())
  const idx = (key: string) => header.indexOf(key)

  const nameIdx = idx('name')
  const priceIdx = idx('price')
  const stockIdx = idx('stock')
  const catIdx = idx('category')
  const descIdx = idx('description')
  const imgIdx = idx('image_url')

  return lines.slice(1).map(line => {
    const cols = parseCsvLine(line)
    const name = nameIdx >= 0 ? (cols[nameIdx] || '') : ''
    const price = priceIdx >= 0 ? Number(cols[priceIdx]) : NaN
    const stock = stockIdx >= 0 ? Number(cols[stockIdx]) : 0
    const category = catIdx >= 0 ? (cols[catIdx] || '') : ''
    const description = descIdx >= 0 ? (cols[descIdx] || '') : ''
    const image_url = imgIdx >= 0 ? (cols[imgIdx] || '') : ''

    if (!name) return { name, price: 0, stock: 0, category, description, image_url, valid: false, error: 'Missing name' }
    if (!Number.isFinite(price) || price <= 0) return { name, price: 0, stock: 0, category, description, image_url, valid: false, error: 'Invalid price' }
    if (!Number.isFinite(stock) || stock < 0) return { name, price, stock: 0, category, description, image_url, valid: false, error: 'Invalid stock' }

    return { name, price, stock: Math.floor(stock), category, description, image_url, valid: true }
  })
}

export function downloadCsvTemplate(): void {
  const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'mudayhub-product-template.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
