import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { z } from "zod"

const registerSchema = z.object({
  email: z.string().email('请输入有效的邮箱地址'),
  password: z.string().min(6, '密码至少需要6位字符'),
  name: z.string().min(2, '姓名至少需要2位字符').optional()
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const parsedData = registerSchema.parse(body)

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: parsedData.email }
    })

    if (existingUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'USER_EXISTS',
            message: '该邮箱已被注册'
          }
        },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(parsedData.password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        email: parsedData.email,
        name: parsedData.name || null,
        password: hashedPassword,
        emailVerified: null,
        image: null
      }
    })

    // Return user data (without password)
    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          emailVerified: user.emailVerified,
          image: user.image
        }
      },
      message: '注册成功'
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

    console.error('Registration error:', error)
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
