import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
  }).format(amount)
}

export function formatPercentage(percentage: number): string {
  return `${percentage > 0 ? '+' : ''}${percentage.toFixed(2)}%`
}

export function getProfitColor(value: number): string {
  if (value > 0) return 'text-green-600'
  if (value < 0) return 'text-red-600'
  return 'text-gray-600'
}

export function getTimeRanges() {
  return [
    { label: '1个月', value: '1m', days: 30 },
    { label: '3个月', value: '3m', days: 90 },
    { label: '6个月', value: '6m', days: 180 },
    { label: '1年', value: '1y', days: 365 },
    { label: '全部', value: 'all', days: 0 },
  ]
}

export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}