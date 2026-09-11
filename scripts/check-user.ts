// Check if user exists in database
// Run: npx tsx scripts/check-user.ts

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://lcxdcowxmgzfjpawdamw.supabase.co'
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxjeGRjb3d4bWd6ZmpwYXdkYW13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5NzU5MjYsImV4cCI6MjA5NzU1MTkyNn0.sQTf1lPnWN8g5yyvdkia_VRN8-NrcBB_5FQHTUHsQ-4'

const supabase = createClient(supabaseUrl, supabaseKey)

async function checkUser() {
  const email = 'zemedabeje19@gmail.com'
  const password = '123456'

  console.log('🔍 Checking user:', email)
  console.log('📡 Supabase URL:', supabaseUrl)
  console.log('')

  try {
    // Test 1: Try to sign in
    console.log('Test 1: Attempting sign in...')
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (signInError) {
      console.log('❌ Sign in failed:', signInError.message)
      
      if (signInError.message.includes('Invalid login credentials')) {
        console.log('\n📋 This could mean:')
        console.log('   1. User does not exist')
        console.log('   2. Password is incorrect')
        console.log('   3. Email is not confirmed')
      }
    } else {
      console.log('✅ Sign in successful!')
      console.log('   User ID:', signInData.user?.id)
      console.log('   Email:', signInData.user?.email)
      console.log('   Email Confirmed:', signInData.user?.email_confirmed_at ? '✅' : '❌')
      console.log('   Created:', signInData.user?.created_at)
    }

    console.log('')

    // Test 2: Check profile exists
    if (signInData.user) {
      console.log('Test 2: Checking profile...')
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', signInData.user.id)
        .single()

      if (profileError) {
        console.log('❌ Profile not found:', profileError.message)
      } else {
        console.log('✅ Profile exists!')
        console.log('   Name:', profile.full_name)
        console.log('   Phone:', profile.phone || 'Not set')
        console.log('   City:', profile.city || 'Not set')
      }

      console.log('')

      // Test 3: Check admin status
      console.log('Test 3: Checking admin status...')
      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('*')
        .eq('user_id', signInData.user.id)
        .single()

      if (adminError) {
        console.log('ℹ️  Not an admin user')
      } else {
        console.log('✅ Admin user!')
        console.log('   Role:', adminData.role)
      }
    }

    console.log('')
    console.log('✅ All checks complete!')

  } catch (err) {
    console.error('❌ Error:', err instanceof Error ? err.message : err)
  }
}

checkUser()
