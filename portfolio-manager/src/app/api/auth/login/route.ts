import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(1, '请输入密码')
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const parsedData = loginSchema.parse(body)

    // Find user from database
    const user = await prisma.user.findUnique({
      where: { email: parsedData.email }
    })

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: '邮箱或密码错误'
          }
        },
        { status: 401 }
      )
    }

    // Check password
    if (!user.password) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: '邮箱或密码错误'
          }
        },
        { status: 401 }
      )
    }

    const isPasswordValid = await bcrypt.compare(parsedData.password, user.password)
    if (!isPasswordValid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: '邮箱或密码错误'

        }
        },
        { status: 401 }
      )
    }

    // Generate token
    const token = Buffer.from(JSON.stringify({
      id: user.id,
      email: user.email,
      name: user.name,
      exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24 hours
    })).toString('base64')

    const userResponse = {
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerified,
      image: user.image
    }

    return NextResponse.json({
      success: true,
      data: {
        user: userResponse,
        accessToken: token,
        refreshToken: token, // Simplified
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      },
      message: '登录成功'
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

    console.error('Login error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'SERVER_ERROR',
          message: '服务器错误，请重试'
        }
      },
      { status: 500 }
    )
  }
}
