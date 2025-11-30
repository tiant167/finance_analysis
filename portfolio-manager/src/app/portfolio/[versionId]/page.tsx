'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useParams } from 'next/navigation'
import Header from '@/components/layout/Header'
import { ChartVisualization } from '@/components/portfolio/Chart'
import { StockInfo, ApiResponse, StockHolding, PortfolioVersion } from '@/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart,
  Edit,
  ArrowLeft,
  Plus,
  Minus,
  Calculator
} from 'lucide-react'
import { formatCurrency, formatPercentage as formatPercent } from '@/lib/utils'

function formatNumber(num: number) {
  return num.toLocaleString('zh-CN')
}

interface HoldingItem extends StockHolding {
  currentValue: number
  profit: number
  profitRate: number
}

interface VersionData extends PortfolioVersion {
  stockHoldings: HoldingItem[]
}

export default function PortfolioDetail() {
  const router = useRouter()
  const params = useParams()
  const versionId = params?.versionId as string

  const [version, setVersion] = useState<VersionData | null>(null)
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user')
      if (!storedUser) {
        router.push('/login')
        return
      }
      setUser(JSON.parse(storedUser))
      fetchPortfolioDetail()
    }
  }, [router, versionId])

  const fetchPortfolioDetail = async () => {
    try {
      setLoading(true)
      // Secure JWT authentication - replace dangerous x-user-email header
      const authData = localStorage.getItem('auth')
      const accessToken = authData ? JSON.parse(authData).accessToken : null

      if (!accessToken) {
        router.push('/login')
        return
      }

      const response = await fetch(`/api/portfolio/versions/${versionId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        if (response.status === 404) {
          alert('投资组合版本不存在')
          router.push('/portfolio')
          return
        }
        throw new Error('获取投资组合详情失败')
      }

      const result: ApiResponse<any> = await response.json()

      if (result.success && result.data?.version) {
        // 计算每个持仓的当前价值和收益
        const versionData = result.data.version
        const calculatedHoldings = versionData.holdings.map((holding: any) => {
          const quantity = Number(holding.quantity) || 0
          const currentPrice = holding.currentPrice || 0
          const costBasis = Number(holding.costBasis) || 0

          const currentValue = quantity * currentPrice
          const initialCost = quantity * costBasis
          const profit = initialCost > 0 ? currentValue - initialCost : 0
          const profitRate = initialCost > 0 ? (profit / initialCost) * 100 : 0

          return {
            ...holding,
            currentValue,
            profit,
            profitRate
          }
        })

        setVersion({
          ...versionData,
          stockHoldings: calculatedHoldings
        })
      }
    } catch (error) {
      console.error('获取投资组合详情失败:', error)
      alert('获取投资组合详情失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const categorizeHoldings = () => {
    if (!version) return {}

    const categoryMap = version.stockHoldings.reduce((acc, holding) => {
      const category = holding.category || '其他'
      if (!acc[category]) {
        acc[category] = {
          name: category,
          value: 0,
          percentage: 0,
          holdings: []
        }
      }
      acc[category].value += holding.currentValue
      acc[category].holdings.push(holding)
      return acc
    }, {} as Record<string, any>)

    // 计算百分比
    const totalValue = version.stockHoldings.reduce((sum, holding) => sum + holding.currentValue, 0)
    Object.values(categoryMap).forEach((category: any) => {
      category.percentage = totalValue > 0 ? (category.value / totalValue) * 100 : 0
    })

    return categoryMap
  }

  const calculateTotals = () => {
    if (!version) return { totalValue: 0, totalCost: 0, totalProfit: 0, profitRate: 0 }

    const totalValue = version.stockHoldings.reduce((sum, holding) => sum + holding.currentValue, 0)
    const totalCost = version.stockHoldings.reduce((sum, holding) => {
      const initialCost = (Number(holding.costBasis) || 0) * (Number(holding.quantity) || 0)
      return sum + initialCost
    }, 0)
    const totalProfit = totalValue - totalCost
    const profitRate = totalCost > 0 ? (totalProfit / totalCost) * 100 : 0

    return { totalValue, totalCost, totalProfit, profitRate }
  }

  const handleEditVersion = () => {
    router.push(`/portfolio/${versionId}/edit`)
  }

  const handleBackToList = () => {
    router.push('/portfolio')
  }

  if (!user || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (!version) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">投资组合版本不存在</h3>
          <Button onClick={handleBackToList} className="mt-4">
            返回列表
          </Button>
        </div>
      </div>
    )
  }

  const totals = calculateTotals()
  const categories = Object.values(categorizeHoldings())

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={handleBackToList}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>返回列表</span>
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">{version.versionName}</h1>
          </div>

          <Button onClick={handleEditVersion}>
            <Edit className="h-4 w-4 mr-2" />
            编辑版本
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">总市值</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(totals.totalValue)}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">总成本</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {formatCurrency(totals.totalCost)}
                  </p>
                </div>
                <Calculator className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">总收益</p>
                  <p className={`text-2xl font-bold ${
                    totals.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {totals.totalProfit >= 0 ? '+' : ''}
                    {formatCurrency(Math.abs(totals.totalProfit))}
                  </p>
                </div>
                {totals.totalProfit >= 0 ? (
                  <TrendingUp className="h-8 w-8 text-green-500" />
                ) : (
                  <TrendingDown className="h-8 w-8 text-red-500" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">收益率</p>
                  <p className={`text-2xl font-bold ${
                    totals.profitRate >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {totals.profitRate >= 0 ? '+' : ''}
                    {formatPercent(totals.profitRate)}
                  </p>
                </div>
                <PieChart className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Version Info */}
        <div className="mb-8">
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle>版本信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>版本名称</Label>
                  <p className="font-medium">{version.versionName}</p>
                </div>
                <div>
                  <Label>版本号</Label>
                  <p className="font-medium">#{version.versionNumber}</p>
                </div>
                <div>
                  <Label>创建时间</Label>
                  <p className="font-medium">{new Date(version.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <Label>更新时间</Label>
                  <p className="font-medium">{new Date(version.updatedAt).toLocaleString()}</p>
                </div>
                <div className="md:col-span-2">
                  <Label>备注</Label>
                  <p className="font-medium text-gray-600">
                    {version.notes || '暂无备注'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <CardTitle className="mb-4">持仓按分类分布</CardTitle>
            <ChartVisualization
              data={categories.map(cat => ({
                name: cat.name,
                value: cat.value,
                percentage: cat.percentage
              }))}
              type="pie"
              height={300}
            />
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg">
            <CardTitle className="mb-4">持仓按股票分布</CardTitle>
            <ChartVisualization
              data={version.stockHoldings.map((holding, index) => ({
                name: `${holding.stockName} (${holding.stockCode})`,
                value: holding.currentValue,
                percentage: totals.totalValue > 0 ? (holding.currentValue / totals.totalValue) * 100 : 0
              }))}
              type="horizontal-bar"
              height={300}
            />
          </div>
        </div>

        {/* Holdings List */}
        <div className="mb-8">
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>持仓明细 ({version.stockHoldings.length})</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-medium">股票</th>
                      <th className="text-right p-4 font-medium">数量</th>
                      <th className="text-right p-4 font-medium">当前价</th>
                      <th className="text-right p-4 font-medium">持仓价值</th>
                      <th className="text-right p-4 font-medium">成本价</th>
                      <th className="text-right p-4 font-medium">总成本</th>
                      <th className="text-right p-4 font-medium">收益</th>
                      <th className="text-right p-4 font-medium">收益率</th>
                      <th className="text-left p-4 font-medium">分类</th>
                    </tr>
                  </thead>
                  <tbody>
                    {version.stockHoldings
                      .sort((a, b) => b.currentValue - a.currentValue)
                      .map((holding, index) => (
                        <tr key={holding.id} className="border-b hover:bg-gray-50">
                          <td className="p-4">
                            <div className="font-medium">{holding.stockName}</div>
                            <div className="text-sm text-gray-600">{holding.stockCode}</div>
                          </td>
                          <td className="p-4 text-right">{holding.quantity}</td>
                          <td className="p-4 text-right">¥{holding.currentPrice?.toFixed(2) || '0.00'}</td>
                          <td className="p-4 text-right font-medium">
                            ¥{formatNumber(holding.currentValue)}
                          </td>
                          <td className="p-4 text-right">{holding.costBasis ? `¥${holding.costBasis}` : '-'}</td>
                          <td className="p-4 text-right">
                            {holding.costBasis ? `¥${(Number(holding.quantity) * Number(holding.costBasis)).toFixed(2)}` : '-'}
                          </td>
                          <td className={`p-4 text-right font-medium ${
                            holding.profit >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatCurrency(Math.abs(holding.profit))}
                          </td>
                          <td className={`p-4 text-right ${
                            holding.profitRate >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatPercent(holding.profitRate)}
                          </td>
                          <td className="p-4">
                            <Badge variant="outline">{holding.category}</Badge>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function Label({ children, className } : { children: React.ReactNode, className?: string }) {
  return (
    <label className={`block text-sm font-medium text-gray-700 mb-2 ${className || ''}`}>
      {children}
    </label>
  )
}

