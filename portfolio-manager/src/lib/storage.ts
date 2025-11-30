// Authentication storage utilities

export const AUTH_KEY = 'portfolio_manager_auth'
export const USER_KEY = 'portfolio_manager_user'
export const TOKEN_KEY = 'portfolio_manager_token'

export interface AuthData {
  user: {
    id: string
    email: string
    name?: string
    emailVerified?: Date | null
    image?: string | null
  }
  accessToken: string
  refreshToken?: string
  expiresAt: string
}

export function setAuthData(data: AuthData) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(AUTH_KEY, JSON.stringify(data))
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    localStorage.setItem(TOKEN_KEY, data.accessToken)
  }
}

export function getAuthData(): AuthData | null {
  if (typeof window === 'undefined') return null

  const data = localStorage.getItem(AUTH_KEY)
  return data ? JSON.parse(data) : null
}

export function getUserData() {
  if (typeof window === 'undefined') return null

  const data = localStorage.getItem(USER_KEY)
  return data ? JSON.parse(data) : null
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function clearAuthData() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(AUTH_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(TOKEN_KEY)
  }
}

export function isAuthenticated(): boolean {
  if (typeof window === 'undefined') return false

  const authData = getAuthData()
  if (!authData) return false

  // Check if token is expired
  const expirationDate = new Date(authData.expiresAt)
  const now = new Date()

  return expirationDate > now
}

// Mock portfolio data storage
export const PORTFOLIO_KEY = 'portfolio_manager_versions'

export interface MockPortfolioVersion {
  id: string
  versionNumber: number
  versionName: string
  notes?: string
  createdAt: string
  updatedAt: string
  holdings: MockStockHolding[]
}

export interface MockStockHolding {
  id: string
  stockCode: string
  stockName: string
  quantity: number
  category: string
  currentPrice?: number
  marketValue?: number
  profit?: number
  profitRate?: number
  costBasis?: number
}

export function getStoredPortfolios(): MockPortfolioVersion[] {
  if (typeof window === 'undefined') return []

  const data = localStorage.getItem(PORTFOLIO_KEY)
  return data ? JSON.parse(data) : []
}

export function savePortfolio(portfolio: MockPortfolioVersion) {
  if (typeof window === 'undefined') return

  const existing = getStoredPortfolios()
  const updated = [...existing, portfolio]
  localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(updated))
}

export function updatePortfolio(portfolio: MockPortfolioVersion) {
  if (typeof window === 'undefined') return

  const existing = getStoredPortfolios()
  const index = existing.findIndex(p => p.id === portfolio.id)

  if (index !== -1) {
    existing[index] = portfolio
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(existing))
  }
}

export function deletePortfolio(id: string) {
  if (typeof window === 'undefined') return

  const existing = getStoredPortfolios()
  const updated = existing.filter(p => p.id !== id)
  localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(updated))
}