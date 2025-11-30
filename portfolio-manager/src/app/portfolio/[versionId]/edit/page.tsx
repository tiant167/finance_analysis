'use client'

import React, { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Header from '@/components/layout/Header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { StockSearch } from '@/components/portfolio/StockSearch'
import { StockInfo, StockHolding, ApiResponse, PortfolioVersion } from '@/types'
import { Plus, Minus, Save, X } from 'lucide-react'

interface HoldingFormData {
  id: string
  stockCode: string
  stockName: string
  quantity: string
  category: string
  costBasis: string
  currentPrice?: number
  marketValue?: number
}

export default function EditPortfolio() {
  const router = useRouter()
  const params = useParams()
  const versionId = params.versionId as string

  const [versionName, setVersionName] = useState('')
  const [notes, setNotes] = useState('')
  const [holdings, setHoldings] = useState<HoldingFormData[]>([])
  const [originalHoldings, setOriginalHoldings] = useState<HoldingFormData[]>([])
  const [selectedHoldingIndex, setSelectedHoldingIndex] = useState<number | null>(null)
  const [user, setUser] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user')
      if (!storedUser) {
        router.push('/login')
        return
      }
      setUser(JSON.parse(storedUser))
      fetchPortfolioVersion()
    }
  }, [router, versionId])

  useEffect(() => {
    // 检查是否有修改
    const currentData = JSON.stringify({ versionName, notes, holdings })
    const originalData = JSON.stringify({
      versionName: originalHoldings.length > 0 ? '' : versionName, // 避免循环引用
      notes: originalHoldings.length > 0 ? notes : '',
      holdings: originalHoldings
    })

    if (originalHoldings.length > 0) {
      const editedData = JSON.stringify({ versionName, notes, holdings })
      const originalString = JSON.stringify({
        versionName: '', // 这会被替换
        notes: '',
        holdings: originalHoldings
      })
      setHasChanges(editedData !== originalString.replace('"versionName":""', `"versionName":"${versionName}"`).replace('"notes":""', `"notes":"${notes}"`))
    }
  }, [versionName, notes, holdings, originalHoldings])

  const fetchPortfolioVersion = async () => {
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
        throw new Error('获取投资组合版本失败')
      }

      const result: ApiResponse<any> = await response.json()

      if (result.success && result.data?.version) {
        const version = result.data.version
        setVersionName(version.versionName)
        setNotes(version.notes || '')

        const formattedHoldings = version.holdings.map((holding: any) => ({
          id: holding.id,
          stockCode: holding.stockCode,
          stockName: holding.stockName,
          quantity: String(holding.quantity),
          category: holding.category,
          costBasis: holding.costBasis ? String(holding.costBasis) : '',
          currentPrice: holding.currentPrice
        }))

        setHoldings(formattedHoldings)
        setOriginalHoldings(JSON.parse(JSON.stringify(formattedHoldings)))
      }
    } catch (error) {
      console.error('获取投资组合版本失败:', error)
      alert('获取投资组合版本失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const addHolding = () => {
    setHoldings([...holdings, {
      id: `temp-${Date.now()}`,
      stockCode: '',
      stockName: '',
      quantity: '',
      category: '',
      costBasis: ''
    }])
  }

  const removeHolding = (index: number) => {
    if (holdings.length > 1) {
      setHoldings(holdings.filter((_, i) => i !== index))
    }
  }

  const updateHolding = (index: number, field: keyof HoldingFormData, value: string | number) => {
    const updatedHoldings = [...holdings]
    updatedHoldings[index] = {
      ...updatedHoldings[index],
      [field]: value
    }
    setHoldings(updatedHoldings)
  }

  const handleSelectStock = (stock: StockInfo) => {
    if (selectedHoldingIndex !== null) {
      const updatedHoldings = [...holdings]
      updatedHoldings[selectedHoldingIndex] = {
        ...updatedHoldings[selectedHoldingIndex],
        stockCode: stock.code,
        stockName: stock.name,
        category: stock.sector || '其他',
        currentPrice: stock.currentPrice
      }
      setHoldings(updatedHoldings)
      setSelectedHoldingIndex(null)
    }
  }

  const calculateMarketValue = () => {
    return holdings.reduce((total, holding) => {
      const quantity = parseFloat(holding.quantity) || 0
      const price = holding.currentPrice || 0
      return total + (quantity * price)
    }, 0)
  }

  const calculateTotalCost = () => {
    return holdings.reduce((total, holding) => {
      const quantity = parseFloat(holding.quantity) || 0
      const costBasis = parseFloat(holding.costBasis) || 0
      return total + (quantity * costBasis)
    }, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!versionName.trim()) {
      alert('请输入版本名称')
      return
    }

    if (holdings.some(holding => !holding.stockCode || !holding.quantity)) {
      alert('请填写所有持仓的必要信息（股票代码和数量）')
      return
    }

    if (holdings.some(holding => parseFloat(holding.quantity) <= 0)) {
      alert('持仓数量必须大于0')
      return
    }

    try {
      setIsSaving(true)

      // Secure JWT authentication - replace dangerous x-user-email header
      const authData = localStorage.getItem('auth')
      const accessToken = authData ? JSON.parse(authData).accessToken : null

      if (!accessToken) {
        alert('认证失败，请重新登录')
        router.push('/login')
        return
      }

      const validHoldings = holdings.filter(holding => holding.stockCode && holding.quantity)

      // 准备数据 - 支持多市场股票
      const formData = {
        versionName: versionName.trim(),
        notes: notes.trim() || null,
        holdings: validHoldings.map(holding => ({
          stockCode: holding.stockCode,
          stockName: holding.stockName,
          quantity: parseFloat(holding.quantity),
          category: holding.category,
          costBasis: holding.costBasis ? parseFloat(holding.costBasis) : null,
          market: 'SSE', // 默认上海证券交易所
          country: 'CN', // 默认中国
          currency: 'CNY' // 默认人民币
        }))
      }

      const response = await fetch(`/api/portfolio/versions/${versionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(formData)
      })

      const result: ApiResponse<any> = await response.json()

      if (result.success) {
        alert('投资组合版本更新成功！')
        router.push(`/portfolio/${versionId}`)
      } else {
        throw new Error(result.error?.message || '更新失败')
      }
    } catch (error: any) {
      console.error('更新失败:', error)
      alert(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (!hasChanges) {
      router.push(`/portfolio/${versionId}`)
      return
    }

    if (confirm('确定要放弃当前的修改吗？未保存的数据将会丢失。')) {
      router.push(`/portfolio/${versionId}`)
    }
  }

  const handleBack = () => {
    if (!hasChanges) {
      router.push(`/portfolio/${versionId}`)
      return
    }

    if (confirm('确定要放弃当前的修改吗？未保存的数据将会丢失。')) {
      router.push(`/portfolio/${versionId}`)
    }
  }

  if (!user || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <StockSearch
        isOpen={selectedHoldingIndex !== null}
        onClose={() => setSelectedHoldingIndex(null)}
        onSelectStock={handleSelectStock}
      />

      <div className="max-w-6xl mx-auto p-6">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="mb-8 flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                className="flex items-center space-x-2"
              >
                <span>←</span>
                <span>返回</span>
              </Button>
              <h1 className="text-3xl font-bold text-gray-900">编辑投资组合版本</h1>
            </div>

            {hasChanges && (
              <Badge variant="secondary" className="animate-pulse">
                有未保存的修改
              </Badge>
            )}
          </div>

          {/* Version Information */}
          <Card className="mb-6 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle>版本信息</CardTitle>
              <CardDescription>更新基本信息</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Input
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  placeholder="例如：调整后持仓"
                  required
                />
              </div>

              <div>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="记录修改原因或其他重要信息..."
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Holdings */}
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle>持仓明细</CardTitle>
              <CardDescription>修改股票投资配置</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {holdings.map((holding, index) => (
                  <Card key={holding.id} className="border-2 bg-white">
                    <CardHeader className="border-b pb-4">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base">持仓 #{index + 1}</CardTitle>
                        {holdings.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeHolding(index)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Minus className="h-4 w-4 mr-1" />
                            删除
                          </Button>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">股票 *</label>
                        <div className="flex space-x-3">
                          <Input
                            type="text"
                            placeholder="股票代码 (如：000001)"
                            value={holding.stockCode}
                            onChange={(e) => updateHolding(index, 'stockCode', e.target.value)}
                            required
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => setSelectedHoldingIndex(index)}
                            className="flex-shrink-0"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">股票名称</label>
                        <Input
                          type="text"
                          placeholder="股票名称"
                          value={holding.stockName}
                          onChange={(e) => updateHolding(index, 'stockName', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">数量 *</label>
                        <Input
                          type="number"
                          placeholder="数量"
                          value={holding.quantity}
                          onChange={(e) => updateHolding(index, 'quantity', e.target.value)}
                          min="0.01"
                          step="0.01"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">成本价 (可选)</label>
                        <Input
                          type="number"
                          placeholder="买入价格"
                          value={holding.costBasis}
                          onChange={(e) => updateHolding(index, 'costBasis', e.target.value)}
                          min="0.01"
                          step="0.01"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">分类</label>
                        <Input
                          placeholder="如：银行、白酒、科技"
                          value={holding.category}
                          onChange={(e) => updateHolding(index, 'category', e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">当前价格</label>
                        <div className="p-3 bg-gray-50 rounded-lg border">
                          <span className="text-gray-800">
                            {holding.currentPrice ? formatCurrency(holding.currentPrice) : '暂无实时价格'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">当前价值</label>
                        <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <span className="text-lg font-semibold text-blue-800">
                            {formatCurrency(calculateHoldingValue(holding))}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                <Button
                  type="button"
                  variant="outline"
                  onClick={addHolding}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  添加持仓
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-between space-x-4 mt-8">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSaving}
            >
              <X className="h-4 w-4 mr-2" />
              取消
            </Button>

            <Button
              type="submit"
              disabled={isSaving || !hasChanges}
              className="flex-1"
            >
              {isSaving ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  保存中...
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <Save className="h-4 w-4 mr-2" />
                  保存修改
                </div>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

function calculateHoldingValue(holding: HoldingFormData): number {
  const quantity = parseFloat(holding.quantity) || 0
  const price = holding.currentPrice || 0
  return quantity * price
}

function formatCurrency(num: number): string {
  return num.toLocaleString('zh-CN', {
    style: 'currency',
    currency: 'CNY'
  })
}