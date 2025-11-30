// Database configuration for Asia-Pacific region

// 您的真实Supabase配置
export const REAL_SUPABASE = {
  PROJECT_URL: "https://injzrpmvnnnbyulvzaay.supabase.co",
  CONNECTION_STRING: "postgresql://postgres:zuzta9-cuwMac-hydbin@injzrpmvnnnbyulvzaay.supabase.co:5432/stock-db?sslmode=require",
  HOST: "injzrpmvnnnbyulvzaay.supabase.co",
  PORT: 5432,
  DATABASE: "stock-db",
  USER: "postgres",
  PASSWORD: "zuzta9-cuwMac-hydbin"
}

// NextAuth.js configuration
export const SUPABASE_CONFIG = {
  NEXTAUTH_URL: process.env.NEXTAUTH_URL || "http://localhost:3000",
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET || "Q0O6tR3sKfpf9QZM5z+p5vXMzdasQKSjHNoqWQvhPCg=",
  PROJECT_REF: "injzrpmvnnnbyulvzaay"
}