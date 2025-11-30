'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/layout/Header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { StockSearch } from '@/components/portfolio/StockSearch'
import { StockInfo, StockHolding, ApiResponse } from '@/types'
import { Plus, Minus, Save, X, Calculator } from 'lucide-react'
import { ExchangeMarket, StockCurrency } from '@/types'

interface HoldingFormData {
  id: string
  stockCode: string
  stockName: string
  quantity: string
  category: string
  costBasis: string
  currentPrice?: number
  marketValue?: number
  // 新增多市场支持
  market?: string
  country?: string
  currency?: string
}

export default function CreatePortfolio() {
  const router = useRouter()
  const [versionName, setVersionName] = useState('')
  const [notes, setNotes] = useState('')
  const [userEmail, setUserEmail] = useState('') // 🔍 添加状态来追踪用户邮箱
  const [selectedHoldingIndex, setSelectedHoldingIndex] = useState<number | null>(null)
  const [user, setUser] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [holdings, setHoldings] = useState<HoldingFormData[]>([
    {
      id: `temp-1`,
      stockCode: '',
      stockName: '',
      quantity: '',
      category: '',
      costBasis: '',
      market: 'SSE', // 默认上海证券交易所
      country: 'CN', // 默认中国
      currency: 'CNY' // 默认人民币
    }
  ])

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user')
      const storedEmail = localStorage.getItem('email')

      if (!storedUser) {
        router.push('/login')
        return
      }

      setUser(JSON.parse(storedUser))

      // 🔍 确保邮箱正确存储和使用
      if (storedEmail) {
        setUserEmail(storedEmail)
      } else {
        // 如果没有单独的email存储，从user对象提取
        const userData = JSON.parse(storedUser)
        if (userData?.email) {
          setUserEmail(userData.email)
          // 同时保存email到单独的localStorage键
          localStorage.setItem('email', userData.email)
          console.log('🐛 Auto-fix: Setting email from user object:', userData.email)
        } else {
          console.error('❌ No email found in user data!')
          setUserEmail('') // fallback
        }
      }

      console.log('🐛 Authentication check:', {
        hasUser: !!storedUser,
        email: storedEmail || 'not found separately',
        userEmailFromUser: JSON.parse(storedUser)?.email || 'not in user object'
      })
    }
  }, [router])

  const addHolding = () => {
    setHoldings([...holdings, {
      id: `temp-${Date.now()}`,
      stockCode: '',
      stockName: '',
      quantity: '',
      category: '',
      costBasis: '',
      market: 'SSE', // 默认上海证券交易所
      country: 'CN', // 默认中国
      currency: 'CNY' // 默认人民币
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

  const handleMarketChange = (index: number, market: string) => {
    const marketData: Record<string, { country: string; currency: string }> = {
      SSE: { country: 'CN', currency: 'CNY' },
      SZSE: { country: 'CN', currency: 'CNY' },
      BSE: { country: 'CN', currency: 'CNY' },
      NASDAQ: { country: 'US', currency: 'USD' },
      NYSE: { country: 'US', currency: 'USD' },
      NYSEAM: { country: 'US', currency: 'USD' },
      HKEX: { country: 'HK', currency: 'HKD' }
    }

    const data = marketData[market] || { country: 'CN', currency: 'CNY' }

    const updatedHoldings = [...holdings]
    updatedHoldings[index] = {
      ...updatedHoldings[index],
      market,
      country: data.country,
      currency: data.currency
    }
    setHoldings(updatedHoldings)
  }

  const getCurrencySymbol = (currency: string): string => {
    const symbols: Record<string, string> = {
      CNY: '¥',
      USD: '$',
      HKD: 'HK$',
      EUR: '€',
      JPY: '¥'
    }
    return symbols[currency] || '¥'
  }

  const handleSelectStock = (stock: StockInfo) => {
    if (selectedHoldingIndex !== null) {
      const updatedHoldings = [...holdings]
      updatedHoldings[selectedHoldingIndex] = {
        ...updatedHoldings[selectedHoldingIndex],
        stockCode: stock.code,
        stockName: stock.name,
        category: stock.sector || '其他',
        currentPrice: stock.currentPrice,
        market: stock.market,
        country: stock.country,
        currency: stock.currency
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

      const validHoldings = holdings.filter(holding => holding.stockCode && holding.quantity)

      // 🔍 调试信息：检查认证设置情况
      const user = localStorage.getItem('user')
      const authData = localStorage.getItem('auth')
      const accessToken = authData ? JSON.parse(authData).accessToken : null
      console.log('🐛 Debug: Creating portfolio...')
      console.log('🔑 Authentication status:', !!accessToken)
      console.log('📧 User email from auth:', accessToken ? JSON.parse(atob(accessToken)).email : 'none')

      const response = await fetch('/api/portfolio/versions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          versionName: versionName.trim(),
          notes: notes.trim(),
          holdings: validHoldings.map(holding => ({
            stockCode: holding.stockCode,
            stockName: holding.stockName,
            quantity: parseFloat(holding.quantity),
            category: holding.category,
            costBasis: holding.costBasis ? parseFloat(holding.costBasis) : null,
            market: holding.market || 'SSE',
            country: holding.country || 'CN',
            currency: holding.currency || 'CNY'
          }))
        })
      })

      const result: ApiResponse<any> = await response.json()

      if (result.success) {
        alert('投资组合版本创建成功！')
        router.push('/portfolio')
      } else {
        throw new Error(result.error?.message || '创建失败')
      }
    } catch (error: any) {
      console.error('创建失败:', error)
      alert(error.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    if (confirm('确定要放弃当前的编辑吗？未保存的数据将会丢失。')) {
      router.push('/portfolio')
    }
  }

  if (!user) {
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
          {/* 版本信息 */}
          <Card className="mb-6 bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle>创建投资组合版本</CardTitle>
              <CardDescription>设置版本信息，用于跟踪和管理不同的投资组合配置</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="version-name">版本名称 *</Label>
                <Input
                  id="version-name"
                  placeholder="例如：2024年一季度投资组合"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="notes">备注（可选）</Label>
                <Textarea
                  id="notes"
                  placeholder="记录投资理念、市场观点或其他重要信息..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
            </CardContent>
          </Card>

          {/* 持仓统计 */}
          {holdings.length > 0 && (
            <Card className="mb-6 bg-white/80 backdrop-blur">
              <CardHeader>
                <CardTitle className="text-lg">持仓概览</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-white rounded-lg border">
                  <div className="text-2xl font-bold text-blue-600">{holdings.length}</div>
                  <div className="text-sm text-gray-600">持仓数量</div>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border">
                  <div className="text-2xl font-bold text-green-600">{getCurrencySymbol(holdings[0]?.currency || 'CNY')}{calculateMarketValue().toLocaleString()}</div>
                  <div className="text-sm text-gray-600">当前价值 {holdings[0]?.currency || 'CNY'}</div>
                </div>
                <div className="text-center p-4 bg-white rounded-lg border">
                  <div className="text-2xl font-bold text-gray-600">¥{calculateTotalCost().toLocaleString()}</div>
                  <div className="text-sm text-gray-600">总成本</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 持仓明细 */}
          <Card className="bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-lg">持仓明细 *</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {holdings.map((holding, index) => (
                  <Card key={holding.id} className="border-2">
                    <CardHeader className="pb-3">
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
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="md:col-span-2">
                          <Label>股票 *</Label>
                          <div className="flex space-x-2 mt-1">
                            <Input
                              placeholder="股票代码 (如：000001)"
                              value={holding.stockCode}
                              onChange={(e) => updateHolding(index, 'stockCode', e.target.value)}
                              required
                              className="flex-1"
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
                          <Label>市场交易所 *</Label>
                          <select
                            value={holding.market || 'SSE'}
                            onChange={(e) => handleMarketChange(index, e.target.value)}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            style={{ backgroundColor: 'white' }}
                          >
                            <option value="SSE">SSE - 上海证券交易所 (CN) 🇨🇳</option>
                            <option value="SZSE">SZSE - 深圳证券交易所 (CN) 🇨🇳</option>
                            <option value="BSE">BSE - 北京证券交易所 (CN) 🇨🇳</option>
                            <option value="NASDAQ">NASDAQ - 纳斯达克 (US) 🇺🇸</option>
                            <option value="NYSE">NYSE - 纽约证券交易所 (US) 🇺🇸</option>
                            <option value="NYSEAM">NYSEAM - 美国证券交易所 (US) 🇺🇸</option>
                            <option value="HKEX">HKEX - 香港交易所 (HK) 🇭🇰</option>
                          </select>
                          {holding.market && holding.country && (
                            <div className="text-sm text-gray-500 mt-1">
                              {holding.market} ({holding.country}) • {holding.currency}
                            </div>
                          )}
                        </div>

                        <div>
                          <Label>股票名称</Label>
                          <Input
                            placeholder="股票名称"
                            value={holding.stockName}
                            onChange={(e) => updateHolding(index, 'stockName', e.target.value)}
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label>数量 *</Label>
                          <Input
                            type="number"
                            placeholder="数量"
                            value={holding.quantity}
                            onChange={(e) => updateHolding(index, 'quantity', e.target.value)}
                            min="0.01"
                            step="0.01"
                            required
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label>成本价 (可选)</Label>
                          <Input
                            type="number"
                            placeholder="买入价格"
                            value={holding.costBasis}
                            onChange={(e) => updateHolding(index, 'costBasis', e.target.value)}
                            min="0.01"
                            step="0.01"
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label>分类</Label>
                          <Input
                            placeholder="如：银行、白酒、科技"
                            value={holding.category}
                            onChange={(e) => updateHolding(index, 'category', e.target.value)}
                            className="mt-1"
                          />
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

          {/* 操作按钮 */}
          <div className="flex space-x-4 mt-6">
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
              disabled={isSaving}
              className="flex-1"
            >
              {isSaving ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  创建中...
                </div>
              ) : (
                <div className="flex items-center">
                  <Save className="h-4 w-4 mr-2" />
                  创建版本
                </div>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}


