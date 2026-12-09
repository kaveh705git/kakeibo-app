import { useState } from 'react'

// لیست ماه‌های شمسی
const persianMonths = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
]

export default function CustomCaption({ displayMonth, onMonthChange, onYearChange }) {
  // استخراج سال و ماه شمسی از تاریخ
  const currentYear = displayMonth.getFullYear()
  const currentMonth = displayMonth.getMonth()
  
  // ساخت لیست سال‌ها (۱۰۰ سال قبل تا ۱۰ سال بعد)
  const years = []
  const startYear = currentYear - 100
  const endYear = currentYear + 10
  for (let y = startYear; y <= endYear; y++) {
    years.push(y)
  }

  return (
    <div className="flex justify-center items-center gap-2 p-2">
      {/* منوی کشویی ماه */}
      <select
        value={currentMonth}
        onChange={(e) => {
          const newMonth = parseInt(e.target.value)
          const newDate = new Date(currentYear, newMonth, 1)
          onMonthChange(newDate)
        }}
        className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
      >
        {persianMonths.map((monthName, index) => (
          <option key={index} value={index}>
            {monthName}
          </option>
        ))}
      </select>

      {/* منوی کشویی سال */}
      <select
        value={currentYear}
        onChange={(e) => {
          const newYear = parseInt(e.target.value)
          const newDate = new Date(newYear, currentMonth, 1)
          onYearChange(newDate)
        }}
        className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
      >
        {years.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </div>
  )
}