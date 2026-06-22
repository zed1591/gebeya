import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, User, LogOut, ShoppingBag, ChevronDown, ChevronUp, Clock, CheckCircle, Truck, XCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { useLanguage } from '../hooks/useLanguage'
import type { Order, OrderTracking } from '../types/database'

export default function Account() {
  const { user, signOut } = useAuth()
  const { t } = useLanguage()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string } }[], tracking?: OrderTracking[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'orders' | 'profile'>('orders')
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return

    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(quantity, product:products(name, image_url)),
          tracking:order_tracking(*)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (data) setOrders(data as typeof orders)
      setLoading(false)
    }

    fetchOrders()
  }, [user])

  if (!user) {
    return (
      <div className="container" style={{ padding: '4rem 0', textAlign: 'center' }}>
        <h1 style={{ marginBottom: '1rem' }}>Sign In Required</h1>
        <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
          Please sign in to view your account.
        </p>
        <Link to="/auth">
          <button style={{
            padding: '0.75rem 2rem',
            background: 'var(--primary-600)',
            color: 'white',
            borderRadius: '8px',
            fontWeight: 500
          }}>
            {t.signIn}
          </button>
        </Link>
      </div>
    )
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: 'ETB',
      minimumFractionDigits: 0
    }).format(price)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-ET', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusConfig = (status: string) => {
    const configs: Record<string, { color: string; icon: typeof CheckCircle; label: string }> = {
      pending: { color: 'var(--warning-500)', icon: Clock, label: 'Pending' },
      confirmed: { color: 'var(--primary-500)', icon: CheckCircle, label: 'Confirmed' },
      processing: { color: 'var(--primary-600)', icon: Package, label: 'Processing' },
      shipped: { color: 'var(--primary-700)', icon: Truck, label: 'Shipped' },
      delivered: { color: 'var(--success-500)', icon: CheckCircle, label: 'Delivered' },
      cancelled: { color: 'var(--error-500)', icon: XCircle, label: 'Cancelled' }
    }
    return configs[status] || configs.pending
  }

  const getTrackingSteps = (currentStatus: string) => {
    const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered']
    const currentIndex = statuses.indexOf(currentStatus)
    if (currentStatus === 'cancelled') return []
    return statuses.map((status, index) => ({
      status,
      completed: index <= currentIndex,
      label: getStatusConfig(status).label
    }))
  }

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/'
  }

  return (
    <div style={{ padding: '2rem 0' }}>
      <div className="container">
        <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>{t.myAccount}</h1>

        <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
          {/* Sidebar */}
          <aside style={{ width: '250px', flexShrink: 0 }}>
            <div style={{
              background: 'white',
              borderRadius: '12px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
            }}>
              <div style={{
                padding: '1.5rem',
                borderBottom: '1px solid var(--gray-100)'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem'
                }}>
                  <div style={{
                    width: '48px',
                    height: '48px',
                    background: 'var(--primary-100)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <User size={24} color="var(--primary-600)" />
                  </div>
                  <div>
                    <p style={{ fontWeight: 600 }}>{user.user_metadata?.full_name || 'User'}</p>
                    <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>{user.email}</p>
                  </div>
                </div>
              </div>

              <nav style={{ padding: '0.5rem' }}>
                <button
                  onClick={() => setActiveTab('orders')}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    borderRadius: '8px',
                    background: activeTab === 'orders' ? 'var(--primary-100)' : 'transparent',
                    color: activeTab === 'orders' ? 'var(--primary-600)' : 'var(--gray-600)',
                    fontWeight: 500
                  }}
                >
                  <Package size={20} />
                  {t.myOrders}
                </button>
                <button
                  onClick={() => setActiveTab('profile')}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    borderRadius: '8px',
                    background: activeTab === 'profile' ? 'var(--primary-100)' : 'transparent',
                    color: activeTab === 'profile' ? 'var(--primary-600)' : 'var(--gray-600)',
                    fontWeight: 500,
                    marginTop: '0.25rem'
                  }}
                >
                  <User size={20} />
                  {t.profile}
                </button>
              </nav>

              <div style={{ padding: '0.5rem', borderTop: '1px solid var(--gray-100)' }}>
                <button
                  onClick={handleSignOut}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    borderRadius: '8px',
                    color: 'var(--error-500)',
                    fontWeight: 500
                  }}
                >
                  <LogOut size={20} />
                  {t.signOut}
                </button>
              </div>
            </div>
          </aside>

          {/* Content */}
          <div style={{ flex: 1, minWidth: '300px' }}>
            {activeTab === 'orders' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>{t.myOrders}</h2>

                {loading ? (
                  <div style={{ animation: 'pulse 1.5s infinite' }}>
                    {[...Array(3)].map((_, i) => (
                      <div key={i} style={{
                        background: 'white',
                        borderRadius: '12px',
                        padding: '1.5rem',
                        marginBottom: '1rem'
                      }}>
                        <div style={{ height: '20px', width: '100px', background: 'var(--gray-200)', marginBottom: '1rem', borderRadius: '4px' }} />
                        <div style={{ height: '16px', width: '150px', background: 'var(--gray-200)', borderRadius: '4px' }} />
                      </div>
                    ))}
                  </div>
                ) : orders.length === 0 ? (
                  <div style={{
                    background: 'white',
                    borderRadius: '12px',
                    padding: '3rem',
                    textAlign: 'center',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                  }}>
                    <ShoppingBag size={48} color="var(--gray-300)" style={{ marginBottom: '1rem' }} />
                    <h3 style={{ marginBottom: '0.5rem' }}>{t.noOrders}</h3>
                    <p style={{ color: 'var(--gray-500)', marginBottom: '1.5rem' }}>
                      Start shopping to see your orders here.
                    </p>
                    <Link to="/products">
                      <button style={{
                        padding: '0.75rem 1.5rem',
                        background: 'var(--primary-600)',
                        color: 'white',
                        borderRadius: '8px',
                        fontWeight: 500
                      }}>
                        {t.browseProducts}
                      </button>
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {orders.map(order => {
                      const statusConfig = getStatusConfig(order.status)
                      const StatusIcon = statusConfig.icon
                      const isExpanded = expandedOrder === order.id
                      const trackingSteps = getTrackingSteps(order.status)

                      return (
                        <div key={order.id} style={{
                          background: 'white',
                          borderRadius: '12px',
                          overflow: 'hidden',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                        }}>
                          <div
                            onClick={() => setExpandedOrder(isExpanded ? null : order.id)}
                            style={{
                              padding: '1.5rem',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                              <div style={{
                                width: '48px',
                                height: '48px',
                                background: `${statusConfig.color}20`,
                                borderRadius: '10px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}>
                                <StatusIcon size={24} color={statusConfig.color} />
                              </div>
                              <div>
                                <p style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
                                  Order #{order.id.slice(0, 8)}
                                </p>
                                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>
                                  {formatDate(order.created_at)}
                                </p>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                              <div style={{ textAlign: 'right' }}>
                                <p style={{ fontWeight: 700, color: 'var(--primary-600)', marginBottom: '0.25rem' }}>
                                  {formatPrice(order.total)}
                                </p>
                                <span style={{
                                  padding: '0.25rem 0.5rem',
                                  background: `${statusConfig.color}20`,
                                  color: statusConfig.color,
                                  borderRadius: '4px',
                                  fontSize: '0.75rem',
                                  fontWeight: 500
                                }}>
                                  {statusConfig.label}
                                </span>
                              </div>
                              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                            </div>
                          </div>

                          {isExpanded && (
                            <div style={{
                              padding: '1.5rem',
                              borderTop: '1px solid var(--gray-100)',
                              background: 'var(--gray-50)'
                            }}>
                              {/* Order Items */}
                              <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Items</h4>
                              <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.75rem',
                                marginBottom: '1.5rem'
                              }}>
                                {order.order_items.map((item, idx) => (
                                  <div key={idx} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '1rem',
                                    background: 'white',
                                    padding: '0.75rem',
                                    borderRadius: '8px'
                                  }}>
                                    <div style={{
                                      width: '50px',
                                      height: '50px',
                                      borderRadius: '6px',
                                      overflow: 'hidden'
                                    }}>
                                      <img
                                        src={item.product?.image_url}
                                        alt={item.product?.name}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                      />
                                    </div>
                                    <div style={{ flex: 1 }}>
                                      <p style={{ fontWeight: 500 }}>{item.product?.name}</p>
                                      <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>Qty: {item.quantity}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Delivery Info */}
                              <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Delivery Details</h4>
                              <div style={{
                                background: 'white',
                                padding: '1rem',
                                borderRadius: '8px',
                                marginBottom: '1.5rem'
                              }}>
                                <p style={{ marginBottom: '0.5rem' }}><strong>{t.city}:</strong> {order.city}</p>
                                <p style={{ marginBottom: '0.5rem' }}><strong>{t.phoneNumber}:</strong> {order.phone}</p>
                                <p><strong>{t.address}:</strong> {order.shipping_address}</p>
                              </div>

                              {/* Tracking Timeline */}
                              {trackingSteps.length > 0 && (
                                <>
                                  <h4 style={{ fontWeight: 600, marginBottom: '1rem' }}>Order Status</h4>
                                  <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    position: 'relative',
                                    marginBottom: '1rem'
                                  }}>
                                    <div style={{
                                      position: 'absolute',
                                      top: '16px',
                                      left: '16px',
                                      right: '16px',
                                      height: '4px',
                                      background: 'var(--gray-200)',
                                      zIndex: 0
                                    }} />
                                    {trackingSteps.map((step) => (
                                      <div key={step.status} style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        position: 'relative',
                                        zIndex: 1,
                                        flex: 1
                                      }}>
                                        <div style={{
                                          width: '32px',
                                          height: '32px',
                                          borderRadius: '50%',
                                          background: step.completed ? 'var(--primary-600)' : 'var(--gray-200)',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          marginBottom: '0.5rem'
                                        }}>
                                          {step.completed ? (
                                            <CheckCircle size={16} color="white" />
                                          ) : (
                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--gray-400)' }} />
                                          )}
                                        </div>
                                        <p style={{
                                          fontSize: '0.75rem',
                                          textAlign: 'center',
                                          color: step.completed ? 'var(--gray-900)' : 'var(--gray-400)',
                                          fontWeight: step.completed ? 500 : 400
                                        }}>
                                          {step.label}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'profile' && (
              <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 600, marginBottom: '1.5rem' }}>{t.profile}</h2>
                <div style={{
                  background: 'white',
                  borderRadius: '12px',
                  padding: '1.5rem',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{
                      display: 'block',
                      fontWeight: 500,
                      marginBottom: '0.5rem',
                      color: 'var(--gray-700)'
                    }}>
                      {t.email}
                    </label>
                    <input
                      type="email"
                      value={user.email || ''}
                      disabled
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid var(--gray-200)',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        background: 'var(--gray-50)',
                        color: 'var(--gray-500)'
                      }}
                    />
                  </div>

                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{
                      display: 'block',
                      fontWeight: 500,
                      marginBottom: '0.5rem',
                      color: 'var(--gray-700)'
                    }}>
                      {t.fullName}
                    </label>
                    <input
                      type="text"
                      value={user.user_metadata?.full_name || ''}
                      disabled
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        border: '1px solid var(--gray-200)',
                        borderRadius: '8px',
                        fontSize: '1rem',
                        background: 'var(--gray-50)',
                        color: 'var(--gray-500)'
                      }}
                    />
                  </div>

                  <p style={{
                    background: 'var(--primary-50)',
                    color: 'var(--primary-700)',
                    padding: '0.75rem',
                    borderRadius: '8px',
                    fontSize: '0.875rem'
                  }}>
                    Profile editing coming soon. Contact support to update your information.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  )
}
