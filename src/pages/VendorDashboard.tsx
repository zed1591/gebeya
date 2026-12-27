import { useState, useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Package, DollarSign, ShoppingBag, TrendingUp, Edit, Eye, Store, Plus, X, Upload, Video, AlertCircle, Wallet, Landmark, Loader2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { supabase } from '../lib/supabase'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../hooks/useLanguage'
import ImageWithFallback from '../components/ImageWithFallback'
import CsvImportModal from '../components/CsvImportModal'
import { getVendorBalance, requestPayout, listPayouts, listVendorLedger, saveBankDetails, getBankDetails } from '../lib/payouts'
import { formatPrice, getYoutubeEmbedUrl } from '../lib/utils'
import { getProductImages, isProductImageUrl, MAX_PRODUCT_IMAGES } from '../lib/productImages'
import SEO from '../components/SEO'
import type { Vendor, Product, ProductVariant, Order, OrderItem } from '../types/database'

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

function assertSafeImage(file: File): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.')
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Images must be smaller than 5 MB.')
  }
}

type ProductForm = {
  name: string; description: string; price: string; image_urls: string[]; video_url: string; category_id: string; stock: string
  status: 'draft' | 'active' | 'archived'; sku: string; brand: string; tags: string; material: string; dimensions: string
  weight_grams: string; delivery_days: string; return_policy: string
}

function createEmptyProductForm(): ProductForm {
  return {
    name: '', description: '', price: '', image_urls: [] as string[], video_url: '', category_id: '', stock: '',
    status: 'draft', sku: '', brand: '', tags: '', material: '', dimensions: '',
    weight_grams: '', delivery_days: '', return_policy: ''
  }
}

type EditableVariant = Pick<ProductVariant, 'id' | 'name' | 'value' | 'price_delta' | 'stock' | 'sku'>

export default function VendorDashboard() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const { t } = useLanguage()
  const [vendor, setVendor] = useState<Vendor | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [orders, setOrders] = useState<(OrderItem & { order: Order })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [showProductModal, setShowProductModal] = useState(false)
  const [showCsvImport, setShowCsvImport] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [uploading, setUploading] = useState(false)
  const [productForm, setProductForm] = useState(createEmptyProductForm)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [productVariants, setProductVariants] = useState<EditableVariant[]>([])
  const [variantPresetTab, setVariantPresetTab] = useState<'auto' | 'clothing' | 'shoes' | 'food' | 'custom'>('auto')
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([])
  const [isCustomCategory, setIsCustomCategory] = useState(false)
  const [customCategoryName, setCustomCategoryName] = useState('')
  const [settingsForm, setSettingsForm] = useState({ shop_name: '', description: '', phone: '', email: '', location: '', city: '' })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const logoInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const [balance, setBalance] = useState(0)
  const [payouts, setPayouts] = useState<any[]>([])
  const [ledger, setLedger] = useState<any[]>([])
  const [payoutAmount, setPayoutAmount] = useState('')
  const [payoutMethod, setPayoutMethod] = useState('bank')
  const [requestingPayout, setRequestingPayout] = useState(false)
  const [bankDetails, setBankDetails] = useState({ bank_name: '', account_name: '', account_number: '', mobile_money_provider: '', mobile_money_number: '' })
  const [savingBank, setSavingBank] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)

  useEffect(() => {
    if (!user) return

    const fetchVendorData = async () => {
      // Get vendor profile
      const { data: vendorData } = await supabase
        .from('vendors')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (vendorData) {
        setVendor(vendorData)
        setSettingsForm({
          shop_name: vendorData.shop_name || '',
          description: vendorData.description || '',
          phone: vendorData.phone || '',
          email: vendorData.email || '',
          location: vendorData.location || '',
          city: vendorData.city || ''
        })

        // Payout balance + history + bank details
        setBalance(await getVendorBalance(vendorData.id))
        setPayouts(await listPayouts(vendorData.id))
        setLedger(await listVendorLedger(vendorData.id))
        const bank = await getBankDetails(vendorData.id)
        if (bank) setBankDetails({
          bank_name: bank.bank_name || '',
          account_name: bank.account_name || '',
          account_number: bank.account_number || '',
          mobile_money_provider: bank.mobile_money_provider || '',
          mobile_money_number: bank.mobile_money_number || ''
        })

        // Get vendor's products
        const { data: productsData } = await supabase
          .from('products')
          .select('*, category:categories(*)')
          .eq('vendor_id', vendorData.id)
          .order('created_at', { ascending: false })

        if (productsData) setProducts(productsData)

        // Get orders containing vendor's products
        const { data: orderItemsData } = await supabase
          .from('order_items')
          .select(`
            *,
            order:orders(*)
          `)
          .in('product_id', productsData?.map(p => p.id) || [])

        if (orderItemsData) setOrders(orderItemsData as (OrderItem & { order: Order })[])
      }

      // Get categories
      const { data: cats } = await supabase.from('categories').select('id, name')
      if (cats) setCategories(cats)

      setLoading(false)
    }

    fetchVendorData()
  }, [user])

  if (!user) return <Navigate to="/auth" />
  if (loading) return <div style={{ padding: '4rem', textAlign: 'center' }}>{t('loading')}...</div>
  if (!vendor) return <Navigate to="/become-vendor" />
  if (!vendor.is_approved || vendor.status === 'rejected') {
    const isRejected = vendor.status === 'rejected'
    return (
      <div style={{ padding: '4rem', textAlign: 'center', maxWidth: '600px', margin: '0 auto' }}>
        <SEO title="Vendor Dashboard Status | MudayHub" noindex={true} />
        {isRejected ? (
          <>
            <div style={{
              width: '64px', height: '64px', background: 'var(--error-500)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1.5rem'
            }}>
              <AlertCircle size={32} color="white" />
            </div>
             <h2 style={{ color: 'var(--error-600)', marginBottom: '1rem' }}>{t('applicationRejected')}</h2>
             <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem', lineHeight: 1.6 }}>
               {t('vendorApplicationNotApproved')}
               {vendor.rejection_reason && <><br /><strong>{t('reason')}:</strong> {vendor.rejection_reason}</>}
             </p>
             <p style={{ color: 'var(--gray-500)', marginTop: '1rem', fontSize: '0.875rem' }}>
               {t('updateApplicationOrContactSupport')}
             </p>
          </>
        ) : (
          <>
             <Store size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
             <h2>{t('applicationUnderReview')}</h2>
             <p style={{ color: 'var(--gray-500)', marginTop: '0.5rem' }}>
               {t('vendorApplicationBeingReviewed')}
             </p>
          </>
        )}
      </div>
    )
  }

  const handleImageUpload = async (files: File[]) => {
    const remainingSlots = MAX_PRODUCT_IMAGES - productForm.image_urls.length
    if (remainingSlots <= 0) {
      showToast('error', `A product can have up to ${MAX_PRODUCT_IMAGES} images.`)
      return
    }
    const filesToUpload = files.slice(0, remainingSlots)
    if (filesToUpload.length === 0) return

    setUploading(true)
    try {
      const uploadedUrls = await Promise.all(filesToUpload.map(async file => {
        assertSafeImage(file)
        const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
        const fileName = `product-${crypto.randomUUID()}.${extension}`
        const filePath = `${user.id}/${fileName}`
        const { error: uploadError } = await supabase.storage.from('product-images').upload(filePath, file)
        if (uploadError) throw uploadError
        return supabase.storage.from('product-images').getPublicUrl(filePath).data.publicUrl
      }))

      setProductForm(prev => ({ ...prev, image_urls: [...prev.image_urls, ...uploadedUrls].slice(0, MAX_PRODUCT_IMAGES) }))
      if (files.length > filesToUpload.length) showToast('info', `Only the first ${remainingSlots} image${remainingSlots === 1 ? '' : 's'} were added.`)
    } catch (err: any) {
      console.error('Upload error:', err)
      const msg = String(err?.message || '')
      if (msg.includes('bucket') || msg.includes('row-level security') || msg.includes('not found')) {
        showToast('error', 'Storage bucket not initialized. Please paste an image URL directly below.')
      } else {
        showToast('error', t('failedToUploadImage'))
      }
    } finally {
      setUploading(false)
    }
  }

  const addImageUrl = () => {
    const imageUrl = imageUrlInput.trim()
    if (!isProductImageUrl(imageUrl)) {
      showToast('error', 'Enter a valid http or https image URL.')
      return
    }
    if (productForm.image_urls.includes(imageUrl)) {
      showToast('error', 'This image has already been added.')
      return
    }
    if (productForm.image_urls.length >= MAX_PRODUCT_IMAGES) {
      showToast('error', `A product can have up to ${MAX_PRODUCT_IMAGES} images.`)
      return
    }
    setProductForm(prev => ({ ...prev, image_urls: [...prev.image_urls, imageUrl] }))
    setImageUrlInput('')
  }

  const removeProductImage = (imageUrl: string) => {
    setProductForm(prev => ({ ...prev, image_urls: prev.image_urls.filter(url => url !== imageUrl) }))
  }

  const setCoverImage = (imageUrl: string) => {
    setProductForm(prev => ({ ...prev, image_urls: [imageUrl, ...prev.image_urls.filter(url => url !== imageUrl)] }))
  }

  const updateVariant = (index: number, field: keyof EditableVariant, value: string) => {
    setProductVariants(prev => prev.map((variant, currentIndex) => {
      if (currentIndex !== index) return variant
      if (field === 'stock' || field === 'price_delta') return { ...variant, [field]: Number(value) || 0 }
      return { ...variant, [field]: value }
    }))
  }

  const addVariant = () => {
    setProductVariants(prev => [...prev, { id: crypto.randomUUID(), name: '', value: '', price_delta: 0, stock: Number(productForm.stock) || 10, sku: '' }])
  }

  const addPresetVariant = (name: string, value: string) => {
    const existing = productVariants.find(v => v.name.toLowerCase() === name.toLowerCase() && v.value.toLowerCase() === value.toLowerCase())
    if (existing) {
      setProductVariants(prev => prev.filter(v => v.id !== existing.id))
      return
    }
    const defaultStock = Number(productForm.stock) || 10
    setProductVariants(prev => [...prev, { id: crypto.randomUUID(), name, value, price_delta: 0, stock: defaultStock, sku: '' }])
  }

  const addBatchVariants = (name: string, values: string[]) => {
    const defaultStock = Number(productForm.stock) || 10
    setProductVariants(prev => {
      const existingVals = new Set(prev.filter(v => v.name.toLowerCase() === name.toLowerCase()).map(v => v.value.toLowerCase()))
      const toAdd = values.filter(val => !existingVals.has(val.toLowerCase())).map(val => ({
        id: crypto.randomUUID(),
        name,
        value: val,
        price_delta: 0,
        stock: defaultStock,
        sku: ''
      }))
      return [...prev, ...toAdd]
    })
  }

  const normalizeVariants = () => {
    const seen = new Set<string>()
    return productVariants.map(variant => {
      const name = variant.name.trim()
      const value = variant.value.trim()
      if (!name || !value) throw new Error('Every option needs both a name and a value.')
      if (!Number.isInteger(variant.stock) || variant.stock < 0) throw new Error('Variant stock must be a non-negative whole number.')
      const key = `${name.toLowerCase()}:${value.toLowerCase()}`
      if (seen.has(key)) throw new Error('Each product option must be unique.')
      seen.add(key)
      return { ...variant, name, value, sku: variant.sku?.trim() || null }
    })
  }

  const syncProductVariants = async (productId: string) => {
    const variants = normalizeVariants()
    const { data: existing, error: existingError } = await supabase
      .from('product_variants').select('id').eq('product_id', productId)
    if (existingError) throw existingError

    const variantIds = new Set(variants.map(variant => variant.id))
    const removedIds = (existing || []).map(variant => variant.id).filter(id => !variantIds.has(id))
    if (removedIds.length > 0) {
      const { error } = await supabase.from('product_variants').delete().in('id', removedIds)
      if (error) throw error
    }

    await Promise.all(variants.map(async variant => {
      const payload = { product_id: productId, name: variant.name, value: variant.value, price_delta: variant.price_delta, stock: variant.stock, sku: variant.sku }
      const exists = (existing || []).some(current => current.id === variant.id)
      const { error } = exists
        ? await supabase.from('product_variants').update(payload).eq('id', variant.id).eq('product_id', productId)
        : await supabase.from('product_variants').insert(payload)
      if (error) throw error
    }))
  }

  const removeStorageImages = async (imageUrls: string[]) => {
    const paths = (await Promise.all(imageUrls.map(async imageUrl => {
      // Do not remove a file that is still used by another one of this
      // vendor's products (for example, a shared cover image).
      const { data: references } = await supabase
        .from('products').select('id').contains('image_urls', [imageUrl]).limit(1)
      if (references && references.length > 0) return []
      try {
        const url = new URL(imageUrl)
        const marker = '/storage/v1/object/public/product-images/'
        const index = url.pathname.indexOf(marker)
        if (index === -1) return []
        const path = decodeURIComponent(url.pathname.slice(index + marker.length))
        return path.startsWith(`${user.id}/`) ? [path] : []
      } catch { return [] }
    }))).flat()
    if (paths.length > 0) await supabase.storage.from('product-images').remove(paths)
  }

  const closeProductModal = async () => {
    const savedImages = editingProduct ? getProductImages(editingProduct) : []
    await removeStorageImages(productForm.image_urls.filter(imageUrl => !savedImages.includes(imageUrl)))
    setShowProductModal(false)
    setEditingProduct(null)
    setProductForm(createEmptyProductForm())
    setProductVariants([])
    setImageUrlInput('')
    setIsCustomCategory(false)
    setCustomCategoryName('')
  }

  const handleSaveProduct = async () => {
    if (!productForm.name || !productForm.price || (!productForm.category_id && !isCustomCategory)) return
    if (!vendor) return

    try {
      normalizeVariants()
    } catch (error) {
      showToast('error', error instanceof Error ? error.message : 'Check the product options.')
      return
    }

    let finalCategoryId = productForm.category_id
    if (isCustomCategory) {
      const trimmed = customCategoryName.trim()
      if (!trimmed) {
        showToast('error', 'Please enter a name for the custom category')
        return
      }
      const existing = categories.find(c => c.name.toLowerCase() === trimmed.toLowerCase())
      if (existing) {
        finalCategoryId = existing.id
      } else {
        const { data: newCat, error: catError } = await supabase
          .from('categories')
          .insert({
            name: trimmed,
            description: `${trimmed} products and collections`,
            image_url: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800',
            created_at: new Date().toISOString()
          })
          .select('id, name')
          .single()
        if (catError) {
          showToast('error', 'Failed to create category: ' + catError.message)
          return
        }
        if (newCat) {
          finalCategoryId = newCat.id
          setCategories(prev => [...prev, newCat])
        }
      }
    }

    const imageUrls = getProductImages({ image_url: null, image_urls: productForm.image_urls })
    const productData = {
      name: productForm.name,
      description: productForm.description,
      price: parseFloat(productForm.price),
      image_url: imageUrls[0] || null,
      image_urls: imageUrls,
      video_url: productForm.video_url || null,
      status: productForm.status,
      sku: productForm.sku.trim() || null,
      brand: productForm.brand.trim() || null,
      tags: productForm.tags.split(',').map(tag => tag.trim()).filter(Boolean),
      material: productForm.material.trim() || null,
      dimensions: productForm.dimensions.trim() || null,
      weight_grams: productForm.weight_grams ? Number(productForm.weight_grams) : null,
      delivery_days: productForm.delivery_days ? Number(productForm.delivery_days) : null,
      return_policy: productForm.return_policy.trim() || null,
      category_id: finalCategoryId,
      vendor_id: vendor.id,
      stock: parseInt(productForm.stock) || 0
    }

    let savedProductId: string
    if (editingProduct) {
      const { data, error } = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)
        .select('id')
        .single()
      if (error) { showToast('error', t('failedToUpdateProduct') + ': ' + error.message); return }
      savedProductId = data.id
    } else {
      const { data, error } = await supabase
        .from('products')
        .insert(productData)
        .select('id')
        .single()
      if (error) { showToast('error', 'Failed to create product: ' + error.message); return }
      savedProductId = data.id
    }

    try {
      await syncProductVariants(savedProductId)
      if (editingProduct) await removeStorageImages(getProductImages(editingProduct).filter(imageUrl => !imageUrls.includes(imageUrl)))
    } catch (error) {
      showToast('error', `Product saved, but options could not be saved: ${error instanceof Error ? error.message : 'unknown error'}`)
      return
    }
    showToast('success', editingProduct ? t('productUpdated') : t('productCreated'))

    setShowProductModal(false)
    setEditingProduct(null)
    setProductForm(createEmptyProductForm())
    setProductVariants([])
    setImageUrlInput('')
    setIsCustomCategory(false)
    setCustomCategoryName('')

    // Refresh products
    const { data: productsData } = await supabase
      .from('products')
      .select('*, category:categories(*)')
      .eq('vendor_id', vendor.id)
      .order('created_at', { ascending: false })
    if (productsData) setProducts(productsData)
  }

  const openAddProduct = () => {
    setEditingProduct(null)
    setProductForm(createEmptyProductForm())
    setProductVariants([])
    setImageUrlInput('')
    setIsCustomCategory(false)
    setCustomCategoryName('')
    setShowProductModal(true)
  }

  const openEditProduct = async (product: Product) => {
    setEditingProduct(product)
    setIsCustomCategory(false)
    setCustomCategoryName('')
    setProductForm({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      image_urls: getProductImages(product),
      video_url: (product as any).video_url || '',
      category_id: product.category_id || '',
      stock: product.stock.toString(),
      status: product.status || 'active',
      sku: product.sku || '',
      brand: product.brand || '',
      tags: (product.tags || []).join(', '),
      material: product.material || '',
      dimensions: product.dimensions || '',
      weight_grams: product.weight_grams?.toString() || '',
      delivery_days: product.delivery_days?.toString() || '',
      return_policy: product.return_policy || ''
    })
    const { data: variants } = await supabase.from('product_variants').select('*').eq('product_id', product.id).order('created_at')
    setProductVariants((variants || []) as EditableVariant[])
    setImageUrlInput('')
    setShowProductModal(true)
  }

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(t('confirmDeleteProduct'))) return
    const { error } = await supabase.from('products').delete().eq('id', product.id)
    if (error) { showToast('error', t('failedToDelete') + ': ' + error.message); return }
    await removeStorageImages(getProductImages(product))
    setProducts(prev => prev.filter(p => p.id !== product.id))
    showToast('success', 'Product deleted')
  }

  const handleSaveSettings = async () => {
    if (!vendor) return
    const { error } = await supabase
      .from('vendors')
      .update({
        shop_name: settingsForm.shop_name,
        description: settingsForm.description,
        phone: settingsForm.phone,
        email: settingsForm.email,
        location: settingsForm.location,
        city: settingsForm.city
      })
      .eq('id', vendor.id)

    if (error) {
      showToast('error', t('failedToSaveSettings') + ': ' + error.message)
      return
    }

    setVendor(prev => prev ? { ...prev, ...settingsForm } : prev)
    showToast('success', t('shopSettingsSaved'))
  }

  const handleRequestPayout = async () => {
    if (!vendor) return
    const amount = parseFloat(payoutAmount)
    if (!amount || amount <= 0) {
      showToast('error', t('enterValidAmount'))
      return
    }
    if (amount > balance) {
      showToast('error', t('amountExceedsBalance'))
      return
    }
    setRequestingPayout(true)
    const result = await requestPayout(vendor.id, amount, payoutMethod)
    setRequestingPayout(false)
    if (result.ok) {
      showToast('success', t('payoutRequested'))
      setPayoutAmount('')
      setBalance(await getVendorBalance(vendor.id))
      setPayouts(await listPayouts(vendor.id))
    } else {
      showToast('error', result.error || t('couldNotRequestPayout'))
    }
  }

  const handleSaveBank = async () => {
    if (!vendor) return
    setSavingBank(true)
    const result = await saveBankDetails(vendor.id, bankDetails)
    setSavingBank(false)
    if (result.ok) showToast('success', t('paymentDetailsSaved'))
    else showToast('error', result.error || t('couldNotSaveDetails'))
  }

  const handleBrandImageUpload = async (file: File, kind: 'logo' | 'banner') => {
    if (!vendor) return
    const setUploading = kind === 'logo' ? setUploadingLogo : setUploadingBanner
    setUploading(true)
    try {
      assertSafeImage(file)
      const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
      const fileName = `${kind}-${crypto.randomUUID()}.${extension}`
      const filePath = `${user.id}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('vendor-images')
        .upload(filePath, file)

      if (uploadError) throw uploadError

      const { data: { publicUrl } } = supabase.storage
        .from('vendor-images')
        .getPublicUrl(filePath)

      await supabase.from('vendors').update({ [kind === 'logo' ? 'logo_url' : 'banner_url']: publicUrl }).eq('id', vendor.id)
      setVendor(prev => prev ? { ...prev, [kind === 'logo' ? 'logo_url' : 'banner_url']: publicUrl } : prev)
      showToast('success', `${kind === 'logo' ? t('logoUpdated') : t('bannerUpdated')}`)
    } catch (err) {
      console.error('Brand upload error:', err)
      showToast('error', t('failedToUploadImage'))
    } finally {
      setUploading(false)
    }
  }

  const stats = [
    { label: t('totalProducts'), value: products.length, icon: Package, color: 'var(--primary-600)' },
    { label: t('totalSales'), value: `${vendor.total_sales.toLocaleString()} ETB`, icon: DollarSign, color: 'var(--success-600)' },
    { label: t('orders'), value: vendor.total_orders, icon: ShoppingBag, color: 'var(--secondary-600)' },
    { label: t('rating'), value: `${vendor.rating} (${vendor.review_count})`, icon: TrendingUp, color: 'var(--warning-500)' }
  ]

  return (
    <div style={{ background: 'var(--bg-main)', minHeight: 'calc(100vh - 64px)' }}>
      <SEO title={`${vendor.shop_name} — Vendor Dashboard | MudayHub`} noindex={true} />
      <div className="container" style={{ paddingBlock: '2rem' }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '0.25rem', color: 'var(--text-main)' }}>{t('vendorDashboard')}</h1>
            <p style={{ color: 'var(--text-muted)' }}>{vendor.shop_name}</p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowCsvImport(true)}
              style={{
                padding: '0.7rem 1.1rem',
                background: 'var(--bg-card)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-light)',
                borderRadius: '999px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                cursor: 'pointer'
              }}
            >
              <Upload size={16} />
              <span>Bulk CSV</span>
            </button>
            <button
              onClick={openAddProduct}
              style={{
                padding: '0.7rem 1.25rem',
                background: '#047857',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '999px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer'
              }}
            >
               <Plus size={18} />
               {t('addProduct')}
            </button>
            <Link to={`/vendor/${vendor.shop_slug}`}>
              <button style={{
                padding: '0.7rem 1.2rem',
                background: 'var(--bg-card)',
                color: 'var(--text-main)',
                border: '1px solid var(--border-light)',
                borderRadius: '999px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                cursor: 'pointer'
              }}>
                 <Eye size={18} />
                 {t('viewShop')}
              </button>
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '2rem',
          background: 'white',
          padding: '0.5rem',
          borderRadius: '12px',
          overflowX: 'auto',
          width: '100%'
        }}>
          {['overview', 'products', 'orders', 'payouts', 'settings'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '8px',
                fontWeight: 500,
                background: activeTab === tab ? 'var(--gray-900)' : 'transparent',
                color: activeTab === tab ? 'white' : 'var(--gray-600)',
                textTransform: 'capitalize'
              }}
            >
              {t('dashboard' + tab.charAt(0).toUpperCase() + tab.slice(1))}
            </button>
          ))}
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Stats */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem'
            }}>
              {stats.map((stat, idx) => (
                <div key={idx} style={{
                  background: 'white',
                  padding: '1.5rem',
                  borderRadius: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      background: `${stat.color}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <stat.icon size={20} color={stat.color} />
                    </div>
                    <span style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{stat.label}</span>
                  </div>
                  <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Recent Orders */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Recent Orders</h3>
              {orders.length === 0 ? (
                 <p style={{ color: 'var(--gray-500)', textAlign: 'center', padding: '2rem' }}>
                   {t('noOrdersYet')}
                 </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.875rem', minWidth: '600px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--gray-200)' }}>
                         <th style={{ textAlign: 'left', padding: '0.75rem' }}>{t('orderId')}</th>
                         <th style={{ textAlign: 'left', padding: '0.75rem' }}>{t('product')}</th>
                         <th style={{ textAlign: 'left', padding: '0.75rem' }}>{t('quantity')}</th>
                         <th style={{ textAlign: 'left', padding: '0.75rem' }}>{t('total')}</th>
                         <th style={{ textAlign: 'left', padding: '0.75rem' }}>{t('status')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((item, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.75rem' }}>{item.order_id?.slice(0, 8)}...</td>
                          <td style={{ padding: '0.75rem' }}>{item.product?.name || 'Product'}</td>
                          <td style={{ padding: '0.75rem' }}>{item.quantity}</td>
                          <td style={{ padding: '0.75rem' }}>{item.price?.toLocaleString()} ETB</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 500,
                              background: item.order?.status === 'delivered' ? 'var(--success-500)20' : 'var(--warning-500)20',
                              color: item.order?.status === 'delivered' ? 'var(--success-600)' : 'var(--warning-600)'
                            }}>
                              {item.order?.status || 'pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* Products Tab */}
        {activeTab === 'products' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h3>{t('yourProducts', { count: products.length })}</h3>
              <button
                onClick={openAddProduct}
                style={{
                  padding: '0.5rem 1rem',
                  background: 'var(--primary-600)',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 500,
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.375rem'
                }}
              >
                 <Plus size={16} />
                 {t('addNew')}
              </button>
            </div>

            {products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem' }}>
                <Package size={48} style={{ marginBottom: '1rem', color: 'var(--gray-400)' }} />
                <p style={{ color: 'var(--gray-500)', marginBottom: '1rem' }}>No products yet</p>
                <button
                  onClick={openAddProduct}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 500
                  }}
                >
                  Add Your First Product
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '1rem' }}>
                {products.map(product => (
                  <div key={product.id} style={{
                    display: 'flex',
                    gap: '1rem',
                    padding: '1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    alignItems: 'center'
                  }}>
                    <ImageWithFallback
                      src={product.image_url}
                      alt={product.name}
                      style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontWeight: 500, marginBottom: '0.25rem' }}>{product.name}</h4>
                      <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                        {product.price.toLocaleString()} ETB · {product.stock} in stock
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => openEditProduct(product)}
                        style={{
                          padding: '0.5rem',
                          background: 'var(--gray-100)',
                          borderRadius: '6px'
                        }}
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(product)}
                        style={{
                          padding: '0.5rem',
                          background: '#fee2e2',
                          borderRadius: '6px',
                          color: 'var(--error-500)'
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Payouts Tab */}
        {activeTab === 'payouts' && (
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            {/* Balance + request */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Wallet size={20} style={{ color: 'var(--success-600)' }} />
                  Payouts
                </h3>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>Available balance</div>
                  <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--success-600)' }}>{formatPrice(balance)}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gap: '1rem', maxWidth: '500px' }}>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <input
                    type="number"
                    min="0"
                    value={payoutAmount}
                    onChange={e => setPayoutAmount(e.target.value)}
                    placeholder={`Amount (max ${formatPrice(balance)})`}
                    style={{ flex: 1, minWidth: '200px', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px' }}
                  />
                  <select
                    value={payoutMethod}
                    onChange={e => setPayoutMethod(e.target.value)}
                    style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px', background: 'white' }}
                  >
                    <option value="bank">Bank transfer</option>
                    <option value="telebirr">Telebirr</option>
                    <option value="cbebirr">CBE Birr</option>
                    <option value="mpesa">M-PESA</option>
                  </select>
                </div>
                <button
                  onClick={handleRequestPayout}
                  disabled={requestingPayout || balance <= 0}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '8px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    width: 'fit-content',
                    cursor: requestingPayout || balance <= 0 ? 'not-allowed' : 'pointer',
                    opacity: requestingPayout || balance <= 0 ? 0.6 : 1
                  }}
                >
                  {requestingPayout && <Loader2 size={16} className="spin" />}
                  Request payout
                </button>
              </div>
            </div>

            {/* Payout history */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Payout history</h3>
              {payouts.length === 0 ? (
                <p style={{ color: 'var(--gray-500)', textAlign: 'center', padding: '2rem' }}>No payouts yet.</p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.875rem', minWidth: '500px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--gray-200)' }}>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Date</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Amount</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Method</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Status</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payouts.map(p => (
                        <tr key={p.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.75rem' }}>{new Date(p.created_at).toLocaleDateString()}</td>
                          <td style={{ padding: '0.75rem', fontWeight: 600 }}>{formatPrice(p.amount)}</td>
                          <td style={{ padding: '0.75rem' }}>{p.payment_method || 'bank'}</td>
                          <td style={{ padding: '0.75rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 500,
                              background: p.status === 'completed' ? 'var(--success-500)20' : p.status === 'failed' ? 'var(--error-500)20' : 'var(--warning-500)20',
                              color: p.status === 'completed' ? 'var(--success-600)' : p.status === 'failed' ? 'var(--error-600)' : 'var(--warning-600)'
                            }}>
                              {p.status}
                            </span>
                          </td>
                          <td style={{ padding: '0.75rem', color: 'var(--gray-500)' }}>{p.payment_reference || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Bank / payout details */}
            <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                <Landmark size={18} style={{ color: 'var(--primary-600)' }} />
                Payout details
              </h3>
              <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                <input type="text" value={bankDetails.bank_name} onChange={e => setBankDetails({ ...bankDetails, bank_name: e.target.value })} placeholder="Bank name" style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px' }} />
                <input type="text" value={bankDetails.account_name} onChange={e => setBankDetails({ ...bankDetails, account_name: e.target.value })} placeholder="Account name" style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px' }} />
                <input type="text" value={bankDetails.account_number} onChange={e => setBankDetails({ ...bankDetails, account_number: e.target.value })} placeholder="Account number" style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px' }} />
                <input type="text" value={bankDetails.mobile_money_number} onChange={e => setBankDetails({ ...bankDetails, mobile_money_number: e.target.value })} placeholder="Mobile money number (e.g. 0911222333)" style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px' }} />
                <select value={bankDetails.mobile_money_provider} onChange={e => setBankDetails({ ...bankDetails, mobile_money_provider: e.target.value })} style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '8px', background: 'white' }}>
                  <option value="">Mobile money provider</option>
                  <option value="telebirr">Telebirr</option>
                  <option value="cbebirr">CBE Birr</option>
                  <option value="mpesa">M-PESA</option>
                </select>
              </div>
              <button
                onClick={handleSaveBank}
                disabled={savingBank}
                style={{
                  marginTop: '1rem', padding: '0.75rem 1.5rem', background: 'var(--primary-600)', color: 'white',
                  borderRadius: '8px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer'
                }}
              >
                {savingBank && <Loader2 size={16} className="spin" />}
                Save payout details
              </button>
            </div>

            {/* Earnings ledger */}
            {ledger.length > 0 && (
              <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
                <h3 style={{ marginBottom: '1rem' }}>Recent earnings</h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', fontSize: '0.875rem', minWidth: '500px' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--gray-200)' }}>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Date</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Order</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Net earnings</th>
                        <th style={{ textAlign: 'left', padding: '0.75rem' }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ledger.slice(0, 10).map(entry => (
                        <tr key={entry.id} style={{ borderBottom: '1px solid var(--gray-100)' }}>
                          <td style={{ padding: '0.75rem' }}>{new Date(entry.created_at).toLocaleDateString()}</td>
                          <td style={{ padding: '0.75rem' }}>{entry.order_id?.slice(0, 8) || '—'}</td>
                          <td style={{ padding: '0.75rem', fontWeight: 600 }}>{formatPrice(entry.amount)}</td>
                          <td style={{ padding: '0.75rem' }}>{entry.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div style={{ background: 'white', borderRadius: '12px', padding: '1.5rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Shop Settings</h3>
            <div style={{ maxWidth: '500px' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Shop Logo</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: '64px', height: '64px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--gray-200)', background: 'var(--gray-100)', flexShrink: 0 }}>
                    {vendor.logo_url ? (
                      <img src={vendor.logo_url} alt="Shop logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <Store size={28} style={{ width: '100%', height: '100%', color: 'var(--gray-400)' }} />
                    )}
                  </div>
                  <input type="file" ref={logoInputRef} accept="image/*" style={{ display: 'none' }}
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleBrandImageUpload(f, 'logo') }} />
                  <button onClick={() => logoInputRef.current?.click()} disabled={uploadingLogo}
                    style={{ padding: '0.5rem 1rem', border: '1px solid var(--gray-200)', borderRadius: '8px', background: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Upload size={16} />
                    {uploadingLogo ? 'Uploading…' : vendor.logo_url ? 'Change logo' : 'Upload logo'}
                  </button>
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Shop Banner</label>
                <div style={{ height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--gray-200)', background: 'var(--gray-100)', marginBottom: '0.5rem' }}>
                  {vendor.banner_url ? (
                    <img src={vendor.banner_url} alt="Shop banner" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--gray-400)', fontSize: '0.875rem' }}>No banner</div>
                  )}
                </div>
                <input type="file" ref={bannerInputRef} accept="image/*" style={{ display: 'none' }}
                  onChange={e => { const f = e.target.files?.[0]; if (f) handleBrandImageUpload(f, 'banner') }} />
                <button onClick={() => bannerInputRef.current?.click()} disabled={uploadingBanner}
                  style={{ padding: '0.5rem 1rem', border: '1px solid var(--gray-200)', borderRadius: '8px', background: 'white', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Upload size={16} />
                  {uploadingBanner ? 'Uploading…' : vendor.banner_url ? 'Change banner' : 'Upload banner'}
                </button>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Shop Name</label>
                <input
                  type="text"
                  value={settingsForm.shop_name}
                  onChange={e => setSettingsForm({ ...settingsForm, shop_name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Description</label>
                <textarea
                  value={settingsForm.description}
                  onChange={e => setSettingsForm({ ...settingsForm, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px',
                    minHeight: '100px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Phone</label>
                <input
                  type="tel"
                  value={settingsForm.phone}
                  onChange={e => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Email</label>
                <input
                  type="email"
                  value={settingsForm.email}
                  onChange={e => setSettingsForm({ ...settingsForm, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Location</label>
                <input
                  type="text"
                  value={settingsForm.location}
                  onChange={e => setSettingsForm({ ...settingsForm, location: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>City</label>
                <input
                  type="text"
                  value={settingsForm.city}
                  onChange={e => setSettingsForm({ ...settingsForm, city: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '8px'
                  }}
                />
              </div>
              <button onClick={handleSaveSettings} style={{
                padding: '0.75rem 1.5rem',
                background: 'var(--primary-600)',
                color: 'white',
                borderRadius: '8px',
                fontWeight: 500,
                cursor: 'pointer'
              }}>
                Save Changes
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Product Modal */}
      {showProductModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1rem',
          zIndex: 100
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '2rem',
            width: '100%',
            maxWidth: '500px',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1.5rem'
            }}>
              <h2 style={{ fontWeight: 600, fontSize: '1.25rem' }}>
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => { void closeProductModal() }} aria-label="Close product editor">
                <X size={24} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Name *</label>
                <input
                  type="text"
                  value={productForm.name}
                  onChange={e => setProductForm({ ...productForm, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="Product name"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Category *</label>
                <select
                  value={isCustomCategory ? '__other__' : productForm.category_id}
                  onChange={e => {
                    if (e.target.value === '__other__') {
                      setIsCustomCategory(true)
                    } else {
                      setIsCustomCategory(false)
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                  <option value="__other__">+ Other / ሌላ (Add Custom Category)</option>
                </select>
                {isCustomCategory && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <input
                      type="text"
                      required
                      value={customCategoryName}
                      onChange={e => setCustomCategoryName(e.target.value)}
                      placeholder="e.g. Traditional Pottery, Musical Instruments..."
                      style={{
                        width: '100%',
                        padding: '0.65rem 0.75rem',
                        border: '1px solid var(--brand-primary, #111111)',
                        borderRadius: '6px',
                        fontSize: '0.875rem'
                      }}
                    />
                    <small style={{ color: 'var(--gray-500)', display: 'block', marginTop: '0.25rem' }}>
                      This new category will be created and added to the marketplace catalog automatically.
                    </small>
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Storefront status</label>
                <select value={productForm.status} onChange={e => setProductForm({ ...productForm, status: e.target.value as ProductForm['status'] })} style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px', background: 'white' }}>
                  <option value="draft">Draft — only visible to your shop</option>
                  <option value="active">Active — visible to customers</option>
                  <option value="archived">Archived — hidden from customers</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>SKU</label>
                  <input type="text" value={productForm.sku} onChange={e => setProductForm({ ...productForm, sku: e.target.value })} placeholder="e.g. COFFEE-500-01" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Brand</label>
                  <input type="text" value={productForm.brand} onChange={e => setProductForm({ ...productForm, brand: e.target.value })} placeholder="Brand or maker" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Price (ETB) *</label>
                <input
                  type="number"
                  value={productForm.price}
                  onChange={e => setProductForm({ ...productForm, price: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="0"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Stock</label>
                <input
                  type="number"
                  value={productForm.stock}
                  onChange={e => setProductForm({ ...productForm, stock: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px'
                  }}
                  placeholder="0"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Tags</label>
                <input type="text" value={productForm.tags} onChange={e => setProductForm({ ...productForm, tags: e.target.value })} placeholder="coffee, organic, gift" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                <small style={{ color: 'var(--gray-500)' }}>Separate tags with commas to improve discovery.</small>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Material</label>
                  <input type="text" value={productForm.material} onChange={e => setProductForm({ ...productForm, material: e.target.value })} placeholder="Cotton, leather…" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Dimensions</label>
                  <input type="text" value={productForm.dimensions} onChange={e => setProductForm({ ...productForm, dimensions: e.target.value })} placeholder="20 × 15 × 5 cm" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Weight (g)</label>
                  <input type="number" min="0" value={productForm.weight_grams} onChange={e => setProductForm({ ...productForm, weight_grams: e.target.value })} placeholder="500" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Delivery days</label>
                  <input type="number" min="1" value={productForm.delivery_days} onChange={e => setProductForm({ ...productForm, delivery_days: e.target.value })} placeholder="3" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Product images (up to {MAX_PRODUCT_IMAGES})</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    style={{ display: 'none' }}
                    onChange={e => {
                      const files = Array.from(e.target.files || [])
                      if (files.length) handleImageUpload(files)
                      e.currentTarget.value = ''
                    }}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    style={{
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px',
                      background: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <Upload size={16} />
                    {uploading ? 'Uploading...' : 'Upload images'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={e => setImageUrlInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addImageUrl() } }}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px'
                    }}
                    placeholder="Paste an image URL"
                  />
                  <button type="button" onClick={addImageUrl} disabled={!imageUrlInput.trim()} style={{ padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px', background: 'white', fontWeight: 500, cursor: 'pointer' }}>Add</button>
                </div>
                {productForm.image_urls.length > 0 && (
                  <>
                    <p style={{ marginTop: '0.5rem', color: 'var(--gray-500)', fontSize: '0.8125rem' }}>The first image is the cover image shown in product listings. Click another image to make it the cover.</p>
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {productForm.image_urls.map((imageUrl, index) => (
                        <div key={imageUrl} style={{ width: '80px', position: 'relative' }}>
                          <button type="button" onClick={() => setCoverImage(imageUrl)} aria-label={`Make image ${index + 1} the cover`} title={index === 0 ? 'Cover image' : 'Make cover image'} style={{ width: '80px', height: '80px', padding: '2px', borderRadius: '6px', overflow: 'hidden', border: index === 0 ? '2px solid var(--primary-600)' : '1px solid var(--gray-200)', background: 'white', cursor: 'pointer' }}>
                            <ImageWithFallback src={imageUrl} alt={`Product image ${index + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </button>
                          <button type="button" onClick={() => removeProductImage(imageUrl)} aria-label={`Remove image ${index + 1}`} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '22px', height: '22px', borderRadius: '50%', border: '1px solid var(--gray-300)', background: 'white', color: 'var(--error-600)', display: 'grid', placeItems: 'center', cursor: 'pointer', padding: 0 }}>
                            <X size={14} />
                          </button>
                          {index === 0 && <span style={{ display: 'block', marginTop: '0.2rem', textAlign: 'center', color: 'var(--primary-700)', fontSize: '0.6875rem', fontWeight: 600 }}>Cover</span>}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--gray-200)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '0.5rem' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600 }}>Options & Product Variants (የምርት መጠኖችና አማራጮች)</label>
                    <small style={{ color: 'var(--gray-500)' }}>
                      Quickly add sizes for clothing (S, M, L, XL), shoe numbers (38-45), packaging weights, or custom options.
                    </small>
                  </div>
                  <button type="button" onClick={addVariant} style={{ padding: '0.45rem 0.75rem', background: 'white', border: '1px solid var(--gray-300)', borderRadius: '6px', fontWeight: 600, fontSize: '0.8125rem', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                    <Plus size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> Custom option
                  </button>
                </div>

                {/* Category-aware preset variant selector */}
                {(() => {
                  const selCat = categories.find(c => c.id === productForm.category_id)
                  const catName = (selCat?.name || '').toLowerCase()
                  const autoType = /shoe|ጫማ|footwear|sneaker|boot|sandal/i.test(catName)
                    ? 'shoes'
                    : /coffee|spice|food|grain|teff|honey|ምግብ|ቡና/i.test(catName)
                    ? 'food'
                    : 'clothing'
                  const activePreset = variantPresetTab === 'auto' ? autoType : variantPresetTab

                  const clothingSizes = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', 'Free Size']
                  const shoeNumbers = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46']
                  const packageWeights = ['250g', '500g', '1kg', '2kg', '5kg']

                  return (
                    <div style={{ background: 'var(--gray-50, #f9fafb)', border: '1px solid var(--gray-200)', borderRadius: '8px', padding: '0.75rem', marginBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => setVariantPresetTab('clothing')}
                          style={{
                            padding: '0.3rem 0.65rem',
                            borderRadius: '6px',
                            border: `1px solid ${activePreset === 'clothing' ? 'var(--brand-primary, #111111)' : 'var(--gray-300)'}`,
                            background: activePreset === 'clothing' ? 'var(--brand-accent-50, #ECFDF5)' : 'var(--bg-card)',
                            color: activePreset === 'clothing' ? 'var(--brand-primary, #111111)' : 'var(--gray-700)',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer'
                          }}
                        >
                          👕 Clothing Sizes (የልብስ መጠን)
                        </button>
                        <button
                          type="button"
                          onClick={() => setVariantPresetTab('shoes')}
                          style={{
                            padding: '0.3rem 0.65rem',
                            borderRadius: '6px',
                            border: `1px solid ${activePreset === 'shoes' ? 'var(--brand-primary, #111111)' : 'var(--gray-300)'}`,
                            background: activePreset === 'shoes' ? 'var(--brand-accent-50, #ECFDF5)' : 'var(--bg-card)',
                            color: activePreset === 'shoes' ? 'var(--brand-primary, #111111)' : 'var(--gray-700)',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer'
                          }}
                        >
                          👟 Shoe Numbers (የጫማ ቁጥር)
                        </button>
                        <button
                          type="button"
                          onClick={() => setVariantPresetTab('food')}
                          style={{
                            padding: '0.3rem 0.65rem',
                            borderRadius: '6px',
                            border: `1px solid ${activePreset === 'food' ? 'var(--brand-primary, #111111)' : 'var(--gray-300)'}`,
                            background: activePreset === 'food' ? 'var(--brand-accent-50, #ECFDF5)' : 'var(--bg-card)',
                            color: activePreset === 'food' ? 'var(--brand-primary, #111111)' : 'var(--gray-700)',
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer'
                          }}
                        >
                          ☕ Weights / Packages (ክብደት)
                        </button>
                      </div>

                      {/* Quick preset chips */}
                      {activePreset === 'clothing' && (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-600)' }}>Click to toggle clothing sizes:</span>
                            <button
                              type="button"
                              onClick={() => addBatchVariants('Size', ['S', 'M', 'L', 'XL', '2XL'])}
                              style={{ background: 'none', border: 'none', color: 'var(--brand-primary, #111111)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              + Add Standard (S, M, L, XL, 2XL)
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            {clothingSizes.map(sz => {
                              const isAdded = productVariants.some(v => v.name.toLowerCase() === 'size' && v.value.toLowerCase() === sz.toLowerCase())
                              return (
                                <button
                                  key={sz}
                                  type="button"
                                  onClick={() => addPresetVariant('Size', sz)}
                                  style={{
                                    padding: '0.3rem 0.55rem',
                                    borderRadius: '6px',
                                    border: isAdded ? '1.5px solid var(--brand-primary, #111111)' : '1px solid var(--gray-300)',
                                    background: isAdded ? 'var(--brand-primary, #111111)' : 'white',
                                    color: isAdded ? 'white' : 'var(--gray-700)',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {sz} {isAdded ? '✓' : '+'}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {activePreset === 'shoes' && (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-600)' }}>Click to toggle shoe numbers:</span>
                            <button
                              type="button"
                              onClick={() => addBatchVariants('Shoe Size', ['39', '40', '41', '42', '43', '44'])}
                              style={{ background: 'none', border: 'none', color: 'var(--brand-primary, #111111)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              + Add Popular (39-44)
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            {shoeNumbers.map(num => {
                              const isAdded = productVariants.some(v => v.name.toLowerCase() === 'shoe size' && v.value === num)
                              return (
                                <button
                                  key={num}
                                  type="button"
                                  onClick={() => addPresetVariant('Shoe Size', num)}
                                  style={{
                                    padding: '0.3rem 0.55rem',
                                    borderRadius: '6px',
                                    border: isAdded ? '1.5px solid var(--brand-primary, #111111)' : '1px solid var(--gray-300)',
                                    background: isAdded ? 'var(--brand-primary, #111111)' : 'white',
                                    color: isAdded ? 'white' : 'var(--gray-700)',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {num} {isAdded ? '✓' : '+'}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {activePreset === 'food' && (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--gray-600)' }}>Click to toggle package weights:</span>
                            <button
                              type="button"
                              onClick={() => addBatchVariants('Weight', ['250g', '500g', '1kg'])}
                              style={{ background: 'none', border: 'none', color: 'var(--brand-primary, #111111)', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}
                            >
                              + Add Standard (250g, 500g, 1kg)
                            </button>
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            {packageWeights.map(wt => {
                              const isAdded = productVariants.some(v => v.name.toLowerCase() === 'weight' && v.value.toLowerCase() === wt.toLowerCase())
                              return (
                                <button
                                  key={wt}
                                  type="button"
                                  onClick={() => addPresetVariant('Weight', wt)}
                                  style={{
                                    padding: '0.3rem 0.55rem',
                                    borderRadius: '6px',
                                    border: isAdded ? '1.5px solid var(--brand-primary, #111111)' : '1px solid var(--gray-300)',
                                    background: isAdded ? 'var(--brand-primary, #111111)' : 'white',
                                    color: isAdded ? 'white' : 'var(--gray-700)',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {wt} {isAdded ? '✓' : '+'}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}

                {productVariants.length > 0 && (
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.85fr 0.8fr auto', gap: '0.4rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--gray-500)', padding: '0 0.2rem' }}>
                      <span>Option Type</span>
                      <span>Value / Size</span>
                      <span>Price ± (ETB)</span>
                      <span>Stock</span>
                      <span></span>
                    </div>
                    {productVariants.map((variant, index) => (
                      <div key={variant.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.85fr 0.8fr auto', gap: '0.4rem', alignItems: 'center' }}>
                        <input aria-label="Option name" value={variant.name} onChange={e => updateVariant(index, 'name', e.target.value)} placeholder="Size" style={{ minWidth: 0, padding: '0.55rem', border: '1px solid var(--gray-200)', borderRadius: '6px', fontSize: '0.85rem' }} />
                        <input aria-label="Option value" value={variant.value} onChange={e => updateVariant(index, 'value', e.target.value)} placeholder="XL" style={{ minWidth: 0, padding: '0.55rem', border: '1px solid var(--gray-200)', borderRadius: '6px', fontSize: '0.85rem' }} />
                        <input aria-label="Price adjustment" type="number" value={variant.price_delta} onChange={e => updateVariant(index, 'price_delta', e.target.value)} placeholder="0" style={{ minWidth: 0, padding: '0.55rem', border: '1px solid var(--gray-200)', borderRadius: '6px', fontSize: '0.85rem' }} />
                        <input aria-label="Variant stock" type="number" min="0" value={variant.stock} onChange={e => updateVariant(index, 'stock', e.target.value)} placeholder="Stock" style={{ minWidth: 0, padding: '0.55rem', border: '1px solid var(--gray-200)', borderRadius: '6px', fontSize: '0.85rem' }} />
                        <button type="button" onClick={() => setProductVariants(prev => prev.filter((_, currentIndex) => currentIndex !== index))} aria-label={`Remove ${variant.name || 'option'}`} style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center', border: '1px solid var(--gray-200)', borderRadius: '6px', color: 'var(--error-600)', background: 'white', cursor: 'pointer' }}><X size={16} /></button>
                      </div>
                    ))}
                    <small style={{ color: 'var(--gray-500)', fontSize: '0.75rem' }}>Price adjustment is added to the base price (e.g. +100 for XL or larger shoe); set 0 for standard price.</small>
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
                  <Video size={16} style={{ display: 'inline', marginRight: '0.375rem', verticalAlign: 'middle', color: '#111111' }} />
                  Product Video URL (optional / አማራጭ ቪዲዮ)
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="url"
                    value={productForm.video_url}
                    onChange={e => setProductForm({ ...productForm, video_url: e.target.value })}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      border: '1px solid var(--gray-200)',
                      borderRadius: '6px',
                      fontSize: '0.875rem'
                    }}
                    placeholder="https://youtube.com/watch?v=... or https://youtu.be/..."
                  />
                  {productForm.video_url && (
                    <button
                      type="button"
                      onClick={() => setProductForm({ ...productForm, video_url: '' })}
                      style={{ padding: '0 0.75rem', background: 'var(--gray-100)', border: '1px solid var(--gray-200)', borderRadius: '6px', color: 'var(--gray-600)', cursor: 'pointer' }}
                      title="Clear video URL"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <small style={{ display: 'block', marginTop: '0.3rem', color: 'var(--gray-500)', fontSize: '0.75rem' }}>
                  Add a YouTube showcase video or MP4 video link demonstrating this specific product.
                </small>
                {productForm.video_url && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.78rem', color: 'var(--success-700, #15803d)' }}>
                    <span>✓ Video link attached</span>
                    {getYoutubeEmbedUrl(productForm.video_url) && (
                      <span style={{ color: 'var(--gray-500)' }}>(YouTube ready for embed)</span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Description</label>
                <textarea
                  value={productForm.description}
                  onChange={e => setProductForm({ ...productForm, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '1px solid var(--gray-200)',
                    borderRadius: '6px',
                    minHeight: '100px',
                    resize: 'vertical'
                  }}
                  placeholder="Product description..."
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 500, marginBottom: '0.5rem' }}>Return policy</label>
                <textarea value={productForm.return_policy} onChange={e => setProductForm({ ...productForm, return_policy: e.target.value })} placeholder="e.g. Returns accepted within 7 days in unused condition." style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--gray-200)', borderRadius: '6px', minHeight: '72px', resize: 'vertical' }} />
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button
                  onClick={() => { void closeProductModal() }}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--gray-200)',
                    borderRadius: '6px',
                    fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveProduct}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    background: 'var(--primary-600)',
                    color: 'white',
                    borderRadius: '6px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    cursor: 'pointer'
                  }}
                >
                  <Plus size={18} />
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCsvImport && (
        <CsvImportModal
          vendorId={vendor.id}
          categories={categories as any}
          onClose={() => setShowCsvImport(false)}
          onImported={async () => {
            const { data } = await supabase
              .from('products')
              .select('*, category:categories(*)')
              .eq('vendor_id', vendor.id)
              .order('created_at', { ascending: false })
            if (data) setProducts(data as Product[])
          }}
        />
      )}
    </div>
  )
}
