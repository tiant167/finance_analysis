import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'

// Test database connection first
export async function testDatabaseConnection(): Promise<boolean> {
  try {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
      console.log('❌ DATABASE_URL not found, using local storage')
      return false
    }

    // Test with simple connection
    const pool = new Pool({
      connectionString,
      ssl: {
        rejectUnauthorized: false // For Supabase remote connections
      },
      idleTimeoutMillis: 3000,
      connectionTimeoutMillis: 5000
    })

    const client = await pool.connect()
    console.log('✅ Successfully connected to Supabase database')

    // Test a simple query
    const result = await client.query('SELECT NOW()')
    console.log('📅 Database time:', result.rows[0].now)

    await client.release()
    await pool.end()

    return true
  } catch (error) {
    console.log('❌ Database connection failed:', error)
    console.log('🔄 Using local storage mode instead')
    return false
  }
}

// Safe Prisma client creation
export async function createSafePrismaClient() {
  const dbConnected = await testDatabaseConnection()

  if (dbConnected) {
    console.log('📊 Initializing Prisma client for Supabase')
    return new PrismaClient({
      log: ['query', 'error', 'warn'],
    })
  } else {
    console.log('🏠 Using local storage mode (no database required)')
    return null
  }
}

// Export the prisma client
export const prisma = new PrismaClient({
  log: ['query', 'error', 'warn'],
})

// Global prisma instance for when database is available
export default prisma;