'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Eye, Edit, Trash2, TrendingUp, TrendingDown, DollarSign, PieChart } from 'lucide-react'
import { PortfolioVersion, ApiResponse } from '@/types'

interface PortfolioListItem extends PortfolioVersion {
  totalValue?: number
  totalCost?: number
  totalProfit?: number
  profitRate?: number
}

export default function PortfolioList() {
  const router = useRouter()
  const [portfolioVersions, setPortfolioVersions] = useState<PortfolioListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user')
      const accessToken = localStorage.getItem('accessToken')

      if (!storedUser) {
        router.push('/login')
        return
      }

      setUser(JSON.parse(storedUser))
      fetchPortfolioVersions()
    }
  }, [router])

  const fetchPortfolioVersions = async () => {
    try {
      setLoading(true)
      // Secure JWT authentication - replace dangerous x-user-email header
      const authData = localStorage.getItem('auth')
      const accessToken = authData ? JSON.parse(authData).accessToken : null

      if (!accessToken) {
        router.push('/login')
        return
      }

      const response = await fetch('/api/portfolio/versions', {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        throw new Error('获取投资组合版本失败')
      }

      const result: ApiResponse<{ versions: PortfolioVersion[] }> = await response.json()

      if (result.success && result.data) {
        // 计算每个版本的投资数据
        const versionsWithCalculation = await Promise.all(
          result.data.versions.map(async (version) => {
            const analysisData = await fetchVersionAnalysis(version.id)
            return {
              ...version,
              ...analysisData
            }
          })
        )

        setPortfolioVersions(versionsWithCalculation)
      }
    } catch (error) {
      console.error('获取投资组合版本失败:', error)
      alert('获取投资组合版本失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const fetchVersionAnalysis = async (versionId: string) => {
    try {
      // Secure JWT authentication - replace dangerous x-user-email header
      const authData = localStorage.getItem('auth')
      const accessToken = authData ? JSON.parse(authData).accessToken : null

      if (!accessToken) return {}

      const response = await fetch(`/api/portfolio/versions/${versionId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) return {}

      const result = await response.json()
      console.log('Analysis data:', result)

      if (result.success && result.data?.summary) {
        return {
          totalValue: result.data.summary.totalValue || 0,
          totalCost: result.data.summary.totalCost || 0,
          totalProfit: result.data.summary.totalProfit || 0,
          profitRate: result.data.summary.profitRate || 0
        }
      }
    } catch (error) {
      console.error('获取版本分析失败:', error)
    }
    return {}
  }

  const handleCreateVersion = () => {
    router.push('/portfolio/create')
  }

  const handleViewVersion = (versionId: string) => {
    router.push(`/portfolio/${versionId}`)
  }

  const handleEditVersion = (versionId: string) => {
    router.push(`/portfolio/${versionId}/edit`)
  }

  const handleDeleteVersion = async (versionId: string) => {
    if (!confirm('确定要删除这个投资组合版本吗？此操作不可恢复。')) {
      return
    }

    try {
      const response = await fetch(`/api/portfolio/versions/${versionId}`, {
        method: 'DELETE',
        headers: {
          'x-user-email': localStorage.getItem('email') || ''
        }
      })

      if (!response.ok) {
        throw new Error('删除失败')
      }

      const result = await response.json()
      if (result.success) {
        alert('删除成功')
        await fetchPortfolioVersions()
      } else {
        throw new Error(result.error?.message || '删除失败')
      }
    } catch (error: any) {
      console.error('删除版本失败:', error)
      alert(error.message)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="max-w-7xl mx-auto p-6">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">投资组合管理</h1>
            <p className="text-gray-600">
              管理您的投资策略，跟踪不同版本的投资组合
            </p>
          </div>

          <Button onClick={handleCreateVersion} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            创建新版本
          </Button>
        </div>

        {/* Portfolio Versions Grid */}
        {portfolioVersions.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur">
            <CardContent className="p-12 text-center">
              <div className="mx-auto mb-4 h-16 w-16 text-gray-400">
                <PieChart className="h-16 w-16" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">您还没有任何投资组合版本</h3>
              <p className="text-gray-600 mb-6">
                创建您的第一个投资组合版本来开始追踪您的投资表现
              </p>
              <Button onClick={handleCreateVersion} className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-2" />
                创建第一个版本
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {portfolioVersions.map((version) => (
              <Card key={version.id} className="bg-white/80 backdrop-blur hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg font-semibold text-gray-900">
                        {version.versionName}
                      </CardTitle>
                      <CardDescription className="text-sm text-gray-600">
                        版本 #{version.versionNumber} • {new Date(version.createdAt).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <Badge variant={version.isSnapshot ? "secondary" : "default"}>
                      {version.isSnapshot ? "快照" : "活跃"}
                    </Badge>
                  </div>
                  {version.notes && (
                    <p className="text-sm text-gray-600 mt-2">{version.notes}</p>
                  )}
                </CardHeader>

                <CardContent>
                  {/* 版本统计数据 */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="space-y-1">
                      <div className="text-sm text-gray-500">总市值</div>
                      <div className="text-lg font-semibold text-gray-900">
                        ¥{version.totalValue?.toLocaleString?.() || '0'}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm text-gray-500">持仓数</div>
                      <div className="text-lg font-semibold text-gray-900">{version.holdingsCount || 0}</div>
                    </div>
                  </div>

                  {/* 收益情况 */}
                  {version.totalProfit !== undefined && version.totalProfit !== 0 && (
                    <div className="bg-gray-50 p-3 rounded-lg mb-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">总收益</span>
                        <div className="flex items-center">
                          {version.totalProfit >= 0 ? (
                            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                          ) : (
                            <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                          )}
                          <span className={`text-sm font-medium ${
                            version.totalProfit >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {version.totalProfit >= 0 ? '+' : ''}
                            ¥{Math.abs(version.totalProfit).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-sm text-gray-600">收益率</span>
                        <span className={`text-sm font-medium ${
                          (version.profitRate || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {(version.profitRate || 0).toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {/* 操作按钮 */}
                  <div className="flex space-x-2">
                    <Button
                      onClick={() => handleViewVersion(version.id)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      查看
                    </Button>

                    <Button
                      onClick={() => handleEditVersion(version.id)}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      编辑
                    </Button>

                    <Button
                      onClick={() => handleDeleteVersion(version.id)}
                      variant="outline"
                      size="sm"
                      className="flex-1 text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      删除
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}