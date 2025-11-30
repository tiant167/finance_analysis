'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import AssetTrendChart from '@/components/dashboard/AssetTrendChart'
import CategoryPieChart from '@/components/dashboard/CategoryPieChart'
import PortfolioSummary from '@/components/dashboard/PortfolioSummary'
import TimeRangeSelector from '@/components/dashboard/TimeRangeSelector'
import Header from '@/components/layout/Header'
import { AssetTrendData, CategoryBreakdown } from '@/types'

// Mock data for demonstration
const mockTrendData: AssetTrendData[] = [
  { date: '2024-01-01', totalValue: 125000, totalCost: 120000, profit: 5000, profitRate: 4.17 },
  { date: '2024-02-01', totalValue: 132000, totalCost: 125000, profit: 7000, profitRate: 5.60 },
  { date: '2024-03-01', totalValue: 128000, totalCost: 130000, profit: -2000, profitRate: -1.54 },
  { date: '2024-04-01', totalValue: 145000, totalCost: 135000, profit: 10000, profitRate: 7.41 },
  { date: '2024-05-01', totalValue: 150000, totalCost: 140000, profit: 10000, profitRate: 7.14 },
  { date: '2024-06-01', totalValue: 158000, totalCost: 145000, profit: 13000, profitRate: 8.97 },
  { date: '2024-07-01', totalValue: 162000, totalCost: 148000, profit: 14000, profitRate: 9.46 },
  { date: '2024-08-01', totalValue: 165000, totalCost: 150000, profit: 15000, profitRate: 10.00 },
  { date: '2024-09-01', totalValue: 155000, totalCost: 152000, profit: 3000, profitRate: 1.97 },
  { date: '2024-10-01', totalValue: 160000, totalCost: 155000, profit: 5000, profitRate: 3.23 },
  { date: '2024-11-01', totalValue: 168000, totalCost: 158000, profit: 10000, profitRate: 6.33 },
]

const mockCategoryData: CategoryBreakdown[] = [
  {
    category: '银行',
    value: 80000,
    percentage: 47.62,
    stockCount: 3,
    holdings: [
      { stockCode: '600036', name: '招商银行', value: 50000, percentage: 29.76 },
      { stockCode: '000001', name: '平安银行', value: 20000, percentage: 11.90 },
      { stockCode: '601318', name: '兴业银行', value: 10000, percentage: 5.95 }
    ]
  },
  {
    category: '白酒',
    value: 50000,
    percentage: 29.76,
    stockCount: 2,
    holdings: [
      { stockCode: '000858', name: '五粮液', value: 35000, percentage: 20.83 },
      { stockCode: '600519', name: '贵州茅台', value: 15000, percentage: 8.93 }
    ]
  },
  {
    category: '医药',
    value: 20000,
    percentage: 11.90,
    stockCount: 1,
    holdings: [
      { stockCode: '000538', name: '云南白药', value: 20000, percentage: 11.90 }
    ]
  },
  {
    category: '其他',
    value: 18000,
    percentage: 10.71,
    stockCount: 1,
    holdings: [
      { stockCode: '000002', name: '万科A', value: 18000, percentage: 10.71 }
    ]
  }
]

export default function Dashboard() {
  const router = useRouter()
  const [selectedTimeRange, setSelectedTimeRange] = useState('1y')
  const [user, setUser] = useState<null | { name?: string; email: string }>(null)

  // Mock current portfolio data
  const currentPortfolio = {
    totalValue: 168000,
    totalCost: 158000,
    totalProfit: 10000,
    totalProfitRate: 6.33,
    holdingsCount: 7,
    categoryCount: 4
  }

  const handleCreatePortfolio = () => {
    router.push('/portfolio/create')
  }

  const handleManagePortfolio = () => {
    router.push('/portfolio')
  }

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'create':
        router.push('/portfolio/create')
        break
      case 'view':
        router.push('/portfolio')
        break
      case 'export':
        // Export functionality would go here
        alert('导出功能开发中...')
        break
    }
  }

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('user')
      if (!storedUser) {
        router.push('/login')
      } else {
        setUser(JSON.parse(storedUser))
      }
    }
  }, [router])

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">投资组合分析</h1>
            <p className="text-gray-600">
              欢迎回来，{user.name || user.email}
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <TimeRangeSelector
              selectedRange={selectedTimeRange}
              onRangeChange={setSelectedTimeRange}
            />

            <button
              onClick={handleManagePortfolio}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              管理组合
            </button>
          </div>
        </div>

        {/* Portfolio Summary */}
        <PortfolioSummary {...currentPortfolio} />

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Asset Trend Chart */}
          <div className="lg:col-span-2">
            <AssetTrendChart
              data={mockTrendData}
              timeRange={selectedTimeRange}
            />
          </div>

          {/* Category Distribution */}
          <div>
            <CategoryPieChart data={mockCategoryData} />
          </div>

          {/* Additional charts would go here */}
          <div className="bg-white rounded-xl p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">最近操作</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">添加持仓</p>
                  <p className="text-sm text-gray-500">招商银行 +500股</p>
                </div>
                <span className="text-sm text-gray-500">2天前</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">创建版本</p>
                  <p className="text-sm text-gray-500">2024年第一季度末</p>
                </div>
                <span className="text-sm text-gray-500">1周前</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">调整持仓</p>
                  <p className="text-sm text-gray-500">五粮液 -200股</p>
                </div>
                <span className="text-sm text-gray-500">2周前</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl p-6 shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">快速操作</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => handleQuickAction('create')}
              className="p-4 border-2 border-dashed border-blue-300 rounded-lg hover:border-blue-500 transition-colors group"
            >
              <div className="text-center">
                <div className="text-2xl mb-2">📊</div>
                <h4 className="font-medium text-gray-900 group-hover:text-blue-600">新建组合版本</h4>
                <p className="text-sm text-gray-500 mt-1">创建新的投资组合版本</p>
              </div>
            </button>

            <button
              onClick={() => handleQuickAction('view')}
              className="p-4 border-2 border-dashed border-green-300 rounded-lg hover:border-green-500 transition-colors group"
            >
              <div className="text-center">
                <div className="text-2xl mb-2">👁️</div>
                <h4 className="font-medium text-gray-900 group-hover:text-green-600">查看组合</h4>
                <p className="text-sm text-gray-500 mt-1">浏览所有组合版本</p>
              </div>
            </button>

            <div
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg"
              onClick={() => handleQuickAction('export')}
            >
              <div className="text-center">
                <div className="text-2xl mb-2">📈</div>
                <h4 className="font-medium text-gray-900">导出报告</h4>
                <p className="text-sm text-gray-500 mt-1">生成PDF报告 (即将推出)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}