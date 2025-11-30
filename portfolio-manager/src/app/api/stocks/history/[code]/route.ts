import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { getCurrentUserFromSession, createAuthErrorResponse } from "@/lib/auth"

const historyParamsSchema = z.object({
  code: z.string().regex(/^\d{6}$/, '股票代码必须是6位数字'),
  start: z.string().optional(),
  end: z.string().optional(),
  interval: z.enum(['daily', 'weekly', 'monthly']).optional().default('daily')
})

// 模拟股票历史数据（实际项目应该从真实API获取）
function generateMockHistoricalData(code: string, startDate: string, endDate: string) {
  const basePrice = Math.random() * 200 + 10 // 基础价格区间 10-210
  const volatility = 0.02 // 2%的波动率
  const trend = Math.random() > 0.5 ? 1.0001 : 0.9999 // 微弱趋势

  const start = new Date(startDate)
  const end = new Date(endDate)
  const data: any[] = []
  let currentPrice = basePrice

  let currentDate = new Date(start)
  let tradingDayCount = 0

  while (currentDate <= end) {
    // 跳过非交易日（简单的周末判断）
    if (currentDate.getDay() !== 0 && currentDate.getDay() !== 6) {
      tradingDayCount++

      const dailyChange = (Math.random() - 0.5) * volatility
      currentPrice = currentPrice * (1 + dailyChange) * trend

      const open = currentPrice
      const change = (Math.random() - 0.5) * volatility * currentPrice
      const close = Math.max(currentPrice + change, 0.01)

      const high = Math.max(open, close) * (1 + Math.random() * 0.01)
      const low = Math.min(open, close) * (1 - Math.random() * 0.01)

      const volume = Math.floor(Math.random() * 200000000) + 10000000

      data.push({
        date: currentDate.toISOString().split('T')[0],
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
        volume
      })
    }

    currentDate.setDate(currentDate.getDate() + 1)
  }

  return { data, totalTradingDays: tradingDayCount }
}

// GET: 获取股票历史价格
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params
    const userEmail = request.headers.get('x-user-email')
    if (!userEmail) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: '用户未认证' } },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email: userEmail }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: '用户不存在' } },
        { status: 404 }
      )
    }

    // 解析URL参数
    const url = new URL(request.url)
    const searchParams = Object.fromEntries(url.searchParams.entries())

    const result = historyParamsSchema.safeParse({
      code: code,
      ...searchParams,
      interval: searchParams.interval as 'daily' | 'weekly' | 'monthly'
    })

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '参数验证失败',
            details: result.error.issues
          }
        },
        { status: 400 }
      )
    }

    const { start, end, interval } = result.data

    // 默认时间范围（过去1年）
    const defaultEnd = new Date()
    const defaultStart = new Date(defaultEnd)
    defaultStart.setFullYear(defaultStart.getFullYear() - 1)

    const apiStart = start || defaultStart.toISOString().split('T')[0]
    const apiEnd = end || defaultEnd.toISOString().split('T')[0]

    // 检查数据库中是否有缓存数据
    const startDate = new Date(apiStart)
    const endDate = new Date(apiEnd)
    const cacheExpiry = new Date(Date.now() - 24 * 60 * 60 * 1000) // 1天前的数据需要刷新

    const cachedData = await prisma.stockPriceHistory.findMany({
      where: {
        stockCode: code,
        date: {
          gte: startDate,
          lte: endDate
        },
        createdAt: { gt: cacheExpiry },
        dataSource: 'history_cache'
      },
      orderBy: { date: 'asc' }
    })

    let historicalData: any[] = []
    let totalTradingDays = 0

    if (cachedData.length > 0) {
      // 使用缓存数据
      historicalData = cachedData.map(item => ({
        date: item.date.toISOString().split('T')[0],
        open: item.openPrice?.toNumber() || 0,
        high: item.highPrice?.toNumber() || 0,
        low: item.lowPrice?.toNumber() || 0,
        close: item.closePrice?.toNumber() || 0,
        volume: item.volume?.toString() || '0'
      }))
      totalTradingDays = historicalData.length
    } else {
      // 生成模拟数据（实际项目应该调用真实API）
      const mockData = generateMockHistoricalData(code, apiStart, apiEnd)
      historicalData = mockData.data
      totalTradingDays = mockData.totalTradingDays

      // 缓存到数据库
      try {
        for (const item of historicalData) {
          await prisma.stockPriceHistory.upsert({
            where: {
              stockCode_market_date: {
                stockCode: code,
                market: 'SSE', // 默认为上交所，后续可以扩展支持多市场
                date: new Date(item.date)
              }
            },
            create: {
              stockCode: code,
              market: 'SSE',
              date: new Date(item.date),
              openPrice: item.open,
              closePrice: item.close,
              highPrice: item.high,
              lowPrice: item.low,
              volume: BigInt(item.volume),
              currency: 'CNY', // 默认为人民币，后续可以扩展
              dataSource: 'history_cache'
            },
            update: {
              openPrice: item.open,
              closePrice: item.close,
              highPrice: item.high,
              lowPrice: item.low,
              volume: BigInt(item.volume)
            }
          })
        }
      } catch (cacheError) {
        console.warn('History cache error:', cacheError)
      }
    }

    // 根据interval处理数据 - 重采样
    let finalData = historicalData

    if (interval === 'weekly') {
      // 按周聚合数据
      finalData = aggregateWeeklyData(historicalData)
    } else if (interval === 'monthly') {
      // 按月聚合数据
      finalData = aggregateMonthlyData(historicalData)
    }

    return NextResponse.json({
      success: true,
      data: {
        historical: finalData,
        stockCode: code,
        name: getStockNameByCode(code),
        timeRange: `${apiStart} - ${apiEnd}`,
        interval,
        totalTradingDays,
        dataSource: cachedData.length > 0 ? 'cache' : 'api'
      }
    })

  } catch (error) {
    console.error('Get stock history error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: '获取股票历史数据失败，请稍后重试'
        }
      },
      { status: 500 }
    )
  }
}

// 辅助函数：按周聚合数据
function aggregateWeeklyData(dailyData: any[]): any[] {
  const weeklyData: any[] = []
  let currentWeekStart = ''
  let currentWeek: any = null

  dailyData.forEach(item => {
    const date = new Date(item.date)
    const weekStart = getWeekStart(date)

    if (weekStart !== currentWeekStart) {
      // 开始新的一周
      if (currentWeek) {
        currentWeek.close = item.close
        weeklyData.push(currentWeek)
      }

      currentWeekStart = weekStart
      currentWeek = {
        date: weekStart,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        volume: item.volume
      }
    } else {
      // 更新当前周的数据
      currentWeek.high = Math.max(currentWeek.high, item.high)
      currentWeek.low = Math.min(currentWeek.low, item.low)
      currentWeek.volume += item.volume
      currentWeek.close = item.close
    }
  })

  // 添加最后一周
  if (currentWeek) {
    weeklyData.push(currentWeek)
  }

  return weeklyData
}

// 辅助函数：按月聚合数据
function aggregateMonthlyData(dailyData: any[]): any[] {
  const monthlyData: any[] = []
  let currentMonth = ''
  let currentMonthData: any = null

  dailyData.forEach(item => {
    const date = new Date(item.date)
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`

    if (monthKey !== currentMonth) {
      // 开始新的一月
      if (currentMonthData) {
        currentMonthData.close = item.close
        monthlyData.push(currentMonthData)
      }

      currentMonth = monthKey
      currentMonthData = {
        date: `${monthKey}-01`,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
        volume: item.volume
      }
    } else {
      // 更新当前月的数据
      currentMonthData.high = Math.max(currentMonthData.high, item.high)
      currentMonthData.low = Math.min(currentMonthData.low, item.low)
      currentMonthData.volume += item.volume
      currentMonthData.close = item.close
    }
  })

  // 添加最后一个月
  if (currentMonthData) {
    monthlyData.push(currentMonthData)
  }

  return monthlyData
}

// 获取一周开始日期
function getWeekStart(date: Date): string {
  const day = date.getDay()
  const diff = date.getDate() - day + (day === 0 ? -6 : 1) // 调整到周一
  const weekStart = new Date(date.setDate(diff))
  return weekStart.toISOString().split('T')[0]
}

// 获取股票名称（模拟数据）
function getStockNameByCode(code: string): string {
  const stockNames: Record<string, string> = {
    '000001': '平安银行',
    '600036': '招商银行',
    '000858': '五粮液',
    '600519': '贵州茅台',
    '600276': '恒瑞医药',
    '601318': '中国平安'
  }
  return stockNames[code] || '未知股票'
}

// POST: 手动添加价格数据（管理功能）
export async function POST(request: NextRequest) {
  try {
    const userEmail = request.headers.get('x-user-email')
    if (!userEmail) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: '用户未认证' } },
        { status: 401 }
      )
    }

    const body = await request.json()
    const priceData = z.object({
      date: z.string().date(),
      open: z.number().positive(),
      high: z.number().positive(),
      low: z.number().positive(),
      close: z.number().positive(),
      volume: z.number().optional()
    }).parse(body)

    const user = await prisma.user.findUnique({
      where: { email: userEmail }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: '用户不存在' } },
        { status: 404 }
      )
    }

    // 检查日期是否有效
    const priceDate = new Date(priceData.date)
    const today = new Date()
    if (priceDate > today) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'INVALID_DATE',
          message: '不能添加未来的价格数据'
        }
      }, { status: 400 })
    }

    // 检查是否已有该日期的数据
    const existingPrice = await prisma.stockPriceHistory.findUnique({
      where: {
        stockCode_market_date: {
          stockCode: 'mock_code', // 应该与路由参数对应
          market: 'SSE', // 默认上t海交易所
          date: priceDate
        }
      }
    })

    if (existingPrice) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'DUPLICATE_DATA',
          message: '该日期的价格数据已存在'
        }
      }, { status: 409 })
    }

    // 创建价格数据
    const newPrice = await prisma.stockPriceHistory.create({
      data: {
        stockCode: 'mock_code',
        date: priceDate,
        openPrice: priceData.open,
        closePrice: priceData.close,
        highPrice: priceData.high,
        lowPrice: priceData.low,
        volume: BigInt(priceData.volume || 0),
        currency: 'CNY',
        dataSource: 'manual_input'
      }
    })

    return NextResponse.json({
      success: true,
      message: '价格数据添加成功',
      data: newPrice
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '数据格式错误'
          }
        },
        { status: 400 }
      )
    }

    console.error('Add price data error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '保存数据失败' } },
      { status: 500 }
    )
  }
}

// PUT: 更新价格数据（管理功能）
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  try {
    const userEmail = request.headers.get('x-user-email')
    if (!userEmail) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: '用户未认证' } },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { date, ...priceUpdate } = z.object({
      date: z.string().date(),
      open: z.number().optional(),
      high: z.number().optional(),
      low: z.number().optional(),
      close: z.number().optional(),
      volume: z.number().optional()
    }).parse(body)

    // 更新逻辑
    if (Object.keys(priceUpdate).length === 0) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'NO_UPDATE_DATA',
          message: '没有提供更新数据'
        }
      }, { status: 400 })
    }

    const priceDate = new Date(date)

    const updatedPrice = await prisma.stockPriceHistory.update({
      where: {
        stockCode_market_date: {
          stockCode: code,
          market: 'SSE', // 默认上海交易所
          date: priceDate
        }
      },
      data: {
        ...(priceUpdate.open && { openPrice: priceUpdate.open }),
        ...(priceUpdate.high && { highPrice: priceUpdate.high }),
        ...(priceUpdate.low && { lowPrice: priceUpdate.low }),
        ...(priceUpdate.close && { closePrice: priceUpdate.close }),
        ...(priceUpdate.volume !== undefined && { volume: BigInt(priceUpdate.volume) })
      }
    })

    return NextResponse.json({
      success: true,
      message: '价格数据更新成功',
      data: updatedPrice
    })

  } catch (error) {
    console.error('Update price data error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '更新数据失败' } },
      { status: 500 }
    )
  }
}

// DELETE: 删除价格数据（管理功能）
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  try {
    const userEmail = request.headers.get('x-user-email')
    if (!userEmail) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: '用户未认证' } },
        { status: 401 }
      )
    }

    const url = new URL(request.url)
    const deleteDate = url.searchParams.get('date')

    if (!deleteDate) {
      return NextResponse.json({
        success: false,
        error: {
          code: 'MISSING_DATE',
          message: '必须提供要删除的日期参数'
        }
      }, { status: 400 })
    }

    const priceDate = new Date(deleteDate)

    await prisma.stockPriceHistory.delete({
      where: {
        stockCode_market_date: {
          stockCode: code,
          market: 'SSE', // 默认上海交易所
          date: priceDate
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: '价格数据删除成功'
    })

  } catch (error) {
    console.error('Delete price data error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '删除数据失败' } },
      { status: 500 }
    )
  }
}