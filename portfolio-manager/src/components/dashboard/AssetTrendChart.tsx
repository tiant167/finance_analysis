'use client'

import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { AssetTrendData } from '@/types'
import { formatCurrency } from '@/lib/utils'

interface AssetTrendChartProps {
  data: AssetTrendData[]
  timeRange: string
}

const AssetTrendChart: React.FC<AssetTrendChartProps> = ({ data, timeRange }) => {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  const formatYAxis = (value: number) => {
    return `¥${(value / 10000).toFixed(0)}万`
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="rounded-lg border bg-white p-3 shadow-lg dark:bg-gray-800">
          <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(label)}</p>
          <p className="font-semibold">总市值: {formatCurrency(data.totalValue)}</p>
          <p className="font-semibold">总成本: {formatCurrency(data.totalCost)}</p>
          <p className={`${data.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            收益: {formatCurrency(data.profit)} ({data.profitRate.toFixed(2)}%)
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="rounded-xl bg-white p-6 shadow-lg"  >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">资产趋势</h3>
          <p className="text-sm text-gray-500">{timeRange} 时间段内的资产变化</p>
        </div>
      </div>

      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDate}
              className="text-sm"
            />
            <YAxis
              tickFormatter={formatYAxis}
              className="text-sm"
            />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="totalValue"
              stroke="#2563eb"
              strokeWidth={2}
              dot={{ fill: '#2563eb', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="totalCost"
              stroke="#6b7280"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ fill: '#6b7280', strokeWidth: 2, r: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default AssetTrendChart