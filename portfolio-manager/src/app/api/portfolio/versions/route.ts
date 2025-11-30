import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { Prisma, ExchangeMarket, StockCurrency } from "@prisma/client"
import { getCurrentUserFromSession, createAuthErrorResponse } from "@/lib/auth"

const versionSchema = z.object({
  versionName: z.string().min(1, '版本名称不能为空'),
  notes: z.string().optional(),
  holdings: z.array(z.object({
    stockCode: z.string().min(1, '股票代码不能为空'),
    stockName: z.string().min(1, '股票名称不能为空').optional(),
    quantity: z.number().positive('数量必须为正数'),
    category: z.string().optional().default('其他'),
    costBasis: z.number().optional().nullable(),
    // 新增多市场支持字段
    market: z.string().optional().default('SSE'), // 默认上海证券交易所
    country: z.string().optional().default('CN'), // 默认中国
    currency: z.enum(['CNY', 'USD', 'HKD', 'EUR', 'JPY']).optional().default('CNY') // 默认人民币
  })).min(1, '至少需要一只持仓')
})

// GET: Fetch all portfolio versions for user
export async function GET(request: NextRequest) {
  try {
    // Secure JWT-based authentication - replace dangerous x-user-email header
    const currentUser = await getCurrentUserFromSession(request)
    if (!currentUser || !currentUser.id) {
      return createAuthErrorResponse('用户未认证')
    }

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: '用户不存在' } },
        { status: 404 }
      )
    }

    // Get all portfolio versions for user
    const versions = await prisma.portfolioVersion.findMany({
      where: { userId: user.id },
      include: {
        stockHoldings: true,
        _count: {
          select: { stockHoldings: true }
        }
      },
      orderBy: { versionNumber: 'desc' }
    })

    return NextResponse.json({
      success: true,
      data: {
        versions: versions.map(version => ({
          id: version.id,
          versionNumber: version.versionNumber,
          versionName: version.versionName,
          notes: version.notes,
          isSnapshot: version.isSnapshot,
          createdAt: version.createdAt,
          updatedAt: version.updatedAt,
          holdingsCount: version._count.stockHoldings,
          holdings: version.stockHoldings
        }))
      }
    })

  } catch (error) {
    console.error('Get portfolio versions error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '服务器错误' } },
      { status: 500 }
    )
  }
}

// POST: Create new portfolio version
export async function POST(request: NextRequest) {
  try {
    // Secure JWT-based authentication - replace dangerous x-user-email header
    const currentUser = await getCurrentUserFromSession(request)
    if (!currentUser || !currentUser.id || !currentUser.email) {
      return createAuthErrorResponse('用户未认证')
    }

    const body = await request.json()
    const parsedData = versionSchema.parse(body)

    const user = await prisma.user.findUnique({
      where: { id: currentUser.id }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: { code: 'USER_NOT_FOUND', message: '用户不存在' } },
        { status: 404 }
      )
    }

    // Get next version number for this user
    const lastVersion = await prisma.portfolioVersion.findFirst({
      where: { userId: user.id },
      orderBy: { versionNumber: 'desc' }
    })
    const nextVersionNumber = (lastVersion?.versionNumber || 0) + 1

    // Create portfolio version with holdings in a transaction
    const version = await prisma.$transaction(async (prisma) => {
      // Create the version
      const newVersion = await prisma.portfolioVersion.create({
        data: {
          userId: user.id,
          versionNumber: nextVersionNumber,
          versionName: parsedData.versionName,
          notes: parsedData.notes,
          isSnapshot: false
        }
      })

      // Create holdings with multi-market support
      await prisma.stockHolding.createMany({
        data: parsedData.holdings.map(holding => ({
          portfolioVersionId: newVersion.id,
          stockCode: holding.stockCode,
          stockName: holding.stockName || holding.stockCode,
          quantity: new Prisma.Decimal(holding.quantity),
          category: holding.category || '其他',
          costBasis: holding.costBasis ? new Prisma.Decimal(holding.costBasis) : null,
          market: holding.market as ExchangeMarket,
          country: holding.country || 'CN',
          currency: holding.currency as StockCurrency
        }))
      })

      return newVersion
    })

    // Return created version with holdings
    const versionWithHoldings = await prisma.portfolioVersion.findUnique({
      where: { id: version.id },
      include: {
        stockHoldings: true,
        _count: {
          select: { stockHoldings: true }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        version: {
          id: versionWithHoldings!.id,
          versionNumber: versionWithHoldings!.versionNumber,
          versionName: versionWithHoldings!.versionName,
          notes: versionWithHoldings!.notes,
          isSnapshot: versionWithHoldings!.isSnapshot,
          createdAt: versionWithHoldings!.createdAt,
          updatedAt: versionWithHoldings!.updatedAt,
          holdingsCount: versionWithHoldings!._count.stockHoldings,
          holdings: versionWithHoldings!.stockHoldings
        }
      },
      message: '投资组合版本创建成功'
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: '输入验证失败',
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

    console.error('Create portfolio version error:', error)
    return NextResponse.json(
      { success: false, error: { code: 'SERVER_ERROR', message: '服务器错误' } },
      { status: 500 }
    )
  }
}