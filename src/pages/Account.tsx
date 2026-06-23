import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Package, User, LogOut, Shield, MapPin, CreditCard, HeadphonesIcon, Gift, ChevronRight, CheckCircle, Truck, XCircle, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import type { Order, OrderTracking } from '../types/database'

export default function Account() {
  const { user, signOut } = useAuth()
  const [orders, setOrders] = useState<(Order & { order_items: { quantity: number; product: { name: string; image_url: string } }[], tracking?: OrderTracking[] })[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'profile'>('dashboard')

  useEffect(() => {
    if (!user) return
    const fetchOrders = async () => {
      const { data } = await supabase
        .from('orders')
        .select('*, order_items(quantity, product:products(name, image_url)), tracking:order_tracking(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (data) setOrders(data as typeof orders)
      setLoading(false)
    }
    fetchOrders()
  }, [user])

  const formatPrice = (price: number) => new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', minimumFractionDigits: 0 }).format(price)
  const formatDate = (date: string) => new Date(date).toLocaleDateString('en-ET', { year: 'numeric', month: 'long', day: 'numeric' })

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = { pending: 'var(--warning-600)', confirmed: 'var(--brand-primary-600)', processing: 'var(--brand-primary-700)', shipped: 'var(--info-600)', delivered: 'var(--success-600)', cancelled: 'var(--error-600)' }
    return colors[status] || 'var(--gray-600)'
  }

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/'
  }

  if (!user) {
    return (
      <div style={{ background: 'white', minHeight: '60vh', padding: '4rem 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', border: '1px solid var(--gray-300)', padding: '3rem', borderRadius: '8px', maxWidth: '400px', width: '100%' }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 400, marginBottom: '1.5rem' }}>Sign in</h1>
          <Link to="/auth"><button className="btn-accent" style={{ width: '100%' }}>Sign In securely</button></Link>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: 'white', minHeight: '100vh', paddingBottom: '4rem' }}>
      <div className="container" style={{ paddingTop: '2rem' }}>
        
        {/* Breadcrumbs */}
        <div style={{ fontSize: '0.875rem', color: 'var(--gray-600)', marginBottom: '1rem' }}>
          {activeTab !== 'dashboard' && (
            <>
              <button onClick={() => setActiveTab('dashboard')} style={{ color: 'var(--brand-primary-700)', cursor: 'pointer' }}>Your Account</button>
              <span style={{ margin: '0 0.5rem' }}>›</span>
              <span style={{ color: 'var(--gray-900)' }}>
                {activeTab === 'orders' ? 'Your Orders' : 'Login & Security'}
              </span>
            </>
          )}
        </div>

        {activeTab === 'dashboard' && (
          <div>
            <h1 style={{ fontSize: '2rem', fontWeight: 400, marginBottom: '2rem', color: 'var(--gray-900)' }}>Your Account</h1>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
              
              {/* Account Cards */}
              <div 
                onClick={() => setActiveTab('orders')} 
                style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}
              >
                <div style={{ paddingTop: '0.25rem' }}><Package size={48} color="var(--brand-primary-600)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Your Orders</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Track, return, or buy things again</p>
                </div>
              </div>

              <div 
                onClick={() => setActiveTab('profile')} 
                style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}
              >
                <div style={{ paddingTop: '0.25rem' }}><Shield size={48} color="var(--brand-primary-600)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Login & security</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Edit login, name, and mobile number</p>
                </div>
              </div>

              <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <div style={{ paddingTop: '0.25rem' }}><MapPin size={48} color="var(--brand-primary-600)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Your Addresses</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Edit addresses for orders and gifts</p>
                </div>
              </div>

              <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <div style={{ paddingTop: '0.25rem' }}><CreditCard size={48} color="var(--brand-primary-600)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Payment options</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Edit or add payment methods</p>
                </div>
              </div>

              <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <div style={{ paddingTop: '0.25rem' }}><HeadphonesIcon size={48} color="var(--brand-primary-600)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Contact Us</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Contact our customer service via phone or chat</p>
                </div>
              </div>

              <div onClick={handleSignOut} style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', padding: '1rem 1.5rem', display: 'flex', gap: '1rem', cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'var(--gray-50)'} onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                <div style={{ paddingTop: '0.25rem' }}><LogOut size={48} color="var(--error-500)" strokeWidth={1} /></div>
                <div>
                  <h2 style={{ fontSize: '1.125rem', fontWeight: 400, marginBottom: '0.25rem', color: 'var(--gray-900)' }}>Sign Out</h2>
                  <p style={{ color: 'var(--gray-600)', fontSize: '0.9375rem', lineHeight: 1.4 }}>Securely log out of your account</p>
                </div>
              </div>

            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h1 style={{ fontSize: '1.75rem', fontWeight: 400, color: 'var(--gray-900)' }}>Your Orders</h1>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-500)' }} />
                  <input type="text" placeholder="Search all orders" style={{ padding: '0.5rem 1rem 0.5rem 2rem', border: '1px solid var(--gray-400)', borderRadius: '4px', outline: 'none', fontSize: '0.875rem', width: '250px' }} />
                </div>
                <button style={{ padding: '0.5rem 1rem', background: 'var(--gray-800)', color: 'white', border: 'none', borderRadius: '4px', fontSize: '0.875rem', cursor: 'pointer' }}>Search Orders</button>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', borderBottom: '1px solid var(--gray-300)', marginBottom: '1.5rem' }}>
              <button style={{ paddingBottom: '0.5rem', borderBottom: '2px solid var(--brand-primary-700)', fontWeight: 700, color: 'var(--gray-900)' }}>Orders</button>
              <button style={{ paddingBottom: '0.5rem', color: 'var(--brand-primary-700)', fontWeight: 500 }}>Buy Again</button>
              <button style={{ paddingBottom: '0.5rem', color: 'var(--brand-primary-700)', fontWeight: 500 }}>Not Yet Shipped</button>
              <button style={{ paddingBottom: '0.5rem', color: 'var(--brand-primary-700)', fontWeight: 500 }}>Cancelled Orders</button>
            </div>

            <p style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '0.9375rem' }}>{orders.length} orders placed in the past 3 months</p>

            {loading ? (
               <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                 {[...Array(3)].map((_, i) => <div key={i} className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />)}
               </div>
            ) : orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem', background: 'var(--gray-50)', borderRadius: '8px', border: '1px solid var(--gray-200)' }}>
                <Package size={48} color="var(--gray-400)" style={{ margin: '0 auto 1rem' }} />
                <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem' }}>Looks like you haven't placed an order.</h3>
                <Link to="/products" style={{ color: 'var(--brand-primary-700)', fontWeight: 600 }}>Start shopping</Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {orders.map(order => (
                  <div key={order.id} style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', overflow: 'hidden' }}>
                    {/* Order Header */}
                    <div style={{ background: 'var(--gray-100)', padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--gray-300)', fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                      <div style={{ display: 'flex', gap: '3rem' }}>
                        <div>
                          <div style={{ textTransform: 'uppercase' }}>Order Placed</div>
                          <div style={{ color: 'var(--gray-900)' }}>{formatDate(order.created_at)}</div>
                        </div>
                        <div>
                          <div style={{ textTransform: 'uppercase' }}>Total</div>
                          <div style={{ color: 'var(--gray-900)' }}>{formatPrice(order.total)}</div>
                        </div>
                        <div>
                          <div style={{ textTransform: 'uppercase' }}>Dispatch to</div>
                          <div style={{ color: 'var(--brand-primary-700)', display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer' }}>
                            {user.user_metadata?.full_name || 'Customer'} <ChevronRight size={14} />
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ textTransform: 'uppercase' }}>Order # {order.id.slice(0, 13).toUpperCase()}</div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '0.25rem' }}>
                          <span style={{ color: 'var(--brand-primary-700)', cursor: 'pointer' }}>View order details</span>
                          <span style={{ color: 'var(--gray-300)' }}>|</span>
                          <span style={{ color: 'var(--brand-primary-700)', cursor: 'pointer' }}>Invoice</span>
                        </div>
                      </div>
                    </div>

                    {/* Order Body */}
                    <div style={{ padding: '1.5rem', background: 'white' }}>
                      <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '0.5rem', color: getStatusColor(order.status), textTransform: 'capitalize' }}>
                        {order.status === 'delivered' ? 'Delivered' : order.status === 'shipped' ? 'Arriving soon' : order.status}
                      </h3>
                      <p style={{ color: 'var(--gray-600)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
                        {order.status === 'delivered' ? 'Your package was left near the front door or porch.' : 'Track your package for more detailed information.'}
                      </p>
                      
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '2rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1 }}>
                          {order.order_items.map((item, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: '1rem' }}>
                              <Link to={`/product/${item.product?.name}`} style={{ width: '90px', height: '90px', flexShrink: 0, background: 'var(--surface-tertiary)', borderRadius: '4px' }}>
                                <img src={item.product?.image_url} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                              </Link>
                              <div>
                                <Link to={`/product/${item.product?.name}`} style={{ color: 'var(--brand-primary-700)', fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.4, display: 'inline-block', marginBottom: '0.25rem' }}>
                                  {item.product?.name}
                                </Link>
                                <div style={{ color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Qty: {item.quantity}</div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                  <button style={{ padding: '0.25rem 0.75rem', background: 'var(--gray-100)', border: '1px solid var(--gray-300)', borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 500 }}>Return or replace items</button>
                                  <button style={{ padding: '0.25rem 0.75rem', background: 'var(--gray-100)', border: '1px solid var(--gray-300)', borderRadius: '100px', fontSize: '0.8125rem', fontWeight: 500 }}>Share gift receipt</button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '220px' }}>
                          <Link to="/order-tracking"><button className="btn-accent" style={{ width: '100%', padding: '0.5rem', fontSize: '0.9375rem' }}>Track package</button></Link>
                          <button style={{ width: '100%', padding: '0.5rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 500, boxShadow: 'var(--shadow-xs)' }}>Write a product review</button>
                          <button style={{ width: '100%', padding: '0.5rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.9375rem', fontWeight: 500, boxShadow: 'var(--shadow-xs)' }}>Hide order</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div style={{ maxWidth: '600px' }}>
            <h1 style={{ fontSize: '2rem', fontWeight: 400, marginBottom: '2rem', color: 'var(--gray-900)' }}>Login & security</h1>
            
            <div style={{ border: '1px solid var(--gray-300)', borderRadius: '8px', overflow: 'hidden' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Name</div>
                  <div style={{ color: 'var(--gray-600)', fontSize: '0.9375rem' }}>{user.user_metadata?.full_name || 'Customer'}</div>
                </div>
                <button style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.875rem', fontWeight: 500 }}>Edit</button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Email</div>
                  <div style={{ color: 'var(--gray-600)', fontSize: '0.9375rem' }}>{user.email}</div>
                </div>
                <button style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.875rem', fontWeight: 500 }}>Edit</button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--gray-200)' }}>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Primary mobile number</div>
                  <div style={{ color: 'var(--gray-600)', fontSize: '0.9375rem' }}>+251 911 *** ***</div>
                </div>
                <button style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.875rem', fontWeight: 500 }}>Edit</button>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem' }}>
                <div>
                  <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Password</div>
                  <div style={{ color: 'var(--gray-600)', fontSize: '0.9375rem' }}>********</div>
                </div>
                <button style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '100px', fontSize: '0.875rem', fontWeight: 500 }}>Edit</button>
              </div>
            </div>
            
            <div style={{ marginTop: '2rem' }}>
              <button onClick={() => setActiveTab('dashboard')} style={{ padding: '0.5rem 1rem', background: 'white', border: '1px solid var(--gray-400)', borderRadius: '8px', fontWeight: 500 }}>Done</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
