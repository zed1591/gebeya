// Test if admin check works the same way frontend does
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://lcxdcowxmgzfjpawdamw.supabase.co'
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxjeGRjb3d4bWd6ZmpwYXdkYW13Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5NzU5MjYsImV4cCI6MjA5NzU1MTkyNn0.sQTf1lPnWN8g5yyvdkia_VRN8-NrcBB_5FQHTUHsQ-4'

const supabase = createClient(supabaseUrl, supabaseKey)

async function testFrontendAdminCheck() {
  console.log('🧪 Testing Frontend Admin Check Logic\n')

  // Step 1: Sign in
  console.log('Step 1: Sign in...')
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'zemedabeje19@gmail.com',
    password: '123456'
  })

  if (signInError) {
    console.log('❌ Sign in failed:', signInError.message)
    return
  }

  console.log('✅ Signed in as:', signInData.user?.email)
  console.log('')

  // Step 2: Check admin status (EXACTLY like frontend does in useAuth.tsx)
  console.log('Step 2: Checking admin status (frontend method)...')
  try {
    const { data: adminData, error: adminError } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', signInData.user?.id)
      .single()

    console.log('Query result:', { adminData, adminError })
    
    const isAdmin = !!adminData
    console.log('Is Admin (!!adminData):', isAdmin)

    if (isAdmin) {
      console.log('✅ Frontend should see: isAdmin = TRUE')
      console.log('✅ Admin Panel tab SHOULD BE VISIBLE')
    } else {
      console.log('❌ Frontend sees: isAdmin = FALSE')
      console.log('❌ Admin Panel tab WILL BE HIDDEN')
      
      if (adminError) {
        console.log('\n⚠️  Error occurred:', adminError.message)
        console.log('⚠️  This might be why isAdmin is false!')
      }
    }
  } catch (err) {
    console.log('❌ Exception in admin check:', err)
    console.log('⚠️  Frontend will default to: isAdmin = FALSE')
  }

  console.log('')

  // Step 3: Alternative check method
  console.log('Step 3: Alternative check (without .single())...')
  const { data: adminList, error: listError } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', signInData.user?.id)

  console.log('Query result:', { adminList, listError })
  console.log('Is Admin (array check):', adminList && adminList.length > 0)

  console.log('')

  // Step 4: Check RLS policies
  console.log('Step 4: Checking admin_users table permissions...')
  const { data: allAdmins, error: allError } = await supabase
    .from('admin_users')
    .select('*')

  if (allError) {
    console.log('❌ Cannot read admin_users table:', allError.message)
    console.log('⚠️  This is likely an RLS (Row Level Security) issue!')
    console.log('⚠️  Frontend cannot check admin status!')
  } else {
    console.log('✅ Can read admin_users table')
    console.log('   Total admins visible:', allAdmins?.length || 0)
    if (allAdmins && allAdmins.length > 0) {
      console.log('   Admin users:', allAdmins.map((a: any) => ({
        user_id: a.user_id.substring(0, 8) + '...',
        role: a.role
      })))
    }
  }

  console.log('')
  console.log('✅ Test complete!')
}

testFrontendAdminCheck().catch(err => {
  console.error('Test failed:', err)
})
