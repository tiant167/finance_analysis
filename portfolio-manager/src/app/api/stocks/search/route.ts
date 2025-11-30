import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { getCurrentUserFromSession, createAuthErrorResponse } from "@/lib/auth"
import { ExchangeMarket, StockCurrency } from "@/types"

const searchSchema = z.object({
  q: z.string().min(1, '搜索关键词不能为空').max(50, '搜索关键词过长'),
  limit: z.string().optional().default('10').transform(val => parseInt(val)).refine(val => val > 0 && val <= 50, '数量必须在1-50之间'),
  market: z.enum(['SSE', 'SZSE', 'BSE', 'NYSE', 'NASDAQ', 'NYSEAM', 'OTCQX', 'OTCQB', 'PINK', 'HKEX']).optional(),
  country: z.enum(['CN', 'US', 'HK']).optional(), // Country-specific search
})

// 多市场股票数据模拟 - 实际项目应该调用真实API
const mockStockData = [
  // 中国A股
  // 银行股
  { symbol: '000001', name: '平安银行', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '银行', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '600036', name: '招商银行', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '银行', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '601318', name: '中国平安', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '保险', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '601998', name: '中信银行', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '银行', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '001979', name: '招商蛇口', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '房地产', country: 'CN', currency: StockCurrency.CNY },

  // 白酒股
  { symbol: '000858', name: '五粮液', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '白酒', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '600519', name: '贵州茅台', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '白酒', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '000568', name: '泸州老窖', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '白酒', country: 'CN', currency: StockCurrency.CNY },

  // 医疗股
  { symbol: '000538', name: '云南白药', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '医药', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '600276', name: '恒瑞医药', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '医药', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '002001', name: '新和成', market: ExchangeMarket.SZSE, exchange: 'SZSE', sector: '医药', country: 'CN', currency: StockCurrency.CNY },
  { symbol: '600196', name: '复星医药', market: ExchangeMarket.SSE, exchange: 'SSE', sector: '医药', country: 'CN', currency: StockCurrency.CNY },

  // US Stocks
  // Technology Giants
  { symbol: 'AAPL', name: 'Apple Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '科技', country: 'US', currency: StockCurrency.USD },
  { symbol: 'MSFT', name: 'Microsoft Corporation', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '科技', country: 'US', currency: StockCurrency.USD },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '科技', country: 'US', currency: StockCurrency.USD },
  { symbol: 'TSLA', name: 'Tesla Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '新能源', country: 'US', currency: StockCurrency.USD },
  { symbol: 'NVDA', name: 'NVIDIA Corporation', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '芯片', country: 'US', currency: StockCurrency.USD },

  // Consumer Services
  { symbol: 'AMZN', name: 'Amazon.com Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '电商', country: 'US', currency: StockCurrency.USD },
  { symbol: 'META', name: 'Meta Platforms Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '社交媒体', country: 'US', currency: StockCurrency.USD },
  { symbol: 'NFLX', name: 'Netflix Inc.', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: '娱乐', country: 'US', currency: StockCurrency.USD },

  // Financial
  { symbol: 'JPM', name: 'JPMorgan Chase & Co.', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '金融', country: 'US', currency: StockCurrency.USD },
  { symbol: 'BRK-B', name: 'Berkshire Hathaway Inc.', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '多元化', country: 'US', currency: StockCurrency.USD },
  { symbol: 'BAC', name: 'Bank of America Corporation', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '银行', country: 'US', currency: StockCurrency.USD },

  // Consumer Goods
  { symbol: 'HD', name: 'The Home Depot Inc.', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '零售', country: 'US', currency: StockCurrency.USD },
  { symbol: 'PG', name: 'Procter & Gamble Co.', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '消费品', country: 'US', currency: StockCurrency.USD },
  { symbol: 'KO', name: 'The Coca-Cola Company', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '饮料', country: 'US', currency: StockCurrency.USD },

  // Healthcare
  { symbol: 'UNH', name: 'UnitedHealth Group Incorporated', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '医疗', country: 'US', currency: StockCurrency.USD },
  { symbol: 'LLY', name: 'Eli Lilly and Company', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '医药', country: 'US', currency: StockCurrency.USD },

  // Energy and Industrial
  { symbol: 'XOM', name: 'Exxon Mobil Corporation', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '能源', country: 'US', currency: StockCurrency.USD },
  { symbol: 'MA', name: 'Mastercard Incorporated', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '支付', country: 'US', currency: StockCurrency.USD },

  // Airlines (including those with special characters)
  { symbol: 'BA', name: 'The Boeing Company', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: '航空', country: 'US', currency: StockCurrency.USD },

  // US ETFs - 主要ETF产品
  { symbol: 'QQQ', name: 'Invesco QQQ Trust', market: ExchangeMarket.NASDAQ, exchange: 'NASDAQ', sector: 'ETF-科技', country: 'US', currency: StockCurrency.USD },
  { symbol: 'IVV', name: 'iShares Core S&P 500 ETF', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-大盘', country: 'US', currency: StockCurrency.USD },
  { symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-大盘', country: 'US', currency: StockCurrency.USD },
  { symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-全市场', country: 'US', currency: StockCurrency.USD },
  { symbol: 'VOO', name: 'Vanguard S&P 500 ETF', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-大盘', country: 'US', currency: StockCurrency.USD },
  { symbol: 'ARKK', name: 'ARK Innovation ETF', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-创新', country: 'US', currency: StockCurrency.USD },
  { symbol: 'XLF', name: 'Financial Select Sector SPDR Fund', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-金融', country: 'US', currency: StockCurrency.USD },
  { symbol: 'XLK', name: 'Technology Select Sector SPDR Fund', market: ExchangeMarket.NYSE, exchange: 'NYSE', sector: 'ETF-科技', country: 'US', currency: StockCurrency.USD }
]

// 模拟股票价格数据 (实际项目中应该从API获取)
function getMockStockPrice(symbol: string): number {
  const basePrices: Record<string, number> = {
    // A股
    '000001': 11.50, '600036': 35.20, '601318': 48.30, '601998': 6.80, '001979': 12.50,
    '000858': 142.50, '600519': 1680.00, '000568': 165.80,
    '000538': 56.80, '600276': 42.50, '002001': 18.90, '600196': 28.50,

    // 美股
    'AAPL': 185.50, 'MSFT': 378.90, 'GOOGL': 138.20, 'TSLA': 248.50, 'NVDA': 495.20,
    'AMZN': 155.90, 'META': 336.20, 'NFLX': 445.60,
    'JPM': 155.30, 'BRK-B': 357.80, 'BAC': 29.50,
    'HD': 345.20, 'PG': 155.90, 'KO': 58.60,
    'UNH': 545.80, 'LLY': 585.90,
    'XOM': 102.40, 'MA': 394.50,
    'BA': 164.30,

    // 美股ETF产品
    'QQQ': 395.50, 'IVV': 476.80, 'SPY': 476.20, 'VTI': 254.80, 'VOO': 434.60,
    'ARKK': 42.30, 'XLF': 42.50, 'XLK': 175.60
  }

  // 添加一些随机波动
  const basePrice = basePrices[symbol] || 50
  const variation = (Math.random() - 0.5) * 10 // -5% 到 +5% 的波动
  return parseFloat((basePrice * (1 + variation / 100)).toFixed(2))
}

// GET: 股票搜索
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url)
    const searchParams = Object.fromEntries(url.searchParams.entries())

    const parsed = searchSchema.parse(searchParams)
    const { q, limit, market, country } = parsed

    // 检查缓存
    const cacheKey = `${q}_${market || ''}_${country || ''}`
    const cacheExpiry = new Date(Date.now() + 30 * 60 * 1000) // 30分钟缓存

    const cachedResult = await prisma.stockSearchCache.findFirst({
      where: {
        searchQuery: cacheKey,
        market: market || undefined
      },
      select: { results: true, expiredAt: true }
    }).catch(() => null)

    let stocks

    if (cachedResult && cachedResult.expiredAt > new Date()) {
      // 使用缓存
      stocks = cachedResult.results as any[]
    } else {
      // 模拟搜索（实际项目中应该调用真实API）
      const searchTerm = q.toLowerCase()

      const filteredStocks = mockStockData.filter(stock => {
        const matchSymbol = stock.symbol.toLowerCase().includes(searchTerm)
        const matchName = stock.name.toLowerCase().includes(searchTerm)
        const matchSector = stock.sector.toLowerCase().includes(searchTerm)
        const matchMarket = !market || stock.market === market
        const matchCountry = !country || stock.country === country

        return (matchSymbol || matchName || matchSector) && matchMarket && matchCountry
      })

      // 添加实时价格数据
      stocks = filteredStocks.map(stock => ({
        symbol: stock.symbol,
        code: stock.symbol, // 为向后兼容保留code字段
        name: stock.name,
        market: stock.market,
        exchange: stock.exchange,
        sector: stock.sector,
        country: stock.country,
        currency: stock.currency,
        currentPrice: getMockStockPrice(stock.symbol),
        previousClose: getMockStockPrice(stock.symbol),
        marketCap: Math.floor(Math.random() * 500000000000), // 随机市值
        change: (Math.random() - 0.5) * 10,
        changePercent: (Math.random() - 0.5) * 5,
        isUSMarket: stock.country === 'US' // 辅助标识字段
      }))

      // 缓存结果 (兼容性缓存逻辑)
      try {
        if (market) {
          // 有市场参数时使用新结构
          await prisma.stockSearchCache.upsert({
            where: { searchQuery_market: { searchQuery: cacheKey, market } },
            create: {
              searchQuery: cacheKey,
              market: market,
              results: stocks,
              resultCount: stocks.length,
              expiredAt: cacheExpiry
            },
            update: {
              results: stocks,
              resultCount: stocks.length,
              expiredAt: cacheExpiry
            }
          })
        } else {
          // 无市场参数时使用findFirst方式
          const existingCache = await prisma.stockSearchCache.findFirst({
            where: {
              searchQuery: cacheKey,
              market: null
            }
          })

          if (existingCache) {
            await prisma.stockSearchCache.update({
              where: { id: existingCache.id },
              data: {
                results: stocks,
                resultCount: stocks.length,
                expiredAt: cacheExpiry
              }
            })
          } else {
            await prisma.stockSearchCache.create({
              data: {
                searchQuery: cacheKey,
                results: stocks,
                resultCount: stocks.length,
                expiredAt: cacheExpiry
              }
            })
          }
        }
      } catch (cacheError) {
        console.warn('Cache write failed:', cacheError)
        // 缓存失败不影响搜索结果返回
      }
    }

    // 限制结果数量
    const limitedStocks = stocks.slice(0, limit)

    // Secure JWT-based authentication - replace dangerous x-user-email header
    let currentUser
    let userAccess = 'guest'
    try {
      currentUser = await getCurrentUserFromSession(request)
      userAccess = currentUser ? 'verified' : 'guest'
    } catch (error) {
      // Authentication is optional for stock search, so we continue without error
      console.log('Stock search: Authentication optional, continuing as guest')
    }

    return NextResponse.json({
      success: true,
      data: {
        stocks: limitedStocks,
        totalCount: stocks.length,
        cached: !!cachedResult,
        userAccess: userAccess
      }
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '搜索参数验证失败',
            details: error.issues.reduce((acc, err) => {
              const key = Array.isArray(err.path) && err.path.length > 0 ? String(err.path[0]) : 'unknown'
              acc[key] = err.message
              return acc
            }, {} as Record<string, string>)
          }
        },
        { status: 400 }
      )
    }

    console.error('Stock search error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '搜索服务暂时不可用' } },
      { status: 500 }
    )
  }
}

// POST: 保存搜索历史（可选功能）
export async function POST(request: NextRequest) {
  try {
    // Secure JWT-based authentication - replace dangerous x-user-email header
    const currentUser = await getCurrentUserFromSession(request)
    if (!currentUser || !currentUser.email) {
      return createAuthErrorResponse('用户未认证')
    }

    const body = await request.json()
    const { query, resultsCount } = z.object({
      query: z.string().min(1),
      resultsCount: z.number().optional()
    }).parse(body)

    // 这里可以保存搜索历史，用于个性化推荐等
    // await saveSearchHistory(userEmail, query, resultsCount)

    return NextResponse.json({
      success: true,
      message: '搜索历史已保存'
    })

  } catch (error) {
    console.error('Save search history error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '保存搜索历史失败' } },
      { status: 500 }
    )
  }
}