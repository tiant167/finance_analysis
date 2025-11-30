import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { ExchangeMarket } from "@prisma/client"
import { getCurrentUserFromSession, createAuthErrorResponse } from "@/lib/auth"

// 扩展股票即时价格数据（包含A股和美股）
const stockPriceData: Record<string, any> = {
  // A股数据
  '000001': {
    code: '000001',
    symbol: '000001',
    name: '平安银行',
    currentPrice: 11.50,
    previousClose: 11.27,
    open: 11.30,
    high: 11.65,
    low: 11.25,
    volume: 125600000,
    marketCap: 255800000000,
    currency: 'CNY',
    exchange: 'SZSE',
    market: 'SZSE',
    country: 'CN',
    sector: '银行',
    timestamp: new Date('2024-01-15T15:00:00+08:00')
  },
  '600036': {
    code: '600036',
    symbol: '600036',
    name: '招商银行',
    currentPrice: 35.20,
    previousClose: 35.70,
    open: 35.90,
    high: 36.10,
    low: 35.10,
    volume: 256800000,
    marketCap: 852000000000,
    currency: 'CNY',
    exchange: 'SSE',
    market: 'SSE',
    country: 'CN',
    sector: '银行',
    timestamp: new Date('2024-01-15T15:00:00+08:00')
  },
  // 美股数据
  'AAPL': {
    code: 'AAPL',
    symbol: 'AAPL',
    name: 'Apple Inc.',
    currentPrice: 185.50,
    previousClose: 181.95,
    open: 183.20,
    high: 187.00,
    low: 182.50,
    volume: 156000000,
    marketCap: 2850000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '科技',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'MSFT': {
    code: 'MSFT',
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    currentPrice: 378.90,
    previousClose: 372.06,
    open: 374.50,
    high: 382.00,
    low: 373.00,
    volume: 89200000,
    marketCap: 2850000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '科技',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'TSLA': {
    code: 'TSLA',
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    currentPrice: 248.50,
    previousClose: 250.70,
    open: 251.00,
    high: 253.50,
    low: 246.00,
    volume: 68500000,
    marketCap: 802000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '新能源',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'NVDA': {
    code: 'NVDA',
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    currentPrice: 495.20,
    previousClose: 489.90,
    open: 492.00,
    high: 499.00,
    low: 487.50,
    volume: 42300000,
    marketCap: 1230000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '芯片',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'META': {
    code: 'META',
    symbol: 'META',
    name: 'Meta Platforms Inc.',
    currentPrice: 336.20,
    previousClose: 332.50,
    open: 334.00,
    high: 340.00,
    low: 331.00,
    volume: 23400000,
    marketCap: 856000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '社交媒体',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'GOOGL': {
    code: 'GOOGL',
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    currentPrice: 138.20,
    previousClose: 138.85,
    open: 139.00,
    high: 141.50,
    low: 137.20,
    volume: 45600000,
    marketCap: 1730000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: '科技',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  // 美股ETF产品价格数据
  'QQQ': {
    code: 'QQQ',
    symbol: 'QQQ',
    name: 'Invesco QQQ Trust',
    currentPrice: 395.50,
    previousClose: 393.20,
    open: 394.00,
    high: 397.50,
    low: 392.00,
    volume: 35600000,
    marketCap: 158000000000,
    currency: 'USD',
    exchange: 'NASDAQ',
    market: 'NASDAQ',
    country: 'US',
    sector: 'ETF-科技',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'IVV': {
    code: 'IVV',
    symbol: 'IVV',
    name: 'iShares Core S&P 500 ETF',
    currentPrice: 476.80,
    previousClose: 474.90,
    open: 475.50,
    high: 478.50,
    low: 474.00,
    volume: 125000000,
    marketCap: 312000000000,
    currency: 'USD',
    exchange: 'NYSE',
    market: 'NYSE',
    country: 'US',
    sector: 'ETF-大盘',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  },
  'SPY': {
    code: 'SPY',
    symbol: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    currentPrice: 476.20,
    previousClose: 475.10,
    open: 475.80,
    high: 479.00,
    low: 474.50,
    volume: 89000000,
    marketCap: 428000000000,
    currency: 'USD',
    exchange: 'NYSE',
    market: 'NYSE',
    country: 'US',
    sector: 'ETF-大盘',
    timestamp: new Date('2024-01-15T16:00:00+08:00')
  }
}

// GET: 获取股票实时价格
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const stockCode = (await params).code

    // Secure JWT-based authentication - replace dangerous x-user-email header
    const currentUser = await getCurrentUserFromSession(request)
    if (!currentUser || !currentUser.id) {
      return createAuthErrorResponse('用户未认证')
    }

    // 解析查询参数
    const url = new URL(request.url)
    const market = url.searchParams.get('market')

    // 验证股票代码格式 - 支持6位数字A股代码和美股代码
    const aStockCodeSchema = z.string().regex(/^\d{6}$/, '股票代码必须是6位数字')
    const usStockCodeSchema = z.string().regex(/^[A-Z]{1,5}$/, '美股代码必须是1-5个大写字母')

    // 确定验证规则：如果有market参数则根据类型验证，否则自动识别
    let isValidStockCode = false
    let isUSTock = false

    const aStockResult = aStockCodeSchema.safeParse(stockCode)
    const usStockResult = usStockCodeSchema.safeParse(stockCode)

    if (market) {
      try {
        // 验证market参数是否为有效的交易所
        const validMarket = market.toUpperCase() as ExchangeMarket
        // 检查是否是有效的交易所枚举值
        const validMarkets = Object.values(ExchangeMarket)
        if (!validMarkets.includes(validMarket)) {
          return NextResponse.json(
            {
              success: false,
              error: {
                code: 'INVALID_MARKET',
                message: '不支持的股票市场',
                details: `不支持的市场: ${market}, 支持的市场: ${validMarkets.join(', ')}`
              }
            },
            { status: 400 }
          )
        }

        if (['SSE', 'SZSE', 'BSE'].includes(validMarket)) {
          // A股市场
          isValidStockCode = aStockResult.success
        } else {
          // 美股市场
          isValidStockCode = usStockResult.success
          isUSTock = true
        }
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'INVALID_MARKET',
              message: '不支持的股票市场',
              details: `不支持的市场: ${market}`
            }
          },
          { status: 400 }
        )
      }
    } else {
      // 自动识别
      if (aStockResult.success) {
        isValidStockCode = true
        isUSTock = false
      } else if (usStockResult.success) {
        isValidStockCode = true
        isUSTock = true
      }
    }

    if (!isValidStockCode) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_PARAM',
            message: '股票代码格式错误',
            details: isUSTock ? '美股代码必须是1-5个大写字母' : '股票代码必须是6位数字'
          }
        },
        { status: 400 }
      )
    }

    let stockPrice
    let marketToUse: ExchangeMarket

    // 根据代码自动确定市场，或者使用查询参数指定
    if (market) {
      marketToUse = market.toUpperCase() as ExchangeMarket
    } else {
      if (isUSTock) {
        marketToUse = ExchangeMarket.NASDAQ // 默认为纳斯达克
      } else {
        if (stockCode.startsWith('6')) marketToUse = ExchangeMarket.SSE // 上证
        else if (stockCode.startsWith('0')) marketToUse = ExchangeMarket.SZSE // 深证
        else marketToUse = ExchangeMarket.SZSE // 默认深交所
      }
    }

    // 首先检查数据库缓存的股票价格
    const cacheExpiry = new Date(Date.now() - 30 * 60 * 1000) // 30分钟前的数据
    const cachedPrice = await prisma.stockPriceHistory.findFirst({
      where: {
        stockCode: stockCode,
        market: marketToUse,  // 新增市场字段过滤
        createdAt: { gt: cacheExpiry },
        dataSource: 'api_cache'
      },
      orderBy: { createdAt: 'desc' }
    })

    if (cachedPrice) {
      // 使用缓存数据
      stockPrice = {
        code: stockCode,
        symbol: stockCode,
        name: '未知股票', // 需要从数据库或API获取
        currentPrice: cachedPrice.closePrice?.toNumber(),
        previousClose: cachedPrice.closePrice?.toNumber(),
        open: cachedPrice.openPrice?.toNumber(),
        high: cachedPrice.highPrice?.toNumber(),
        low: cachedPrice.lowPrice?.toNumber(),
        volume: cachedPrice.volume?.toString(),
        timestamp: cachedPrice.createdAt,
        currency: cachedPrice.currency,
        market: marketToUse,
        country: cachedPrice.currency === 'CNY' ? 'CN' : 'US'
      }
    } else {
      // 使用模拟数据（实际项目应该调用真实API）
      const mockData = stockPriceData[stockCode]

      if (!mockData) {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'NOT_FOUND',
              message: `未找到股票代码: ${stockCode}`
            }
          },
          { status: 404 }
        )
      }

      // 缓存模拟数据到数据库（用于演示）
      stockPrice = {
        ...mockData,
        timestamp: new Date()
      }

      // 保存到数据库缓存
      try {
        await prisma.stockPriceHistory.upsert({
          where: {
            stockCode_market_date: {
              stockCode: stockCode,
              market: marketToUse,
              date: new Date()
            }
          },
          create: {
            stockCode: stockCode,
            market: marketToUse,
            date: new Date(),
            openPrice: mockData.open,
            closePrice: mockData.currentPrice,
            highPrice: mockData.high,
            lowPrice: mockData.low,
            volume: BigInt(mockData.volume),
            currency: mockData.currency,
            dataSource: 'api_cache'
          },
          update: {
            openPrice: mockData.open,
            closePrice: mockData.currentPrice,
            highPrice: mockData.high,
            lowPrice: mockData.low,
            volume: BigInt(mockData.volume)
          }
        })
      } catch (cacheError) {
        console.warn('Cache save error:', cacheError)
      }
    }

    return NextResponse.json({
      success: true,
      data: stockPrice
    })

  } catch (error) {
    console.error('Get stock price error:', error)

    // 改进错误处理，返回更具体的错误信息
    if (error instanceof Error) {
      console.error('Error details:', error.message)

      // Prisma 验证错误
      if (error.name === 'PrismaClientValidationError') {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'DATABASE_VALIDATION_ERROR',
              message: '数据库验证错误，请检查提交的数据格式',
              details: error.message
            }
          },
          { status: 500 }
        )
      }

      // Prisma 客户端错误
      if (error.name === 'PrismaClientKnownRequestError') {
        return NextResponse.json(
          {
            success: false,
            error: {
              code: 'DATABASE_ERROR',
              message: '数据库操作失败',
              details: error.message
            }
          },
          { status: 500 }
        )
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: '获取股票数据失败，请稍后重试'
        }
      },
      { status: 500 }
    )
  }
}

// POST: 更新股票关注或添加收藏（可选功能）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  try {
    // Secure JWT-based authentication - replace dangerous x-user-email header
    const currentUser = await getCurrentUserFromSession(request)
    if (!currentUser || !currentUser.id || !currentUser.email) {
      return createAuthErrorResponse('用户未认证')
    }

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id }
    })

    const body = await request.json()
    const { action } = z.object({
      action: z.enum(['watch', 'unwatch'])
    }).parse(body)

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: '用户不存在' } },
        { status: 404 }
      )
    }

    const stockCode = code

    // 实现关注功能 - 可以扩展用户模型以包含关注的股票
    switch (action) {
      case 'watch':
        // 添加到关注列表
        return NextResponse.json({
          success: true,
          message: `已关注股票 ${stockCode}`
        })

      case 'unwatch':
        // 从关注列表移除
        return NextResponse.json({
          success: true,
          message: `已取消关注 ${stockCode}`
        })

      default:
        return NextResponse.json({
          success: false,
          error: { code: 'INVALID_ACTION', message: '无效的操作' }
        }, { status: 400 })
    }

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '参数验证失败'
          }
        },
        { status: 400 }
      )
    }

    console.error('Stock follow action error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '操作失败' } },
      { status: 500 }
    )
  }
}