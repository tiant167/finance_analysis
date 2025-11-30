interface ChartProps {
  data: Array<{ name: string; value: number; percentage?: number }>
  type: 'pie' | 'bar' | 'horizontal-bar' | 'line'
  height: number
}

const ChartVisualization: React.FC<ChartProps> = ({ data, type, height }) => {
  const formatCurrency = (num: number) => {
    return num.toLocaleString('zh-CN', {
      style: 'currency',
      currency: 'CNY'
    })
  }

  const formatPercent = (num: number) => {
    return num.toFixed(1) + '%'
  }

  if (type === 'horizontal-bar') {
    const maxValue = Math.max(...data.map((item) => item.value))

    return (
      <div className="space-y-3" style={{ height }}>
        {data.map((item, index) => (
          <div key={index} className="flex items-center justify-between py-2">
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 mb-1 truncate">{item.name}</div>
              <div className="flex items-center space-x-2">
                <div className="flex-1 bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{ width: `${(item.value / maxValue) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium min-w-12 text-right">{formatPercent(item.percentage || 0)}</span>
              </div>
            </div>
            <div className="text-right ml-4 min-w-24">
              <div className="text-sm font-medium">{formatCurrency(item.value)}</div>
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (type === 'pie') {
    const totalValue = data.reduce((sum, item) => sum + item.value, 0)

    return (
      <div className="relative" style={{ height }} >
        <svg viewBox="0 0 100 100" className="w-full h-full max-h-56" >
          {data.map((item, index) => {
            const startAngle = data.slice(0, index).reduce((acc, prev) => {
              const percentage = (prev.value / totalValue) * 100
              return acc + percentage
            }, 0)

            const currentPercentage = (item.value / totalValue) * 100

            const colors = [
              '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
              '#EC4899', '#F97316', '#06B6D4', '#84CC16', '#A3A3A3'
            ]

            return (
              <circle
                key={index}
                cx="50"
                cy="50"
                r="35"
                fill="none"
                stroke={colors[index % colors.length]}
                strokeWidth="35"
                strokeDasharray={`${(currentPercentage / 100) * 220} 220`}
                strokeDashoffset={`${(startAngle / 100) * -220}`}
                className="hover:opacity-80 transition-opacity"
              />
            )
          })}
        </svg>

        <ul className="mt-4 space-y-2">
          {data.map((item, index) => (
            <li key={index} className="flex items-center space-x-3 text-sm">
              <div
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6'][index % 5] }}
              />
              <div className="flex-1 min-w-0">
                <span className="text-gray-900 font-medium truncate block">{item.name}</span>
                <span className="text-gray-600 block">{formatPercent((item.value / totalValue) * 100)} | {formatCurrency(item.value)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  // Default/simple bar chart
  return (
    <div className="text-center text-gray-500" style={{ height }}>
      图表类型 "{type}" 未实现
    </div>
  )
}

export default ChartVisualization

export { ChartVisualization }