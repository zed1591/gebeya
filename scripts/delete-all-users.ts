import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

dotenv.config({ path: '.env' })

const supabaseUrl = process.env.VITE_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function deleteAllUsers() {
  console.log('Fetching all users...')

  const { data: { users } } = await supabase.auth.admin.listUsers()
  
  if (!users || users.length === 0) {
    console.log('No users found.')
    return
  }

  console.log(`Found ${users.length} users. Deleting...`)

  for (const user of users) {
    const { error } = await supabase.auth.admin.deleteUser(user.id)
    if (error) {
      console.error(`Failed to delete user ${user.email}:`, error.message)
    } else {
      console.log(`Deleted user: ${user.email}`)
    }
  }

  console.log('Done deleting all users.')
}

deleteAllUsers().catch(console.error)