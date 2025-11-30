// Market and Currency Enums (matching Prisma enums)
export enum ExchangeMarket {
  // Chinese A-shares
  SSE = 'SSE',     // 上海证券交易所
  SZSE = 'SZSE',   // 深圳证券交易所
  BSE = 'BSE',     // 北京证券交易所

  // US Markets
  NYSE = 'NYSE',       // New York Stock Exchange
  NASDAQ = 'NASDAQ',   // NASDAQ
  NYSEAM = 'NYSEAM',   // NYSE American (AMEX)
  OTCQX = 'OTCQX',     // OTC Markets - OTCQX
  OTCQB = 'OTCQB',     // OTC Markets - OTCQB
  PINK = 'PINK',       // OTC Markets - Pink Sheets

  // Hong Kong
  HKEX = 'HKEX',       // 香港交易所
}

export enum StockCurrency {
  CNY = 'CNY', // Chinese Yuan
  USD = 'USD', // US Dollar
  HKD = 'HKD', // Hong Kong Dollar
  EUR = 'EUR', // Euro
  JPY = 'JPY', // Japanese Yen
}

export interface StockBasicInfo {
  id?: string
  symbol: string
  name: string
  market: ExchangeMarket
  exchange?: string
  country: string
  currency: StockCurrency
  sector?: string
  industry?: string
  marketCap?: number
  description?: string
  listedDate?: string
  isActive?: boolean
  website?: string
  logo?: string
  currentPrice?: number
  change?: number
  changePercent?: number
  volume?: number
  high?: number
  low?: number
  open?: number
  previousClose?: number
}

export interface StockInfo {
  code: string // Keep this for backward compatibility, maps to symbol
  name: string
  market: ExchangeMarket
  exchange?: string
  country: string
  currency: StockCurrency
  sector?: string
  currentPrice?: number
  change?: number
  changePercent?: number
  marketCap?: number
  volume?: number
  high?: number
  low?: number
  open?: number
  previousClose?: number
  isUSMarket?: boolean // Helper flag to identify US stocks quickly
}

export interface StockHolding {
  id: string
  stockCode: string
  stockName: string
  quantity: number
  category: string
  costBasis?: number
  currency: StockCurrency
  market: ExchangeMarket
  country: string
  currentPrice?: number
  marketValue?: number
  profit?: number
  profitRate?: number
}

export interface PortfolioVersion {
  id: string
  versionNumber: number
  versionName: string
  notes?: string
  isSnapshot: boolean
  createdAt: string
  updatedAt: string
  holdings: StockHolding[]
  holdingsCount?: number
  totalValue?: number
  totalCost?: number
  totalProfit?: number
  profitRate?: number
}

export interface CategoryBreakdown {
  category: string
  value: number
  percentage: number
  stockCount: number
  holdings: {
    stockCode: string
    name: string
    value: number
    percentage: number
  }[]
}

export interface AssetTrendData {
  date: string
  totalValue: number
  totalCost: number
  profit: number
  profitRate: number
}

export interface TrendSummary {
  startValue: number
  endValue: number
  totalChange: number
  totalChangeRate: number
  minValue: number
  maxValue: number
}

export interface TimeRange {
  label: string
  value: string
  days: number
}

export interface ApiResponse<T> {
  success: boolean
  data?: T
  message?: string
  error?: {
    code: string
    message: string
    details?: any
  }
  timestamp: string
  requestId?: string
}

export interface SearchParams {
  q: string
  limit?: number
  market?: ExchangeMarket
  country?: string
}

export interface HistoricalPriceData {
  date: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}