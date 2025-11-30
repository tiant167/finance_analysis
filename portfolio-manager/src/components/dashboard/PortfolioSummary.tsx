import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency, formatPercentage } from '@/lib/utils'

interface PortfolioSummaryProps {
  totalValue: number
  totalCost: number
  totalProfit: number
  totalProfitRate: number
  holdingsCount: number
  categoryCount: number
}

const PortfolioSummary: React.FC<PortfolioSummaryProps> = ({
  totalValue,
  totalCost,
  totalProfit,
  totalProfitRate,
  holdingsCount,
  categoryCount
}) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 mb-6">
      <Card className="bg-gradient-to-r from-blue-50 to-blue-100 border-blue-200">
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-blue-800">{formatCurrency(totalValue)}</div>
          <div className="text-sm text-blue-600">总市值</div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-gray-50 to-gray-100 border-gray-200">
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-gray-800">{formatCurrency(totalCost)}</div>
          <div className="text-sm text-gray-600">总成本</div>
        </CardContent>
      </Card>

      <Card className={`bg-gradient-to-r ${totalProfit >= 0 ? 'from-green-50 to-green-100 border-green-200' : 'from-red-50 to-red-100 border-red-200'}`}>
        <CardContent className="p-4">
          <div className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-800' : 'text-red-800'}`}>
            {totalProfit >= 0 ? '+' : ''}{formatCurrency(totalProfit)}
          </div>
          <div className={`text-sm ${totalProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>总收益</div>
        </CardContent>
      </Card>

      <Card className={`bg-gradient-to-r ${totalProfitRate >= 0 ? 'from-green-50 to-green-100 border-green-200' : 'from-red-50 to-red-100 border-red-200'}`}>
        <CardContent className="p-4">
          <div className={`text-2xl font-bold ${totalProfitRate >= 0 ? 'text-green-800' : 'text-red-800'}`}>
            {totalProfitRate >= 0 ? '+' : ''}{totalProfitRate.toFixed(2)}%
          </div>
          <div className={`text-sm ${totalProfitRate >= 0 ? 'text-green-600' : 'text-red-600'}`}>收益率</div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-purple-50 to-purple-100 border-purple-200">
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-purple-800">{holdingsCount}</div>
          <div className="text-sm text-purple-600">持仓数</div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-orange-50 to-orange-100 border-orange-200">
        <CardContent className="p-4">
          <div className="text-2xl font-bold text-orange-800">{categoryCount}</div>
          <div className="text-sm text-orange-600">类别数</div>
        </CardContent>
      </Card>
    </div>
  )
}

export default PortfolioSummary