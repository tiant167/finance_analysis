'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { X, Search } from 'lucide-react'
import { StockInfo } from '@/types'

interface StockSearchProps {
  isOpen: boolean
  onClose: () => void
  onSelectStock: (stock: StockInfo) => void
}

export const StockSearch: React.FC<StockSearchProps> = ({
  isOpen,
  onClose,
  onSelectStock
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<StockInfo[]>([])
  const [loading, setLoading] = useState(false)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('')
      setSearchResults([])
      return
    }

    if (searchQuery.trim().length > 0) {
      setLoading(true)

      // 清除之前的搜索
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }

      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const searchUrl = new URL('/api/stocks/search', window.location.origin)
          searchUrl.searchParams.set('q', searchQuery.trim())
          searchUrl.searchParams.set('limit', '10')

          // Secure JWT authentication - replace dangerous x-user-email header
          const authData = localStorage.getItem('auth')
          const accessToken = authData ? JSON.parse(authData).accessToken : null

          const response = await fetch(searchUrl.toString(), {
            headers: {
              'Authorization': `Bearer ${accessToken}`
            }
          })

          if (!response.ok) {
            console.error('搜索API调用失败:', response.status)
            setSearchResults([])
            return
          }

          const result = await response.json()

          if (result.success && result.data?.stocks) {
            setSearchResults(result.data.stocks)
          } else {
            setSearchResults([])
          }
        } catch (error) {
          console.error('搜索股票失败:', error)
          setSearchResults([])
        } finally {
          setLoading(false)
        }
      }, 300)
    } else {
      setSearchResults([])
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [searchQuery, isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[80vh] flex flex-col">
        <div className="p-4 border-b flex items-center justify-between">
          <h3 className="text-lg font-semibold">搜索股票</h3>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="p-4 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="输入股票代码或名称，如：000001、平安银行、AAPL、Apple"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {searchQuery.trim() ? (
            loading ? (
              <div className="flex items-center justify-center p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            ) : searchResults.length > 0 ? (
              <div className="divide-y">
                {searchResults.map((stock) => (
                  <StockItem
                    key={stock.code}
                    stock={stock}
                    onClick={() => onSelectStock(stock)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center p-8">
                <p className="text-gray-500">未找到相关股票，请尝试其他关键词</p>
              </div>
            )
          ) : (
            <div className="text-center p-8">
              <p className="text-gray-500">请输入股票代码或名称开始搜索</p>
              <div className="text-sm text-gray-400 mt-2">
                <p>示例：000001（平安银行）、AAPL（Apple）、MSFT（Microsoft）或 招商银行</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t flex justify-end space-x-3">
          <Button variant="outline" onClick={onClose}>
            取消
          </Button>
        </div>
      </div>
    </div>
  )
}

interface StockItemProps {
  stock: StockInfo
  onClick: () => void
}

const StockItem: React.FC<StockItemProps> = ({ stock, onClick }) => {
  // 获取货币符号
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

  // 获取市场标签类名
  const getMarketBadgeClass = (market: string): string => {
    const classes: Record<string, string> = {
      NASDAQ: 'bg-blue-100 text-blue-800',
      NYSE: 'bg-green-100 text-green-800',
      SSE: 'bg-red-100 text-red-800',
      SZSE: 'bg-purple-100 text-purple-800',
      HKEX: 'bg-orange-100 text-orange-800',
      // 其他市场默认样式
      default: 'bg-gray-100 text-gray-800'
    }
    return classes[market] || classes.default
  }

  // 获取国家标志
  const getCountryFlag = (country: string): string => {
    const flags: Record<string, string> = {
      US: '🇺🇸',
      CN: '🇨🇳',
      HK: '🇭🇰'
    }
    return flags[country] || '🌍'
  }

  return (
    <div
      className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <span className="font-medium text-gray-900">{stock.name}</span>
            <span className="text-sm text-gray-500">{stock.code}</span>
            <span className="text-lg">{getCountryFlag(stock.country)}</span>
          </div>

          <div className="flex items-center space-x-2 mb-2">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              getMarketBadgeClass(stock.market)
            }`}>
              {stock.market}
            </span>
            <span className="text-sm text-gray-600">{stock.exchange}</span>
            {stock.sector && <span className="text-sm text-gray-600">{stock.sector}</span>}
          </div>

          <div className="text-xs text-gray-500">
            货币: {getCurrencySymbol(stock.currency)} ({stock.currency})
          </div>
        </div>

        <div className="text-right">
          <div className="font-semibold text-gray-900">
            {getCurrencySymbol(stock.currency)}{stock.currentPrice?.toFixed(2) || 'N/A'}
          </div>
          {stock.change !== undefined && (
            <div className={`text-sm ${
              (stock.change || 0) >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {stock.change > 0 ? '+' : ''}{stock.change.toFixed(2)}
              {stock.changePercent !== undefined && (
                <span className="ml-1">({stock.changePercent > 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%)</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default StockSearch