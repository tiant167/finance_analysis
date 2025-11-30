#!/usr/bin/env node

import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'
import { REAL_SUPABASE } from '../config/database'

console.log('🚀 Connecting to Supabase database...')

async function main() {
  try {
    console.log('🔗 Testing connection to:', REAL_SUPABASE.HOST)

    // Test basic connectivity
    const pool = new Pool({
      connectionString: REAL_SUPABASE.CONNECTION_STRING,
      ssl: {
        rejectUnauthorized: false
      },
      idleTimeoutMillis: 5000,
      connectionTimeoutMillis: 10000
    })

    const client = await pool.connect()
    console.log('✅ Successfully connected to Supabase')

    // Test the database
    const result = await client.query('SELECT version(), NOW()')
    console.log('📊 PostgreSQL version:', result.rows[0].version)
    console.log('📅 Current time:', result.rows[0].now)

    console.log('📋 Creating database tables...')

    // Create tables manually with standard SQL
    await client.query(`
      -- Users table
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        password TEXT,
        email_verified TIMESTAMP WITH TIME ZONE,
        image TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT TRUE,
        last_login_at TIMESTAMP WITH TIME ZONE
      );

      -- Indexes for users
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);
    `)
    console.log('✅ Users table created')

    await client.query(`
      -- NextAuth.js tables
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        provider TEXT NOT NULL,
        "providerAccountId" TEXT NOT NULL,
        refresh_token TEXT,
        access_token TEXT,
        expires_at INTEGER,
        token_type TEXT,
        scope TEXT,
        id_token TEXT,
        "session_state" TEXT,
        CONSTRAINT accounts_unique_constraint UNIQUE (provider, "providerAccountId")
      );
    `)
    console.log('✅ NextAuth accounts table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "sessionToken" TEXT UNIQUE NOT NULL,
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires TIMESTAMP WITH TIME ZONE NOT NULL
      );
    `)
    console.log('✅ NextAuth sessions table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS portfolio_versions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        "versionNumber" INTEGER NOT NULL,
        "versionName" TEXT NOT NULL,
        notes TEXT,
        "isSnapshot" BOOLEAN DEFAULT FALSE,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT portfolio_versions_unique_constraint UNIQUE ("userId", "versionNumber")
      );
    `)
    console.log('✅ Portfolio versions table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS stock_holdings (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "portfolioVersionId" TEXT NOT NULL REFERENCES portfolio_versions(id) ON DELETE CASCADE,
        "stockCode" TEXT NOT NULL,
        "stockName" TEXT NOT NULL,
        quantity DECIMAL(15,4) NOT NULL CHECK (quantity > 0),
        category TEXT DEFAULT '其他',
        "costBasis" DECIMAL(15,4),
        currency TEXT DEFAULT 'CNY',
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT stock_holdings_unique_constraint UNIQUE ("portfolioVersionId", "stockCode")
      );
    `)
    console.log('✅ Stock holdings table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS stock_price_history (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "stockCode" TEXT NOT NULL,
        date DATE NOT NULL,
        "openPrice" DECIMAL(10,4),
        "closePrice" DECIMAL(10,4),
        "highPrice" DECIMAL(10,4),
        "lowPrice" DECIMAL(10,4),
        volume BIGINT,
        currency TEXT DEFAULT 'CNY',
        "dataSource" TEXT,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT stock_price_history_unique_constraint UNIQUE ("stockCode", date)
      );
    `)
    console.log('✅ Stock price history table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS asset_value_history (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        "portfolioVersionId" TEXT NOT NULL REFERENCES portfolio_versions(id) ON DELETE CASCADE,
        "totalValue" DECIMAL(15,4) NOT NULL,
        "calculationDate" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        "holdingsCount" INTEGER DEFAULT 0,
        CONSTRAINT asset_value_history_unique_constraint UNIQUE ("portfolioVersionId")
      );
    `)
    console.log('✅ Asset value history table created')

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
        email TEXT UNIQUE NOT NULL,
        name TEXT,
        password TEXT,
        email_verified TIMESTAMP WITH TIME ZONE,
        image TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        is_active BOOLEAN DEFAULT TRUE,
        email_verified BOOLEAN DEFAULT FALSE,
        last_login_at TIMESTAMP WITH TIME ZONE
      );
    `)
    console.log('✅ All tables created successfully!')

    // Now test with Prisma
    console.log('🔄 Testing Prisma client connection...')

    const prisma = new PrismaClient({
      log: ['query', 'error', 'warn'],
      datasources: {
        db: {
          url: REAL_SUPABASE.CONNECTION_STRING
        }
      }
    })

    const userCount = await prisma.user.count()
    console.log('📊 Current users in database:', userCount)

    await prisma.$disconnect()

    await client.release()
    await pool.end()

    console.log('🎉 Database migration completed successfully!')
    console.log('✨ Your Supabase database is now ready for production use!')

  } catch (error) {
    console.error('❌ Database connection or migration failed:', error)
    console.log('💡 Suggestion: Check your Supabase connection settings and ensure the database is accessible.')
    console.log('🔄 The application will continue with local storage mode.')
    process.exit(1)
  }
}

// Run the migration
main()
  .then(() => {
    console.log('🎊 Migration script completed successfully!')
  })
  .catch((error) => {
    console.error('💥 Final error in migration script:', error)
    process.exit(1)
  })