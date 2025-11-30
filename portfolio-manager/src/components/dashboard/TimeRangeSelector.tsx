'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { TimeRange } from '@/types'

interface TimeRangeSelectorProps {
  selectedRange: string
  onRangeChange: (range: string) => void
  className?: string
}

const TimeRangeSelector: React.FC<TimeRangeSelectorProps> = ({
  selectedRange,
  onRangeChange,
  className
}) => {
  const timeRanges: TimeRange[] = [
    { label: '1个月', value: '1m', days: 30 },
    { label: '3个月', value: '3m', days: 90 },
    { label: '6个月', value: '6m', days: 180 },
    { label: '1年', value: '1y', days: 365 },
    { label: '全部', value: 'all', days: 0 },
  ]

  return (
    <div className={`flex space-x-2 ${className || ''}`}>
      {timeRanges.map((range) => (
        <Button
          key={range.value}
          variant={selectedRange === range.value ? "default" : "outline"}
          size="sm"
          onClick={() => onRangeChange(range.value)}
          className="min-w-[60px]"
        >
          {range.label}
        </Button>
      ))}
    </div>
  )
}

export default TimeRangeSelector