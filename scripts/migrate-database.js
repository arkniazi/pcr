const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

// Load environment variables
require('dotenv').config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:')
  console.error('- NEXT_PUBLIC_SUPABASE_URL')
  console.error('- SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function runMigration() {
  try {
    console.log('Starting database migration...')
    
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migration.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    console.log('Executing migration SQL...')
    
    // Execute the migration
    const { error } = await supabase.rpc('exec_sql', { sql: migrationSQL })
    
    if (error) {
      console.error('Migration failed:', error)
      process.exit(1)
    }
    
    console.log('✅ Migration completed successfully!')
    console.log('The database schema has been updated to support all GitHub PR data fields.')
    
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  }
}

// Alternative method if exec_sql RPC doesn't exist
async function runMigrationAlternative() {
  try {
    console.log('Starting database migration (alternative method)...')
    console.log('Please run the following SQL in your Supabase SQL editor:')
    console.log('')
    
    const migrationPath = path.join(__dirname, '..', 'supabase', 'migration.sql')
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8')
    
    console.log(migrationSQL)
    console.log('')
    console.log('After running the SQL, your database will be ready to store GitHub PR data.')
    
  } catch (error) {
    console.error('Error reading migration file:', error)
    process.exit(1)
  }
}

// Check if we can use the RPC method
async function checkRPCAvailable() {
  try {
    const { error } = await supabase.rpc('exec_sql', { sql: 'SELECT 1' })
    return !error
  } catch {
    return false
  }
}

async function main() {
  const rpcAvailable = await checkRPCAvailable()
  
  if (rpcAvailable) {
    await runMigration()
  } else {
    await runMigrationAlternative()
  }
}

main()